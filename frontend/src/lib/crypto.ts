// All encryption happens in the browser with WebCrypto. Nothing secret leaves the device.
const enc = new TextEncoder()
const dec = new TextDecoder()
const PW_ITER = 310_000

export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n))

export type Sealed = { iv: string; ct: string }

export function cryptoAvailable() {
  return typeof crypto !== 'undefined' && !!crypto.subtle && window.isSecureContext
}

export async function deriveKey(secret: string, salt: Uint8Array, iter = PW_ITER) {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey', 'deriveBits'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  )
}

/** One-way password hash (PBKDF2), used for the admin password. */
export async function hashPassword(pw: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: PW_ITER }, base, 256)
  return b64(bits)
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export async function seal(key: CryptoKey, data: Uint8Array): Promise<Sealed> {
  const iv = rand(12)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, data as BufferSource)
  return { iv: b64(iv), ct: b64(ct) }
}

export async function open(key: CryptoKey, s: Sealed): Promise<Uint8Array> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(s.iv) as BufferSource }, key, unb64(s.ct) as BufferSource)
  return new Uint8Array(pt)
}

export const sealJson = (key: CryptoKey, v: unknown) => seal(key, enc.encode(JSON.stringify(v)))
export const openJson = async <T,>(key: CryptoKey, s: Sealed) => JSON.parse(dec.decode(await open(key, s))) as T

export const importDek = (raw: Uint8Array) =>
  crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt'])

/** Human-friendly recovery key: 24 base32 chars in groups of 4. */
export function makeRecoveryKey() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = rand(24)
  const s = Array.from(bytes, (b) => A[b % 32]).join('')
  return s.match(/.{4}/g)!.join('-')
}
export const normRecovery = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
