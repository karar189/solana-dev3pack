/**
 * Device vault: the seed phrase is encrypted with an AES-GCM key that is
 * generated as non-extractable and kept in IndexedDB — the browser analogue
 * of a hardware keystore. PINs are never stored anywhere.
 */
const DB = 'scout-vault'
const STORE = 'kv'
const KEY_ID = 'device-key'
const SEALED_ID = 'sealed-seed'

type Sealed = { iv: Uint8Array; data: ArrayBuffer; createdAt: number }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const get = <T>(k: string) => tx<T | undefined>('readonly', (s) => s.get(k) as IDBRequest<T | undefined>)
const put = (k: string, v: unknown) => tx('readwrite', (s) => s.put(v, k))
const del = (k: string) => tx('readwrite', (s) => s.delete(k))

async function deviceKey() {
  const existing = await get<CryptoKey>(KEY_ID)
  if (existing) return existing
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  await put(KEY_ID, key)
  return key
}

export async function hasVault() {
  return Boolean(await get<Sealed>(SEALED_ID))
}

export async function sealMnemonic(mnemonic: string) {
  const key = await deviceKey()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(mnemonic))
  await put(SEALED_ID, { iv, data, createdAt: Date.now() } satisfies Sealed)
}

export async function openMnemonic() {
  const sealed = await get<Sealed>(SEALED_ID)
  if (!sealed) throw new Error('No wallet on this device')
  const key = await deviceKey()
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv as BufferSource }, key, sealed.data)
  return new TextDecoder().decode(plain)
}

export async function wipeVault() {
  await del(SEALED_ID)
  await del(KEY_ID)
}
