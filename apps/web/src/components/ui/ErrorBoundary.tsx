import { Component, type ErrorInfo, type ReactNode } from 'react'

/** Shows the error instead of a blank white page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Scout crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 24, fontFamily: 'DM Sans Variable, sans-serif' }}>
        <p className="sc-eyebrow">Something broke</p>
        <h2 style={{ fontSize: 24, fontWeight: 500, letterSpacing: -1 }}>Scout hit an error.</h2>
        <pre className="sc-panel" style={{ whiteSpace: 'pre-wrap', fontSize: 11, marginTop: 14 }}>
          {this.state.error.message}
        </pre>
        <button className="sc-btn sc-btn-hard" style={{ marginTop: 16 }} onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}
