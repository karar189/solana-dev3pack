//! Scout scan service.
//! POST /scan { url, publicKey? } → three-bucket report from a crawl of the
//! site's own code plus devnet account inspection. GET /report/{id}, GET /health.

mod classifier;
mod config;
mod firecrawl;
mod fuzzer;
mod llm;
mod routes;
mod scout;
mod simulator;
mod types;

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use tower_http::cors::CorsLayer;

#[tokio::main]
async fn main() {
    let cfg = config::Config::load();
    let rpc_url = cfg.rpc_url.clone();
    let port = cfg.port;

    let client = reqwest::Client::builder()
        .user_agent("scout-scan/0.1")
        .redirect(reqwest::redirect::Policy::limited(5))
        .build()
        .expect("http client");

    let state = Arc::new(routes::AppState {
        rpc: simulator::Rpc::new(client.clone(), rpc_url.clone()),
        client,
        cluster: "devnet".into(),
        config: cfg.clone(),
        reports: Mutex::new(HashMap::new()),
    });

    let app = routes::router(state).layer(CorsLayer::permissive());
    let addr = std::net::SocketAddr::from(([127, 0, 0, 1], port));
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind");
    println!(
        "scout-scan listening on http://{addr} (rpc: {rpc_url}) · grok: {} · firecrawl: {}",
        cfg.llm.as_ref().map(|l| l.model.as_str()).unwrap_or("off"),
        if cfg.firecrawl.is_some() { "on" } else { "off" }
    );
    axum::serve(listener, app).await.expect("server");
}
