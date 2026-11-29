//! Runtime config loaded from `services/scan/.env` (git-ignored) or the
//! process environment. Keys live only here, server-side.

use std::collections::HashMap;

#[derive(Clone)]
pub struct LlmConfig {
    pub key: String,
    pub base: String,
    pub model: String,
}

#[derive(Clone)]
pub struct FirecrawlConfig {
    pub key: String,
    pub base: String,
}

#[derive(Clone)]
pub struct Config {
    pub rpc_url: String,
    pub port: u16,
    pub llm: Option<LlmConfig>,
    pub firecrawl: Option<FirecrawlConfig>,
}

/// Load `.env` next to the crate (CARGO_MANIFEST_DIR), without overriding real env vars.
fn load_dotenv() -> HashMap<String, String> {
    let mut map = HashMap::new();
    let path = format!("{}/.env", env!("CARGO_MANIFEST_DIR"));
    if let Ok(text) = std::fs::read_to_string(path) {
        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            if let Some((k, v)) = line.split_once('=') {
                map.insert(k.trim().to_string(), v.trim().trim_matches('"').to_string());
            }
        }
    }
    map
}

impl Config {
    pub fn load() -> Self {
        let file = load_dotenv();
        let get = |k: &str| std::env::var(k).ok().or_else(|| file.get(k).cloned()).filter(|v| !v.is_empty());

        let llm = get("SCOUT_XAI_KEY").map(|key| LlmConfig {
            key,
            base: get("SCOUT_LLM_BASE").unwrap_or_else(|| "https://api.x.ai/v1".into()),
            model: get("SCOUT_LLM_MODEL").unwrap_or_else(|| "grok-4.6".into()),
        });

        let firecrawl = get("SCOUT_FIRECRAWL_KEY").map(|key| FirecrawlConfig {
            key,
            base: get("SCOUT_FIRECRAWL_BASE").unwrap_or_else(|| "https://api.firecrawl.dev/v2".into()),
        });

        Config {
            rpc_url: get("SCOUT_RPC").unwrap_or_else(|| "https://api.devnet.solana.com".into()),
            port: get("PORT").and_then(|p| p.parse().ok()).unwrap_or(8787),
            llm,
            firecrawl,
        }
    }
}
