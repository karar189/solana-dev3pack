import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Download, KeyRound, LockKeyhole, ScrollText, Sparkles } from 'lucide-react'
import { pageMotion } from '../../lib/motion'
import { PageHeading } from '../../components/ui/PageHeading'
import { createMnemonic, isValidMnemonic, normalizeMnemonic } from '../../lib/keys/derive'
import { useSession } from '../../lib/wallet/session'

type Step = 'choose' | 'show' | 'verify' | 'import' | 'sealing'

function pickTwo(n: number) {
  const a = Math.floor(Math.random() * n)
  let b = Math.floor(Math.random() * (n - 1))
  if (b >= a) b++
  return [a, b].sort((x, y) => x - y)
}

/** Create or import a seed, verify it, seal it on this device. */
export function OnboardingScreen() {
  const { status, createVault } = useSession()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('choose')
  const [mnemonic, setMnemonic] = useState('')
  const [checks, setChecks] = useState<number[]>([])
  const [answers, setAnswers] = useState<string[]>(['', ''])
  const [imported, setImported] = useState('')
  const [error, setError] = useState<string | null>(null)
  const words = useMemo(() => mnemonic.split(' ').filter(Boolean), [mnemonic])

  if (status === 'unlocked') return <Navigate to="/wallet" replace />

  const seal = async (phrase: string) => {
    setStep('sealing')
    setError(null)
    try {
      await createVault(phrase)
      navigate('/unlock', { replace: true, state: { fresh: true } })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not seal the wallet on this device.')
      setStep('choose')
    }
  }

  return (
    <motion.section {...pageMotion} key={step}>
      {status === 'locked' && step === 'choose' ? (
        <p className="sc-demo-pill">A wallet already exists on this device. Creating a new one replaces it.</p>
      ) : null}

      {step === 'choose' && (
        <>
          <PageHeading
            eyebrow="Step 1 of 3 · Seed"
            title={
              <>
                One seed. <span style={{ color: 'var(--purple)' }}>Many wallets.</span>
              </>
            }
            lede="Your seed phrase is generated on this device. Each PIN you use later opens a different, fully valid wallet from it."
          />
          <div style={{ display: 'grid', gap: 12 }}>
            <button
              className="sc-btn sc-btn-hard"
              onClick={() => {
                setMnemonic(createMnemonic())
                setStep('show')
              }}
            >
              <Sparkles size={15} /> Create a new wallet
            </button>
            <button className="sc-btn sc-btn-outline" onClick={() => setStep('import')}>
              <Download size={15} /> Import a seed phrase
            </button>
          </div>
          {error ? <p className="sc-note sc-neg">{error}</p> : null}
          <ul className="sc-panel" style={{ listStyle: 'none', margin: '26px 0 0', display: 'grid', gap: 12, fontSize: 12 }}>
            <li style={{ display: 'flex', gap: 10 }}>
              <ScrollText size={15} /> 12 words, BIP39. Scout never sends them anywhere.
            </li>
            <li style={{ display: 'flex', gap: 10 }}>
              <KeyRound size={15} /> PINs are never stored. Every PIN is a valid wallet.
            </li>
            <li style={{ display: 'flex', gap: 10 }}>
              <LockKeyhole size={15} /> The seed is sealed with a device key that cannot be exported.
            </li>
          </ul>
        </>
      )}

      {step === 'show' && (
        <>
          <PageHeading
            eyebrow="Step 2 of 3 · Write it down"
            title="Your seed phrase"
            lede="Write these 12 words on paper, in order. Anyone with them controls every wallet behind every PIN."
          />
          <div className="sc-card sc-card-body">
            <div className="sc-seed" style={{ fontSize: 12 }}>
              {words.map((w, i) => (
                <span key={i}>
                  <i>{i + 1}</i>
                  {w}
                </span>
              ))}
            </div>
          </div>
          <button
            className="sc-btn sc-btn-hard"
            style={{ width: '100%', marginTop: 22 }}
            onClick={() => {
              setChecks(pickTwo(words.length))
              setAnswers(['', ''])
              setError(null)
              setStep('verify')
            }}
          >
            I wrote it down <ArrowRight size={14} />
          </button>
        </>
      )}

      {step === 'verify' && (
        <>
          <PageHeading eyebrow="Step 3 of 3 · Check" title="Confirm two words" lede="Just to be sure you have the right copy." />
          <form
            style={{ display: 'grid', gap: 16 }}
            onSubmit={(e) => {
              e.preventDefault()
              const ok = checks.every((idx, i) => answers[i].trim().toLowerCase() === words[idx])
              if (!ok) return setError('Those words do not match. Check your copy and try again.')
              void seal(mnemonic)
            }}
          >
            {checks.map((idx, i) => (
              <div className="sc-field" key={idx}>
                <label htmlFor={`w${i}`}>Word #{idx + 1}</label>
                <input
                  id={`w${i}`}
                  className="sc-input mono"
                  autoComplete="off"
                  autoCapitalize="none"
                  value={answers[i]}
                  onChange={(e) => setAnswers((a) => a.map((v, j) => (j === i ? e.target.value : v)))}
                />
              </div>
            ))}
            {error ? <p className="sc-neg" style={{ fontSize: 12 }}>{error}</p> : null}
            <button className="sc-btn sc-btn-hard" type="submit">
              <LockKeyhole size={14} /> Seal on this device
            </button>
            <button type="button" className="sc-text-link" onClick={() => setStep('show')}>
              Show the words again
            </button>
          </form>
        </>
      )}

      {step === 'import' && (
        <>
          <PageHeading eyebrow="Import" title="Import a seed" lede="Paste a 12 or 24-word BIP39 phrase. It stays on this device." />
          <form
            style={{ display: 'grid', gap: 16 }}
            onSubmit={(e) => {
              e.preventDefault()
              if (!isValidMnemonic(imported)) return setError('That is not a valid BIP39 seed phrase.')
              void seal(normalizeMnemonic(imported))
            }}
          >
            <div className="sc-field">
              <label htmlFor="seed">Seed phrase</label>
              <textarea
                id="seed"
                className="sc-input mono"
                rows={4}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={imported}
                onChange={(e) => setImported(e.target.value)}
              />
            </div>
            {error ? <p className="sc-neg" style={{ fontSize: 12 }}>{error}</p> : null}
            <button className="sc-btn sc-btn-hard" type="submit">
              <LockKeyhole size={14} /> Seal on this device
            </button>
            <button type="button" className="sc-text-link" onClick={() => setStep('choose')}>
              Back
            </button>
          </form>
        </>
      )}

      {step === 'sealing' && (
        <PageHeading eyebrow="Sealing" title="Encrypting your seed…" lede="Generating a device key and sealing the phrase." />
      )}
    </motion.section>
  )
}
