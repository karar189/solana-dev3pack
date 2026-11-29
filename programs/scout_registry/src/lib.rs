//! scout_registry — an on-chain registry of Scout scan verdicts.
//!
//! Authorized scanners publish a short, signed record for a given program:
//! its verdict bucket, how many caution/danger findings there were, and a URI
//! to the full off-chain report. A report PDA is keyed by the program being
//! described plus the hash of its on-chain program data, so it is invalidated
//! the moment that program is upgraded.
//!
//! Devnet build. Verdicts are claims by whoever signed them, not consensus.

use anchor_lang::prelude::*;

declare_id!("4soBt53vW2VLNEW8BgesQ8XSkwiRrAZfj4dd3kavjZtf");

const MAX_URI_LEN: usize = 200;

#[program]
pub mod scout_registry {
    use super::*;

    /// Create the registry and make the signer its authority.
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let reg = &mut ctx.accounts.registry;
        reg.authority = ctx.accounts.authority.key();
        reg.scanner_count = 0;
        reg.report_count = 0;
        reg.bump = ctx.bumps.registry;
        Ok(())
    }

    /// Authorize a scanner key to publish reports.
    pub fn add_scanner(ctx: Context<ManageScanner>, scanner: Pubkey) -> Result<()> {
        let acc = &mut ctx.accounts.entry;
        acc.scanner = scanner;
        acc.added_by = ctx.accounts.authority.key();
        acc.bump = ctx.bumps.entry;
        ctx.accounts.registry.scanner_count += 1;
        emit!(ScannerAdded { scanner });
        Ok(())
    }

    /// Revoke a scanner. Closing the account returns its rent to the authority.
    pub fn remove_scanner(ctx: Context<RemoveScanner>) -> Result<()> {
        ctx.accounts.registry.scanner_count =
            ctx.accounts.registry.scanner_count.saturating_sub(1);
        emit!(ScannerRemoved { scanner: ctx.accounts.entry.scanner });
        Ok(())
    }

    /// Publish (or overwrite) the report for a program + program-data hash.
    pub fn publish_report(
        ctx: Context<PublishReport>,
        program_id: Pubkey,
        program_data_hash: [u8; 32],
        verdict: Verdict,
        caution_count: u16,
        danger_count: u16,
        uri: String,
    ) -> Result<()> {
        require!(uri.len() <= MAX_URI_LEN, RegistryError::UriTooLong);
        let report = &mut ctx.accounts.report;
        let first_time = report.published_at == 0;
        report.program_id = program_id;
        report.program_data_hash = program_data_hash;
        report.scanner = ctx.accounts.scanner_authority.key();
        report.verdict = verdict;
        report.caution_count = caution_count;
        report.danger_count = danger_count;
        report.uri = uri;
        report.revoked = false;
        report.published_at = Clock::get()?.unix_timestamp;
        report.bump = ctx.bumps.report;
        if first_time {
            ctx.accounts.registry.report_count += 1;
        }
        emit!(ReportPublished { program_id, verdict, scanner: report.scanner });
        Ok(())
    }

    /// Mark a report revoked without deleting it (keeps the history visible).
    pub fn revoke_report(ctx: Context<RevokeReport>) -> Result<()> {
        ctx.accounts.report.revoked = true;
        emit!(ReportRevoked { program_id: ctx.accounts.report.program_id });
        Ok(())
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Verdict {
    Safe,
    Caution,
    Danger,
}

#[account]
pub struct Registry {
    pub authority: Pubkey,
    pub scanner_count: u32,
    pub report_count: u32,
    pub bump: u8,
}
impl Registry {
    pub const SEED: &'static [u8] = b"registry";
    pub const SPACE: usize = 8 + 32 + 4 + 4 + 1;
}

#[account]
pub struct Scanner {
    pub scanner: Pubkey,
    pub added_by: Pubkey,
    pub bump: u8,
}
impl Scanner {
    pub const SPACE: usize = 8 + 32 + 32 + 1;
}

#[account]
pub struct Report {
    pub program_id: Pubkey,
    pub program_data_hash: [u8; 32],
    pub scanner: Pubkey,
    pub verdict: Verdict,
    pub caution_count: u16,
    pub danger_count: u16,
    pub revoked: bool,
    pub published_at: i64,
    pub bump: u8,
    pub uri: String,
}
impl Report {
    pub const SPACE: usize = 8 + 32 + 32 + 32 + 1 + 2 + 2 + 1 + 8 + 1 + (4 + MAX_URI_LEN);
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = Registry::SPACE,
        seeds = [Registry::SEED],
        bump
    )]
    pub registry: Account<'info, Registry>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(scanner: Pubkey)]
pub struct ManageScanner<'info> {
    #[account(mut, seeds = [Registry::SEED], bump = registry.bump, has_one = authority)]
    pub registry: Account<'info, Registry>,
    #[account(
        init,
        payer = authority,
        space = Scanner::SPACE,
        seeds = [b"scanner", scanner.as_ref()],
        bump
    )]
    pub entry: Account<'info, Scanner>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RemoveScanner<'info> {
    #[account(mut, seeds = [Registry::SEED], bump = registry.bump, has_one = authority)]
    pub registry: Account<'info, Registry>,
    #[account(
        mut,
        close = authority,
        seeds = [b"scanner", entry.scanner.as_ref()],
        bump = entry.bump
    )]
    pub entry: Account<'info, Scanner>,
    #[account(mut)]
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(program_id: Pubkey, program_data_hash: [u8; 32])]
pub struct PublishReport<'info> {
    #[account(mut, seeds = [Registry::SEED], bump = registry.bump)]
    pub registry: Account<'info, Registry>,
    /// Proves the signer is an authorized scanner.
    #[account(seeds = [b"scanner", scanner_authority.key().as_ref()], bump = scanner.bump)]
    pub scanner: Account<'info, Scanner>,
    #[account(
        init_if_needed,
        payer = scanner_authority,
        space = Report::SPACE,
        seeds = [b"report", program_id.as_ref(), program_data_hash.as_ref()],
        bump
    )]
    pub report: Account<'info, Report>,
    #[account(mut)]
    pub scanner_authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RevokeReport<'info> {
    #[account(seeds = [Registry::SEED], bump = registry.bump)]
    pub registry: Account<'info, Registry>,
    #[account(
        mut,
        seeds = [b"report", report.program_id.as_ref(), report.program_data_hash.as_ref()],
        bump = report.bump
    )]
    pub report: Account<'info, Report>,
    /// Either the publishing scanner or the registry authority may revoke.
    #[account(
        constraint = (signer.key() == report.scanner || signer.key() == registry.authority) @ RegistryError::NotAllowed
    )]
    pub signer: Signer<'info>,
}

#[event]
pub struct ScannerAdded { pub scanner: Pubkey }
#[event]
pub struct ScannerRemoved { pub scanner: Pubkey }
#[event]
pub struct ReportPublished { pub program_id: Pubkey, pub verdict: Verdict, pub scanner: Pubkey }
#[event]
pub struct ReportRevoked { pub program_id: Pubkey }

#[error_code]
pub enum RegistryError {
    #[msg("Report URI exceeds the maximum length")]
    UriTooLong,
    #[msg("Signer is not allowed to perform this action")]
    NotAllowed,
}
