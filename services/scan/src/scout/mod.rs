//! Scout pass, crawl half: fetch the page and its first-party scripts and
//! collect every string that decodes to a 32-byte Solana address.
//! (A headless-browser agent pass is the planned next step.)

use std::collections::{BTreeMap, HashSet, VecDeque};
use std::sync::LazyLock;
use std::time::Duration;

use regex::Regex;
use url::Url;

const MAX_FILES: usize = 25;
const MAX_FILE_BYTES: usize = 2_000_000;

static SCRIPT_SRC: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"(?is)<script[^>]*\bsrc\s*=\s*["']([^"']+)["']"#).unwrap());
static INLINE_SCRIPT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?is)<script[^>]*>(.*?)</script>").unwrap());
static IMPORTS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r#"(?:import|export)\s*(?:[^'"`;]*?\sfrom\s*)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)"#).unwrap()
});
static BASE58: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\b[1-9A-HJ-NP-Za-km-z]{32,44}\b").unwrap());

pub struct Crawl {
    pub origin: String,
    /// False when the page forbids being shown inside another page
    /// (X-Frame-Options / CSP frame-ancestors) — i.e. not previewable in an iframe.
    pub framable: bool,
    pub files: Vec<String>,
    /// address -> first file it was seen in
    pub addresses: BTreeMap<String, String>,
    /// all first-party source text, for capability patterns
    pub corpus: String,
}

fn first_party(base: &Url, raw: &str) -> Option<Url> {
    let u = base.join(raw).ok()?;
    if u.origin() != base.origin() {
        return None;
    }
    let p = u.path();
    // Skip framework/vendor bundles — we only read the site's own code.
    if p.contains("/node_modules/") || p.starts_with("/@vite") || p.starts_with("/@react-refresh") || p.starts_with("/@id/") {
        return None;
    }
    Some(u)
}

pub async fn crawl(client: &reqwest::Client, page: &Url) -> Result<Crawl, String> {
    let (html, framable) = fetch_page(client, page).await.map_err(|e| format!("Could not load {page}: {e}"))?;
    let mut corpus = String::new();
    let mut files = vec![page.path().to_string()];
    let mut addresses = BTreeMap::new();
    collect(&html, page.path(), &mut addresses);

    let mut queue: VecDeque<Url> = VecDeque::new();
    for cap in SCRIPT_SRC.captures_iter(&html) {
        if let Some(u) = first_party(page, &cap[1]) {
            queue.push_back(u);
        }
    }
    for cap in INLINE_SCRIPT.captures_iter(&html) {
        corpus.push_str(&cap[1]);
        corpus.push('\n');
    }

    let mut seen: HashSet<String> = HashSet::new();
    while let Some(u) = queue.pop_front() {
        if files.len() >= MAX_FILES || !seen.insert(u.as_str().to_string()) {
            continue;
        }
        let Ok(src) = fetch(client, &u).await else { continue };
        files.push(u.path().to_string());
        collect(&src, u.path(), &mut addresses);
        for cap in IMPORTS.captures_iter(&src) {
            let spec = cap.get(1).or(cap.get(2)).map(|m| m.as_str()).unwrap_or("");
            if spec.starts_with('.') || spec.starts_with('/') {
                if let Some(next) = first_party(&u, spec) {
                    queue.push_back(next);
                }
            }
        }
        corpus.push_str(&src);
        corpus.push('\n');
    }

    Ok(Crawl { origin: page.origin().ascii_serialization(), framable, files, addresses, corpus })
}

/// Fold extra rendered text (e.g. a Firecrawl scrape) into an existing crawl:
/// collect any new addresses and append to the corpus.
pub fn merge_text(crawl: &mut Crawl, source: &str, text: &str) {
    collect(text, source, &mut crawl.addresses);
    crawl.corpus.push('\n');
    crawl.corpus.push_str(text);
    crawl.files.push(source.to_string());
}

fn collect(text: &str, file: &str, out: &mut BTreeMap<String, String>) {
    for m in BASE58.find_iter(text) {
        let s = m.as_str();
        if matches!(bs58::decode(s).into_vec(), Ok(v) if v.len() == 32) {
            out.entry(s.to_string()).or_insert_with(|| file.to_string());
        }
    }
}

async fn fetch(client: &reqwest::Client, url: &Url) -> Result<String, reqwest::Error> {
    Ok(fetch_page(client, url).await?.0)
}

/// Fetch a URL and report whether its headers allow embedding in an iframe.
async fn fetch_page(client: &reqwest::Client, url: &Url) -> Result<(String, bool), reqwest::Error> {
    let res = client.get(url.clone()).timeout(Duration::from_secs(10)).send().await?.error_for_status()?;
    let headers = res.headers();
    let xfo = headers.get("x-frame-options").and_then(|v| v.to_str().ok()).map(|s| s.to_ascii_lowercase());
    let csp = headers.get("content-security-policy").and_then(|v| v.to_str().ok()).map(|s| s.to_ascii_lowercase());
    let blocked_by_xfo = matches!(xfo.as_deref(), Some(v) if v.contains("deny") || v.contains("sameorigin"));
    let blocked_by_csp = matches!(&csp, Some(c) if c.contains("frame-ancestors") && !c.contains("frame-ancestors *") && !c.contains("frame-ancestors 'self' http"));
    let framable = !(blocked_by_xfo || blocked_by_csp);
    let bytes = res.bytes().await?;
    let slice = &bytes[..bytes.len().min(MAX_FILE_BYTES)];
    Ok((String::from_utf8_lossy(slice).into_owned(), framable))
}
