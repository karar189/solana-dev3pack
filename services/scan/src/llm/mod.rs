//! Grok (xAI) copy pass. The model only *rewords* findings and writes the
//! header sentence — it never chooses a bucket. Buckets, counts and the
//! verdict are decided by `classifier` and are not sent for the model to
//! change, so a scanned site cannot talk its way to a safer rating.

use std::collections::HashMap;
use std::time::Duration;

use serde_json::{json, Value};

use crate::config::LlmConfig;
use crate::types::Finding;

pub struct Polished {
    pub header: Option<String>,
    pub explanations: HashMap<String, String>,
}

/// Ask Grok to rewrite explanations + header. Returns None on any failure
/// (missing key handled by the caller) so the rule-written copy stands.
pub async fn polish(client: &reqwest::Client, cfg: &LlmConfig, host: &str, findings: &[Finding]) -> Option<Polished> {
    let items: Vec<Value> = findings
        .iter()
        .map(|f| json!({ "id": f.id, "bucket": format!("{:?}", f.bucket).to_lowercase(), "title": f.title, "evidence": f.explanation }))
        .collect();

    let system = "You rewrite Solana wallet-security findings for a non-expert about to sign a \
transaction. Keep each explanation to one or two plain sentences, concrete and calm — no hype, \
no emojis. You are given the verdict bucket for each finding; NEVER argue with it or imply a \
safer or riskier rating than given. Only rephrase. Reply with STRICT JSON and nothing else: \
{\"header\": string, \"findings\": {\"<id>\": \"<explanation>\"}}. The header is one sentence \
summarising what matters most before signing.";

    let user = json!({ "site": host, "findings": items });

    let body = json!({
        "model": cfg.model,
        "temperature": 0.2,
        "messages": [
            { "role": "system", "content": system },
            { "role": "user", "content": user.to_string() }
        ]
    });

    let res = client
        .post(format!("{}/chat/completions", cfg.base))
        .bearer_auth(&cfg.key)
        .json(&body)
        .timeout(Duration::from_secs(30))
        .send()
        .await
        .ok()?;
    if !res.status().is_success() {
        return None;
    }
    let v: Value = res.json().await.ok()?;
    let content = v["choices"][0]["message"]["content"].as_str()?;
    let parsed: Value = serde_json::from_str(strip_fences(content)).ok()?;

    let header = parsed["header"].as_str().map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
    let mut explanations = HashMap::new();
    if let Some(map) = parsed["findings"].as_object() {
        for (id, val) in map {
            if let Some(text) = val.as_str() {
                let text = text.trim();
                if !text.is_empty() {
                    explanations.insert(id.clone(), text.to_string());
                }
            }
        }
    }
    Some(Polished { header, explanations })
}

/// Models sometimes wrap JSON in ```json fences despite instructions.
fn strip_fences(s: &str) -> &str {
    let t = s.trim();
    let t = t.strip_prefix("```json").or_else(|| t.strip_prefix("```")).unwrap_or(t);
    t.strip_suffix("```").unwrap_or(t).trim()
}
