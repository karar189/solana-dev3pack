//! Devnet account inspection over JSON-RPC: what each address in the site's
//! code actually is on chain, and who can change it.
//! (Transaction simulation runs in the wallet via `simulateTransaction`;
//! a LiteSVM fork for fuzzing is the planned next step.)

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde_json::{json, Value};

pub const SYSTEM: &str = "11111111111111111111111111111111";
pub const TOKEN: &str = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
pub const TOKEN_2022: &str = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
pub const UPGRADEABLE_LOADER: &str = "BPFLoaderUpgradeab1e11111111111111111111111";

pub fn known_program(addr: &str) -> Option<&'static str> {
    Some(match addr {
        SYSTEM => "System program",
        TOKEN => "SPL Token",
        TOKEN_2022 => "Token-2022",
        "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL" => "Associated token",
        "ComputeBudget111111111111111111111111111111" => "Compute budget",
        "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr" => "Memo",
        "Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo" => "Memo (v1)",
        "SysvarRent111111111111111111111111111111111" => "Rent sysvar",
        "SysvarC1ock11111111111111111111111111111111" => "Clock sysvar",
        UPGRADEABLE_LOADER => "Upgradeable loader",
        "BPFLoader2111111111111111111111111111111111" => "BPF loader",
        "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s" => "Metaplex metadata",
        "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4" => "Jupiter v6",
        "So11111111111111111111111111111111111111112" => "Wrapped SOL mint",
        _ => return None,
    })
}

#[derive(Debug, Clone)]
pub struct Account {
    pub lamports: u64,
    pub owner: String,
    pub executable: bool,
    pub data: Vec<u8>,
}

pub struct Rpc {
    client: reqwest::Client,
    url: String,
}

impl Rpc {
    pub fn new(client: reqwest::Client, url: String) -> Self {
        Self { client, url }
    }

    async fn call(&self, method: &str, params: Value) -> Result<Value, String> {
        let body = json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params });
        let res: Value = self
            .client
            .post(&self.url)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("RPC unreachable: {e}"))?
            .json()
            .await
            .map_err(|e| format!("RPC bad response: {e}"))?;
        if let Some(err) = res.get("error") {
            return Err(format!("RPC error: {err}"));
        }
        Ok(res["result"].clone())
    }

    pub async fn accounts(&self, addrs: &[String]) -> Result<Vec<Option<Account>>, String> {
        let mut out = Vec::with_capacity(addrs.len());
        for chunk in addrs.chunks(100) {
            let r = self
                .call("getMultipleAccounts", json!([chunk, { "encoding": "base64", "commitment": "confirmed" }]))
                .await?;
            for v in r["value"].as_array().cloned().unwrap_or_default() {
                out.push(parse_account(&v));
            }
        }
        Ok(out)
    }
}

fn parse_account(v: &Value) -> Option<Account> {
    if v.is_null() {
        return None;
    }
    let data = v["data"][0].as_str().and_then(|s| B64.decode(s).ok()).unwrap_or_default();
    Some(Account {
        lamports: v["lamports"].as_u64().unwrap_or(0),
        owner: v["owner"].as_str().unwrap_or_default().to_string(),
        executable: v["executable"].as_bool().unwrap_or(false),
        data,
    })
}

/// Upgradeable program account: enum tag 2 + programdata address.
pub fn programdata_address(program: &Account) -> Option<String> {
    if program.owner != UPGRADEABLE_LOADER || program.data.len() < 36 {
        return None;
    }
    let tag = u32::from_le_bytes(program.data[0..4].try_into().ok()?);
    (tag == 2).then(|| bs58::encode(&program.data[4..36]).into_string())
}

/// ProgramData account: tag 3, u64 slot, Option<Pubkey> upgrade authority.
pub fn upgrade_authority(programdata: &Account) -> Option<Option<String>> {
    let d = &programdata.data;
    if d.len() < 13 || u32::from_le_bytes(d[0..4].try_into().ok()?) != 3 {
        return None;
    }
    if d[12] == 0 {
        return Some(None);
    }
    (d.len() >= 45).then(|| Some(bs58::encode(&d[13..45]).into_string()))
}
