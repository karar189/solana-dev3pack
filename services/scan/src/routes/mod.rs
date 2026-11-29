//! HTTP routes: /health, POST /scan, GET /report/{id}.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde_json::json;
use sha2::{Digest, Sha256};
use url::Url;

use crate::classifier;
use crate::config::Config;
use crate::firecrawl;
use crate::llm;
use crate::scout;
use crate::simulator::{self, Rpc};
use crate::types::{AddressInfo, AddressKind, Bucket, Counts, ScanReport, ScanRequest};

const MAX_ADDRESSES: usize = 60;

pub struct AppState {
    pub client: reqwest::Client,
    pub rpc: Rpc,
    pub cluster: String,
    pub config: Config,
    pub reports: Mutex<HashMap<String, ScanReport>>,
}

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/health", get(|| async { Json(json!({ "ok": true })) }))
        .route("/scan", post(scan))
        .route("/report/{id}", get(report))
        .with_state(state)
}

fn err(status: StatusCode, msg: impl Into<String>) -> Response {
    (status, Json(json!({ "error": msg.into() }))).into_response()
}

async fn report(State(s): State<Arc<AppState>>, Path(id): Path<String>) -> Response {
    match s.reports.lock().unwrap().get(&id) {
        Some(r) => Json(r.clone()).into_response(),
        None => err(StatusCode::NOT_FOUND, "No report with that id"),
    }
}

async fn scan(State(s): State<Arc<AppState>>, Json(req): Json<ScanRequest>) -> Response {
    let page = match Url::parse(req.url.trim()) {
        Ok(u) if matches!(u.scheme(), "http" | "https") => u,
        _ => return err(StatusCode::BAD_REQUEST, "Enter a full http(s) URL"),
    };

    let mut crawl = match scout::crawl(&s.client, &page).await {
        Ok(c) => c,
        Err(e) => return err(StatusCode::BAD_GATEWAY, e),
    };

    // Augment with a rendered scrape for public sites (Firecrawl can't see localhost).
    let host = page.host_str().unwrap_or_default();
    if let Some(fc) = &s.config.firecrawl {
        if firecrawl::reachable(host) {
            if let Some(text) = firecrawl::scrape(&s.client, fc, page.as_str()).await {
                scout::merge_text(&mut crawl, "firecrawl · rendered", &text);
            }
        }
    }

    // Skip the user's own address — it is not a property of the site.
    let candidates: Vec<(String, String)> = crawl
        .addresses
        .iter()
        .filter(|(a, _)| Some(a.as_str()) != req.public_key.as_deref())
        .take(MAX_ADDRESSES)
        .map(|(a, f)| (a.clone(), f.clone()))
        .collect();

    let mut addresses: Vec<AddressInfo> = Vec::new();
    let mut to_query: Vec<(String, String)> = Vec::new();
    for (addr, file) in &candidates {
        match simulator::known_program(addr) {
            Some(label) => addresses.push(AddressInfo {
                address: addr.clone(),
                kind: AddressKind::KnownProgram,
                label: label.into(),
                upgrade_authority: None,
                found_in: file.clone(),
            }),
            None => to_query.push((addr.clone(), file.clone())),
        }
    }

    let keys: Vec<String> = to_query.iter().map(|(a, _)| a.clone()).collect();
    let accounts = match s.rpc.accounts(&keys).await {
        Ok(a) => a,
        Err(e) => return err(StatusCode::BAD_GATEWAY, e),
    };

    // Second hop: upgrade authority for upgradeable programs.
    let pd_addrs: Vec<Option<String>> = accounts
        .iter()
        .map(|a| a.as_ref().filter(|a| a.executable).and_then(simulator::programdata_address))
        .collect();
    let pd_keys: Vec<String> = pd_addrs.iter().flatten().cloned().collect();
    let pd_accounts = if pd_keys.is_empty() { vec![] } else { s.rpc.accounts(&pd_keys).await.unwrap_or_default() };
    let mut pd_iter = pd_accounts.into_iter();

    for (((addr, file), acct), pd) in to_query.iter().zip(accounts.iter()).zip(pd_addrs.iter()) {
        let pd_acct = if pd.is_some() { pd_iter.next().flatten() } else { None };
        let (kind, label, upgrade_authority) = match acct {
            None => (AddressKind::Unfunded, "No account on chain".to_string(), None),
            Some(a) if a.executable => {
                let auth = pd_acct.as_ref().and_then(simulator::upgrade_authority).flatten();
                let label = if pd.is_some() { "Upgradeable program" } else { "Program" };
                (AddressKind::Program, label.to_string(), auth)
            }
            Some(a) if a.owner == simulator::SYSTEM && a.data.is_empty() => {
                (AddressKind::Wallet, format!("Wallet · {:.4} SOL", a.lamports as f64 / 1e9), None)
            }
            Some(a) if (a.owner == simulator::TOKEN || a.owner == simulator::TOKEN_2022) && a.data.len() == 82 => {
                (AddressKind::TokenMint, "Token mint".to_string(), None)
            }
            Some(a) if a.owner == simulator::TOKEN || a.owner == simulator::TOKEN_2022 => {
                (AddressKind::TokenAccount, "Token account".to_string(), None)
            }
            Some(a) => (AddressKind::DataAccount, format!("Data account owned by {}…", &a.owner[..6.min(a.owner.len())]), None),
        };
        addresses.push(AddressInfo { address: addr.clone(), kind, label, upgrade_authority, found_in: file.clone() });
    }

    let mut findings = classifier::classify(&page, &addresses, &crawl.corpus);
    let (verdict, mut header) = classifier::header(&findings);

    // Grok copy pass: reword explanations + header. Buckets stay rule-decided.
    let mut copy_by = "rules";
    if let Some(llm_cfg) = &s.config.llm {
        if let Some(p) = llm::polish(&s.client, llm_cfg, host, &findings).await {
            for f in findings.iter_mut() {
                if let Some(text) = p.explanations.get(&f.id) {
                    f.explanation = text.clone();
                }
            }
            if let Some(h) = p.header {
                header = h;
            }
            copy_by = "grok";
        }
    }
    let counts = Counts {
        safe: findings.iter().filter(|f| f.bucket == Bucket::Safe).count(),
        caution: findings.iter().filter(|f| f.bucket == Bucket::Caution).count(),
        danger: findings.iter().filter(|f| f.bucket == Bucket::Danger).count(),
    };
    let now = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let id = hex::encode(&Sha256::digest(format!("{}|{}", page, now))[..6]);

    let report = ScanReport {
        id: id.clone(),
        url: page.to_string(),
        origin: crawl.origin,
        public_key: req.public_key,
        header,
        verdict,
        findings,
        counts,
        addresses,
        files_scanned: crawl.files,
        cluster: s.cluster.clone(),
        scanned_at: now,
        copy_by: copy_by.to_string(),
        framable: crawl.framable,
    };
    s.reports.lock().unwrap().insert(id, report.clone());
    Json(report).into_response()
}
