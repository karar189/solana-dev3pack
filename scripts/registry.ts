/**
 * scout_registry devnet CLI.
 *   npx tsx scripts/registry.ts init
 *   npx tsx scripts/registry.ts add-scanner <pubkey>     (default: the wallet itself)
 *   npx tsx scripts/registry.ts publish <programId> <safe|caution|danger> <caution#> <danger#> <uri>
 *   npx tsx scripts/registry.ts show [programId]
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import * as anchor from '@coral-xyz/anchor'
import { AnchorProvider, Program, Wallet } from '@coral-xyz/anchor'
import { Connection, Keypair, PublicKey, SystemProgram } from '@solana/web3.js'

const RPC = process.env.SCOUT_RPC ?? 'https://api.devnet.solana.com'
const UPGRADEABLE_LOADER = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111')
const idl = JSON.parse(readFileSync(new URL('../target/idl/scout_registry.json', import.meta.url), 'utf8'))
const PROGRAM_ID = new PublicKey(idl.address)

function loadWallet() {
  const path = process.env.SCOUT_WALLET ?? `${homedir()}/.config/solana/id.json`
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(path, 'utf8'))))
}

const registryPda = () => PublicKey.findProgramAddressSync([Buffer.from('registry')], PROGRAM_ID)[0]
const scannerPda = (s: PublicKey) => PublicKey.findProgramAddressSync([Buffer.from('scanner'), s.toBytes()], PROGRAM_ID)[0]
const reportPda = (p: PublicKey, h: Buffer) => PublicKey.findProgramAddressSync([Buffer.from('report'), p.toBytes(), h], PROGRAM_ID)[0]

/** Hash the program's on-chain code so a report is invalidated when it is upgraded. */
export async function programDataHash(connection: Connection, programId: PublicKey) {
  const prog = await connection.getAccountInfo(programId)
  if (!prog) throw new Error(`${programId.toBase58()} has no account on ${RPC}`)
  let bytes = prog.data
  if (prog.owner.equals(UPGRADEABLE_LOADER) && prog.data.length >= 36 && prog.data.readUInt32LE(0) === 2) {
    const programData = new PublicKey(prog.data.subarray(4, 36))
    const pd = await connection.getAccountInfo(programData)
    if (pd) bytes = pd.data
  }
  return createHash('sha256').update(bytes).digest()
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2)
  const connection = new Connection(RPC, 'confirmed')
  const wallet = loadWallet()
  const provider = new AnchorProvider(connection, new Wallet(wallet), { commitment: 'confirmed' })
  anchor.setProvider(provider)
  const program = new Program(idl as anchor.Idl, provider)
  const registry = registryPda()

  if (cmd === 'init') {
    const existing = await connection.getAccountInfo(registry)
    if (existing) return console.log('Registry already initialized at', registry.toBase58())
    const sig = await program.methods.initialize().accounts({ authority: wallet.publicKey }).rpc()
    console.log('initialized registry', registry.toBase58(), '\n  tx', sig)
    return
  }

  if (cmd === 'add-scanner') {
    const scanner = args[0] ? new PublicKey(args[0]) : wallet.publicKey
    const pda = scannerPda(scanner)
    if (await connection.getAccountInfo(pda)) return console.log('Already a scanner:', scanner.toBase58())
    const sig = await program.methods.addScanner(scanner).accounts({ registry, authority: wallet.publicKey }).rpc()
    console.log('authorized scanner', scanner.toBase58(), '\n  tx', sig)
    return
  }

  if (cmd === 'publish') {
    const [pid, verdictArg, caution, danger, ...uriParts] = args
    const programId = new PublicKey(pid)
    const verdict = { safe: { safe: {} }, caution: { caution: {} }, danger: { danger: {} } }[verdictArg]
    if (!verdict) throw new Error('verdict must be safe | caution | danger')
    const hash = await programDataHash(connection, programId)
    const uri = uriParts.join(' ') || `https://scout.local/report/${programId.toBase58()}`
    const sig = await program.methods
      .publishReport(programId, [...hash], verdict, Number(caution ?? 0), Number(danger ?? 0), uri)
      .accounts({ registry, scannerAuthority: wallet.publicKey })
      .rpc()
    console.log('published report for', programId.toBase58())
    console.log('  report PDA', reportPda(programId, hash).toBase58())
    console.log('  tx', sig)
    return
  }

  if (cmd === 'show') {
    const reg = await (program.account as any).registry.fetchNullable(registry)
    console.log('registry', registry.toBase58(), reg ? `(authority ${reg.authority.toBase58()}, scanners ${reg.scannerCount}, reports ${reg.reportCount})` : '(not initialized)')
    if (args[0]) {
      const programId = new PublicKey(args[0])
      const hash = await programDataHash(connection, programId)
      const r = await (program.account as any).report.fetchNullable(reportPda(programId, hash))
      console.log(args[0], '→', r ? `${Object.keys(r.verdict)[0]} (caution ${r.cautionCount}, danger ${r.dangerCount}) by ${r.scanner.toBase58()} :: ${r.uri}` : 'no report for current program data')
    } else {
      const all = await (program.account as any).report.all()
      for (const { account: a } of all) {
        console.log(' -', a.programId.toBase58(), Object.keys(a.verdict)[0], `caution ${a.cautionCount} danger ${a.dangerCount}`, a.revoked ? '(revoked)' : '', a.uri)
      }
    }
    return
  }

  console.log('commands: init | add-scanner [pubkey] | publish <programId> <verdict> <caution> <danger> [uri] | show [programId]')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
