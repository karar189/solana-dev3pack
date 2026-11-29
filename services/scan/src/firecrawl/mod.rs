//! Firecrawl scrape pass. The direct crawl in `scout` reads a site's
//! first-party scripts; Firecrawl renders the page in a real browser and
//! returns the resulting HTML + markdown, catching addresses and code that
//! only appear after client-side rendering or on CDN-hosted apps.
//!
//! Firecrawl is a hosted service and cannot reach localhost, so it is skipped
//! for local URLs; the direct crawl still covers those.

use std::time::Duration;

use serde_json::json;

use crate::config::FirecrawlConfig;

pub fn reachable(host: &str) -> bool {
    !matches!(host, "localhost" | "127.0.0.1" | "0.0.0.0" | "::1") && !host.ends_with(".local")
}

/// Rendered rawHtml + markdown for a page, or None on failure.
pub async fn scrape(client: &reqwest::Client, cfg: &FirecrawlConfig, url: &str) -> Option<String> {
    let body = json!({
        "url": url,
        "formats": ["rawHtml", "markdown"],
        "onlyMainContent": false,
        "timeout": 25000
    });
    let res = client
        .post(format!("{}/scrape", cfg.base))
        .bearer_auth(&cfg.key)
        .json(&body)
        .timeout(Duration::from_secs(40))
        .send()
        .await
        .ok()?;
    if !res.status().is_success() {
        return None;
    }
    let v: serde_json::Value = res.json().await.ok()?;
    let data = &v["data"];
    let mut out = String::new();
    if let Some(h) = data["rawHtml"].as_str() {
        out.push_str(h);
        out.push('\n');
    }
    if let Some(m) = data["markdown"].as_str() {
        out.push_str(m);
    }
    (!out.is_empty()).then_some(out)
}
