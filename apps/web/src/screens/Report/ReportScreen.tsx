import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight, CheckCircle2, Compass, Info, Link2, OctagonAlert, RotateCw } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading, Status } from '../../components/ui/PageHeading'
import { useSession, type SiteRecord } from '../../lib/wallet/session'
import { scanSite, type Bucket } from '../../lib/api/client'
import { explorerAddress, explorerTx, shortAddress } from '../../lib/solana/connection'
import { fetchRegistryReports, type OnChainReport } from '../../lib/solana/registry'

const buckets: { tone: Bucket; label: string; icon: typeof CheckCircle2 }[] = [
  { tone: 'danger', label: 'Danger', icon: OctagonAlert },
  { tone: 'caution', label: 'Caution', icon: AlertTriangle },
  { tone: 'safe', label: 'Safe', icon: CheckCircle2 },
]

type Item = { key: string; text: string; detail: string; source: string; href?: string }

function itemsFor(site: SiteRecord, tone: Bucket): Item[] {
  const fromScan: Item[] = (site.scan?.findings ?? [])
    .filter((f) => f.bucket === tone)
    .map((f) => ({ key: f.id, text: f.title, detail: f.explanation, source: f.source }))
  const fromRequests: Item[] = site.requests
    .filter((r) => r.verdict === tone)
    .map((r) => ({
      key: `req-${r.at}`,
      text: r.headline,
      detail: `${r.outcome === 'signed' ? 'You signed it' : 'Blocked by Scout'} · ${new Date(r.at).toLocaleTimeString()}`,
      source: 'simulated · signature request',
      href: r.signature ? explorerTx(r.signature) : undefined,
    }))
  return [...fromRequests, ...fromScan]
}

/** Three-bucket site report: static scan + every simulated request the site made. */
export function ReportScreen() {
  const { keypair, sites, updateSite } = useSession()
  const list = Object.values(sites).sort((a, b) => b.updatedAt - a.updatedAt)
  const [selected, setSelected] = useState<string | null>(null)
  const [rescanning, setRescanning] = useState(false)
  const site = (selected && sites[selected]) || list[0]
  const bucketsRef = useRef<HTMLDivElement>(null)
  const siteOrigin = site?.origin
  const [registry, setRegistry] = useState<Record<string, OnChainReport>>({})

  const programIds = (site?.scan?.addresses ?? [])
    .filter((a) => a.kind === 'program' || a.kind === 'knownProgram')
    .map((a) => a.address)
    .join(',')

  useEffect(() => {
    if (!programIds) return setRegistry({})
    let cancelled = false
    fetchRegistryReports(programIds.split(',')).then((r) => !cancelled && setRegistry(r))
    return () => {
      cancelled = true
    }
  }, [programIds])

  useEffect(() => {
    if (!bucketsRef.current) return
    const tween = gsap.from(bucketsRef.current.children, { opacity: 0, y: 16, stagger: 0.08, duration: 0.45, ease: 'power2.out' })
    return () => {
      tween.revert()
    }
  }, [siteOrigin])

  if (!site) {
    return (
      <motion.section {...pageMotion}>
        <PageHeading
          eyebrow="Feature 2 · Scout scan"
          title="Scan report"
          lede="Open a site in Browse. Scout scans its code and checks every address it finds on devnet before you connect."
        />
        <Link to="/browser" className="sc-btn sc-btn-hard" style={{ width: '100%' }}>
          <Compass size={15} /> Open a site
        </Link>
      </motion.section>
    )
  }

  const danger = site.requests.some((r) => r.verdict === 'danger')
  const verdict: Bucket = danger ? 'danger' : (site.scan?.verdict ?? 'caution')
  const headline = danger
    ? `This site asked you to sign a transaction that ${site.requests.find((r) => r.verdict === 'danger')!.headline.replace(/\.$/, '').toLowerCase()}.`
    : (site.scan?.header ?? site.scanError ?? 'No scan yet.')

  const rescan = async () => {
    setRescanning(true)
    try {
      const report = await scanSite(site.url, keypair?.publicKey.toBase58())
      updateSite(site.origin, site.url, () => ({ scan: report, scanError: null }))
    } catch (e) {
      updateSite(site.origin, site.url, () => ({ scanError: e instanceof Error ? e.message : 'Scan failed.' }))
    } finally {
      setRescanning(false)
    }
  }

  return (
    <motion.section {...pageMotion}>
      <PageHeading
        eyebrow="Feature 2 · Report"
        title="Scan report"
        action={<Status tone={verdict}>{verdict}</Status>}
      />

      {list.length > 1 ? (
        <div className="sc-chips" role="tablist" aria-label="Scanned sites">
          {list.map((s) => (
            <button
              key={s.origin}
              role="tab"
              aria-selected={s.origin === site.origin}
              className={s.origin === site.origin ? 'is-active' : ''}
              onClick={() => setSelected(s.origin)}
            >
              {new URL(s.origin).host}
            </button>
          ))}
        </div>
      ) : null}

      <div className="sc-card" style={{ marginBottom: 32 }}>
        <div className="sc-card-head">
          <span className="sc-live-dot" />
          {new URL(site.origin).host.toUpperCase()}
          <button className="sc-icon-plain" onClick={() => void rescan()} aria-label="Rescan" disabled={rescanning}>
            <RotateCw size={13} className={rescanning ? 'sc-spin' : ''} />
          </button>
        </div>
        <div className="sc-card-body" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span className="sc-verdict-mark">
            {verdict === 'danger' ? <OctagonAlert size={18} /> : verdict === 'safe' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          </span>
          <p style={{ fontFamily: 'Space Grotesk Variable, sans-serif', fontSize: 20, letterSpacing: -0.6, lineHeight: 1.3 }}>
            {headline}
          </p>
        </div>
      </div>

      <div ref={bucketsRef} className="sc-buckets" key={site.origin}>
        {buckets.map(({ tone, label, icon: Icon }) => {
          const items = itemsFor(site, tone)
          return (
            <div className="sc-bucket" key={tone}>
              <div className="sc-bucket-top">
                <span>{label.toUpperCase()}</span>
                <Status tone={tone}>{items.length} found</Status>
              </div>
              <h3 style={{ color: `var(--scout-${tone})` }}>
                <Icon size={18} /> {label}
              </h3>
              <ul>
                {items.length === 0 ? (
                  <li style={{ color: 'var(--muted)' }}>
                    {tone === 'danger' ? 'Nothing proven yet — danger needs a simulated transaction.' : 'Nothing here.'}
                  </li>
                ) : (
                  items.map((item) => (
                    <li key={item.key}>
                      <Icon size={14} style={{ color: `var(--scout-${tone})` }} />
                      <span>
                        {item.href ? (
                          <a href={item.href} target="_blank" rel="noreferrer" className="sc-text-link" style={{ padding: 0 }}>
                            {item.text} <ArrowUpRight size={11} />
                          </a>
                        ) : (
                          item.text
                        )}
                        <small>{item.detail}</small>
                        <small>{item.source}</small>
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )
        })}
      </div>

      {Object.keys(registry).length ? (
        <>
          <div className="sc-list-heading">
            <h2>
              On-chain registry <span>({Object.keys(registry).length})</span>
            </h2>
            <span className="sc-row-meta">devnet · scout_registry</span>
          </div>
          {Object.values(registry).map((r) => (
            <a className="sc-row" key={r.programId} href={r.explorer} target="_blank" rel="noreferrer">
              <div className="sc-row-title">
                <span className="sc-icon-box is-accent">
                  <Link2 size={15} />
                </span>
                <span>
                  <strong className="mono" style={{ fontSize: 11 }}>
                    {shortAddress(r.programId, 6)}
                  </strong>
                  <span className="sc-row-meta">
                    published by {shortAddress(r.scanner)} · {new Date(r.publishedAt * 1000).toLocaleDateString()}
                    {r.revoked ? ' · revoked' : ''}
                  </span>
                </span>
              </div>
              <div />
              <div />
              <Status tone={r.verdict}>{r.verdict}</Status>
            </a>
          ))}
          <p className="sc-note" style={{ paddingTop: 10 }}>
            <Link2 size={14} />
            These verdicts live on Solana devnet, keyed to each program's current code. A report disappears the moment
            its program is upgraded.
          </p>
        </>
      ) : null}

      {site.scan?.addresses.length ? (
        <>
          <div className="sc-list-heading">
            <h2>
              Addresses in its code <span>({site.scan.addresses.length})</span>
            </h2>
          </div>
          {site.scan.addresses.map((a) => (
            <a className="sc-row" key={a.address} href={explorerAddress(a.address)} target="_blank" rel="noreferrer">
              <div className="sc-row-title">
                <span className={`sc-icon-box ${a.kind === 'program' || a.kind === 'knownProgram' ? 'is-accent' : ''}`}>
                  {a.address.slice(0, 2)}
                </span>
                <span>
                  <strong className="mono" style={{ fontSize: 11 }}>
                    {shortAddress(a.address, 6)}
                  </strong>
                  <span className="sc-row-meta">
                    {a.label}
                    {a.upgradeAuthority ? ` · authority ${shortAddress(a.upgradeAuthority)}` : ''}
                  </span>
                </span>
              </div>
              <div />
              <div />
              <span className="sc-row-meta">{a.foundIn}</span>
            </a>
          ))}
        </>
      ) : null}

      {site.scan ? (
        <p className="sc-note">
          <Info size={14} />
          Read {site.scan.filesScanned.length} source{site.scan.filesScanned.length === 1 ? '' : 's'} ({site.scan.filesScanned.join(', ')}) and checked every address on {site.scan.cluster}.{' '}
          {site.scan.copyBy === 'grok' ? 'Explanations written by Grok; ' : ''}verdicts come from fixed rules and simulation, never a model. Scout reports what a site can do, never whether its authors mean harm.
        </p>
      ) : null}
    </motion.section>
  )
}
