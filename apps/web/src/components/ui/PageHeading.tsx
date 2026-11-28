import type { ReactNode } from 'react'

export function PageHeading({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow: string
  title: ReactNode
  lede?: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="sc-page-heading">
      <div>
        <p className="sc-eyebrow">
          <span className="sc-cross">+</span>
          {eyebrow}
        </p>
        <h1>
          {title}
          <span className="sc-heading-mark">↗</span>
        </h1>
        {lede ? <p className="sc-lede">{lede}</p> : null}
      </div>
      {action}
    </header>
  )
}

export function Status({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'safe' | 'caution' | 'danger' | 'accent'
  children: ReactNode
}) {
  return <span className={`sc-status sc-status-${tone}`}>{children}</span>
}
