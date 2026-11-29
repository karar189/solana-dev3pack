//! Fixed-rule classifier. Nothing here is guessed by a model.
//! A static scan only ever reports `safe` or `caution`: per the product rule,
//! `danger` must be backed by a simulated transaction (the wallet adds those).

use url::Url;

use crate::types::{AddressInfo, AddressKind, Bucket, Finding};

fn short(a: &str) -> String {
    if a.len() > 10 { format!("{}…{}", &a[..4], &a[a.len() - 4..]) } else { a.to_string() }
}

pub fn classify(page: &Url, addresses: &[AddressInfo], corpus: &str) -> Vec<Finding> {
    let mut f: Vec<Finding> = Vec::new();
    let mut push = |bucket: Bucket, id: &str, title: String, explanation: String, program_id: Option<String>, source: String| {
        f.push(Finding { id: id.to_string(), bucket, title, explanation, program_id, source });
    };

    // --- transport ---
    let host = page.host_str().unwrap_or_default();
    let local = matches!(host, "localhost" | "127.0.0.1" | "::1");
    match (page.scheme(), local) {
        ("https", _) => push(Bucket::Safe, "https", "Served over HTTPS.".into(), "The page and its scripts cannot be swapped in transit.".into(), None, "crawl · transport".into()),
        (_, true) => push(Bucket::Caution, "http-local", "Not served over HTTPS (local development server).".into(), "Fine for a local demo; a real site without HTTPS can have its scripts replaced in transit.".into(), None, "crawl · transport".into()),
        _ => push(Bucket::Caution, "http", "Not served over HTTPS.".into(), "Anyone on the network path can replace the code that builds your transactions.".into(), None, "crawl · transport".into()),
    }

    // --- on-chain addresses in the site's code ---
    let known: Vec<&AddressInfo> = addresses.iter().filter(|a| matches!(a.kind, AddressKind::KnownProgram)).collect();
    if !known.is_empty() {
        push(
            Bucket::Safe,
            "known-programs",
            "Uses well-known Solana programs.".into(),
            known.iter().map(|a| a.label.clone()).collect::<Vec<_>>().join(", "),
            None,
            "devnet · program accounts".into(),
        );
    }
    for a in addresses {
        match a.kind {
            AddressKind::Program => match &a.upgrade_authority {
                Some(auth) => push(
                    Bucket::Caution,
                    &format!("upgradeable-{}", a.address),
                    format!("Program {} can be changed by a single key.", short(&a.address)),
                    format!("Upgrade authority {} can replace this program's code at any time, including after you approve it.", short(auth)),
                    Some(a.address.clone()),
                    format!("devnet · program data · {}", a.found_in),
                ),
                None => push(
                    Bucket::Safe,
                    &format!("immutable-{}", a.address),
                    format!("Program {} cannot be upgraded.", short(&a.address)),
                    "Its code is frozen; what is scanned today is what runs tomorrow.".into(),
                    Some(a.address.clone()),
                    format!("devnet · program data · {}", a.found_in),
                ),
            },
            AddressKind::Wallet => push(
                Bucket::Caution,
                &format!("hardcoded-{}", a.address),
                "Site code contains a hard-coded wallet address.".into(),
                format!("{} is a funded wallet baked into the site. Transfers the site builds can send funds to it.", short(&a.address)),
                None,
                format!("crawl · {}", a.found_in),
            ),
            _ => {}
        }
    }
    let unfunded: Vec<&AddressInfo> = addresses.iter().filter(|a| matches!(a.kind, AddressKind::Unfunded)).collect();
    if !unfunded.is_empty() {
        push(
            Bucket::Caution,
            "hardcoded-unfunded",
            if unfunded.len() == 1 { "Site code contains a hard-coded address with no account yet.".into() } else { format!("Site code contains {} hard-coded addresses with no account yet.", unfunded.len()) },
            format!(
                "{} — not a program and empty on devnet. Transfers the site builds could send funds there.",
                unfunded.iter().map(|a| short(&a.address)).collect::<Vec<_>>().join(", ")
            ),
            None,
            format!("crawl · {}", unfunded[0].found_in),
        );
    }

    // --- capability patterns in first-party code ---
    let has = |needles: &[&str]| needles.iter().any(|n| corpus.contains(n));
    let reads_balance = has(&["getBalance(", "getParsedTokenAccountsByOwner(", "getTokenAccountsByOwner("]);
    let builds_transfer = has(&["SystemProgram.transfer(", "createTransferInstruction(", "createTransferCheckedInstruction(", ".transfer({"]);
    if reads_balance && builds_transfer {
        push(Bucket::Caution, "balance-sized-transfer", "Can build transfers sized from your balance.".into(), "The site reads your balance and builds transfer instructions. Scout will simulate every transaction it asks you to sign.".into(), None, "crawl · capability".into());
    }
    if has(&["signAllTransactions"]) {
        push(Bucket::Caution, "sign-all", "Can ask you to sign many transactions at once.".into(), "Batch signing hides what each transaction does unless every one is simulated.".into(), None, "crawl · capability".into());
    }
    if has(&["createSetAuthorityInstruction(", "SystemProgram.assign(", "setAuthority("]) {
        push(Bucket::Caution, "authority", "Can build instructions that change account ownership.".into(), "Ownership changes let someone else control your accounts later.".into(), None, "crawl · capability".into());
    }
    if has(&["signAndSendTransaction", "signTransaction"]) {
        push(Bucket::Safe, "asks-signatures", "Asks the wallet for signatures.".into(), "Every request will be simulated before you can sign it.".into(), None, "crawl · capability".into());
    }
    if addresses.iter().all(|a| matches!(a.kind, AddressKind::Unfunded | AddressKind::DataAccount)) && !has(&["signAndSendTransaction", "signTransaction"]) {
        push(Bucket::Safe, "no-chain", "No Solana activity found in the site's code.".into(), "No programs, wallets or signature requests were found in its scripts.".into(), None, "crawl".into());
    }

    f.sort_by(|a, b| b.bucket.cmp(&a.bucket).then(rank(&a.id).cmp(&rank(&b.id))));
    f
}

/// Within a bucket, what matters most to the person about to sign.
fn rank(id: &str) -> u8 {
    const ORDER: [&str; 8] = ["balance-sized-transfer", "authority", "hardcoded-", "upgradeable-", "sign-all", "http", "known-programs", "asks-signatures"];
    ORDER.iter().position(|p| id.starts_with(p)).map(|i| i as u8).unwrap_or(50)
}

pub fn header(findings: &[Finding]) -> (Bucket, String) {
    let verdict = findings.iter().map(|f| f.bucket).max().unwrap_or(Bucket::Safe);
    let cautions: Vec<&Finding> = findings.iter().filter(|f| f.bucket == Bucket::Caution).collect();
    let text = match cautions.len() {
        0 => "Nothing in this site's code stood out. Every signature will still be simulated.".to_string(),
        1 => format!("One thing to check: {}", lower_first(&cautions[0].title)),
        n => format!("{n} things to check. Most important: {}", lower_first(&cautions[0].title)),
    };
    (verdict, text)
}

fn lower_first(s: &str) -> String {
    let mut c = s.chars();
    match c.next() {
        Some(f) => f.to_lowercase().collect::<String>() + c.as_str(),
        None => String::new(),
    }
}
