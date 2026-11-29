/**
 * Minimal wallet bridge for pages opened inside Scout's dApp browser.
 * A real mobile wallet injects a provider into the WebView; a web prototype
 * cannot inject into a cross-origin frame, so the page talks to its parent
 * window over postMessage instead. Same idea, explicit channel.
 */
const pending = new Map()
let seq = 0

const inScout = () => window.parent !== window

function call(method, params) {
  if (!inScout()) return Promise.reject(new Error('Open this site inside the Scout wallet browser.'))
  const id = ++seq
  window.parent.postMessage({ scout: 'v1', id, method, params }, '*')
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return
  const msg = event.data
  if (!msg || msg.scout !== 'v1' || !pending.has(msg.id)) return
  const { resolve, reject } = pending.get(msg.id)
  pending.delete(msg.id)
  if (msg.error) reject(new Error(msg.error))
  else resolve(msg.result)
})

function toBase64(bytes) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

export const wallet = {
  available: inScout,
  connect: () => call('connect'),
  signAndSendTransaction: (tx) => call('signAndSendTransaction', { transaction: toBase64(tx.serialize()) }),
}
