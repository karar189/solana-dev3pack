import { generateMnemonic, mnemonicToSeed, validateMnemonic } from '@scure/bip39'
import { wordlist } from '@scure/bip39/wordlists/english.js'
import { hmac } from '@noble/hashes/hmac.js'
import { sha512 } from '@noble/hashes/sha2.js'
import { Keypair } from '@solana/web3.js'

/** Same path Phantom / Solflare use for the first account. */
export const DERIVATION_PATH = "m/44'/501'/0'/0'"

export function createMnemonic() {
  return generateMnemonic(wordlist, 128) // 12 words
}

export function normalizeMnemonic(input: string) {
  return input.trim().toLowerCase().split(/\s+/).join(' ')
}

export function isValidMnemonic(input: string) {
  return validateMnemonic(normalizeMnemonic(input), wordlist)
}

/** SLIP-0010 ed25519 derivation (hardened only). */
function slip10Ed25519(seed: Uint8Array, path: string) {
  const enc = new TextEncoder()
  let I = hmac(sha512, enc.encode('ed25519 seed'), seed)
  let key = I.slice(0, 32)
  let chain = I.slice(32)
  const segments = path.split('/').slice(1)
  for (const seg of segments) {
    if (!seg.endsWith("'")) throw new Error('ed25519 supports hardened paths only')
    const index = (Number(seg.slice(0, -1)) + 0x80000000) >>> 0
    const data = new Uint8Array(37)
    data[0] = 0
    data.set(key, 1)
    new DataView(data.buffer).setUint32(33, index, false)
    I = hmac(sha512, chain, data)
    key = I.slice(0, 32)
    chain = I.slice(32)
  }
  return key
}

/**
 * Decoy PINs: the PIN is the BIP39 passphrase. Every PIN gives a different,
 * fully valid wallet, so there is no "wrong PIN" to detect.
 */
export async function keypairForPin(mnemonic: string, pin: string) {
  const seed = await mnemonicToSeed(normalizeMnemonic(mnemonic), pin)
  return Keypair.fromSeed(slip10Ed25519(seed, DERIVATION_PATH))
}
