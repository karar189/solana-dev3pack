use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum Bucket {
    Safe,
    Caution,
    Danger,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Finding {
    pub id: String,
    pub bucket: Bucket,
    pub title: String,
    pub explanation: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub program_id: Option<String>,
    /// Where the evidence came from, e.g. "crawl · /src/main.js" or "devnet · program account".
    pub source: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum AddressKind {
    KnownProgram,
    Program,
    Wallet,
    TokenAccount,
    TokenMint,
    DataAccount,
    Unfunded,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AddressInfo {
    pub address: String,
    pub kind: AddressKind,
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub upgrade_authority: Option<String>,
    pub found_in: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Counts {
    pub safe: usize,
    pub caution: usize,
    pub danger: usize,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanReport {
    pub id: String,
    pub url: String,
    pub origin: String,
    pub public_key: Option<String>,
    pub header: String,
    pub verdict: Bucket,
    pub findings: Vec<Finding>,
    pub counts: Counts,
    pub addresses: Vec<AddressInfo>,
    pub files_scanned: Vec<String>,
    pub cluster: String,
    pub scanned_at: u64,
    /// "grok" if explanations were reworded by the LLM, else "rules".
    pub copy_by: String,
    /// False when the site forbids iframe embedding (cannot be previewed inline).
    pub framable: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanRequest {
    pub url: String,
    pub public_key: Option<String>,
}
