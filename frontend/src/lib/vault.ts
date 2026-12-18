import {
  b64, deriveKey, hashPassword, importDek, makeRecoveryKey, normRecovery, open, openJson, rand,
  safeEqual, seal, sealJson, unb64, type Sealed,
} from './crypto'
import type { AppState } from './types'

/**
 * Storage layout (localStorage, key "orvane.vault"):
 * a random data key (DEK) encrypts the app state. The DEK itself is stored only
 * wrapped: once by the app password, once by the recovery key, optionally once by Face ID (WebAuthn PRF).
 * No password is ever stored; the admin password is stored as a salted PBKDF2 hash.
 */
const KEY = 'orvane.vault'

type Wrap = Sealed & { salt: string }
export type Vault = {
  v: 1
  pw: Wrap
  rec: Wrap
  bio?: Sealed & { credId: string; prfSalt: string }
  admin?: { salt: string; hash: string }
  data: Sealed
}

export const loadVault = (): Vault | null => {
  const s = localStorage.getItem(KEY)
  return s ? (JSON.parse(s) as Vault) : null
}
const saveVault = (v: Vault) => localStorage.setItem(KEY, JSON.stringify(v))
export const wipeVault = () => localStorage.removeItem(KEY)

async function wrap(secret: string, dekRaw: Uint8Array, iter?: number): Promise<Wrap> {
  const salt = rand(16)
  return { salt: b64(salt), ...(await seal(await deriveKey(secret, salt, iter), dekRaw)) }
}
async function unwrap(secret: string, w: Wrap, iter?: number) {
  return open(await deriveKey(secret, unb64(w.salt), iter), w)
}
const REC_ITER = 100_000

export type Session = { dek: CryptoKey; dekRaw: Uint8Array }

export async function createVault(password: string, initial: AppState) {
  const dekRaw = rand(32)
  const recovery = makeRecoveryKey()
  const dek = await importDek(dekRaw)
  saveVault({
    v: 1,
    pw: await wrap(password, dekRaw),
    rec: await wrap(normRecovery(recovery), dekRaw, REC_ITER),
    data: await sealJson(dek, initial),
  })
  return { recovery, session: { dek, dekRaw } as Session }
}

export async function unlockWithPassword(password: string): Promise<Session> {
  const v = loadVault()!
  const dekRaw = await unwrap(password, v.pw) // throws on wrong password (GCM auth fails)
  return { dek: await importDek(dekRaw), dekRaw }
}

/** Reset the app password using the recovery key. Data stays intact. */
export async function resetWithRecovery(recovery: string, newPassword: string): Promise<Session> {
  const v = loadVault()!
  const dekRaw = await unwrap(normRecovery(recovery), v.rec, REC_ITER)
  v.pw = await wrap(newPassword, dekRaw)
  saveVault(v)
  return { dek: await importDek(dekRaw), dekRaw }
}

export async function changePassword(s: Session, newPassword: string) {
  const v = loadVault()!
  v.pw = await wrap(newPassword, s.dekRaw)
  saveVault(v)
}

export async function verifyRecovery(recovery: string) {
  try { await unwrap(normRecovery(recovery), loadVault()!.rec, REC_ITER); return true } catch { return false }
}

export const readState = (s: Session) => openJson<AppState>(s.dek, loadVault()!.data)
export async function writeState(s: Session, state: AppState) {
  const v = loadVault()
  if (!v) return
  v.data = await sealJson(s.dek, state)
  saveVault(v)
}

// ---- Admin password (separate, hashed) ----
export const hasAdmin = () => !!loadVault()?.admin
export async function setAdmin(pw: string) {
  const v = loadVault()!
  const salt = rand(16)
  v.admin = { salt: b64(salt), hash: await hashPassword(pw, salt) }
  saveVault(v)
}
export async function checkAdmin(pw: string) {
  const a = loadVault()?.admin
  if (!a) return false
  return safeEqual(await hashPassword(pw, unb64(a.salt)), a.hash)
}

// ---- Face ID / Touch ID via WebAuthn PRF extension ----
export const bioEnrolled = () => !!loadVault()?.bio

type PrfResults = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } }

async function prfKey(first: ArrayBuffer) {
  return crypto.subtle.importKey('raw', first, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

async function getPrf(credId: Uint8Array, prfSalt: Uint8Array) {
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge: rand(32) as BufferSource,
      allowCredentials: [{ type: 'public-key', id: credId as BufferSource }],
      userVerification: 'required',
      extensions: { prf: { eval: { first: prfSalt as BufferSource } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null
  const first = (cred?.getClientExtensionResults() as PrfResults)?.prf?.results?.first
  if (!first) throw new Error('Face ID liefert auf diesem Gerät keinen Schlüssel (WebAuthn PRF nicht unterstützt).')
  return first
}

export async function enrollBio(s: Session, name: string) {
  if (!window.PublicKeyCredential) throw new Error('WebAuthn wird nicht unterstützt.')
  const prfSalt = rand(32)
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: rand(32) as BufferSource,
      rp: { name: 'Orvane', id: location.hostname },
      user: { id: rand(16) as BufferSource, name: name || 'orvane', displayName: name || 'Orvane' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      extensions: { prf: { eval: { first: prfSalt as BufferSource } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null
  if (!cred) throw new Error('Abgebrochen.')
  const credId = new Uint8Array(cred.rawId)
  let first = (cred.getClientExtensionResults() as PrfResults)?.prf?.results?.first
  if (!first) first = await getPrf(credId, prfSalt) // some browsers only return PRF on get()
  const v = loadVault()!
  v.bio = { credId: b64(credId), prfSalt: b64(prfSalt), ...(await seal(await prfKey(first), s.dekRaw)) }
  saveVault(v)
}

export async function unlockWithBio(): Promise<Session> {
  const b = loadVault()!.bio!
  const first = await getPrf(unb64(b.credId), unb64(b.prfSalt))
  const dekRaw = await open(await prfKey(first), b)
  return { dek: await importDek(dekRaw), dekRaw }
}

export function removeBio() {
  const v = loadVault()!
  delete v.bio
  saveVault(v)
}

// ---- Encrypted backup file ----
export async function exportBackup(state: AppState, password: string) {
  const salt = rand(16)
  const body = await sealJson(await deriveKey(password, salt), state)
  return JSON.stringify({ format: 'orvane-backup', v: 1, salt: b64(salt), ...body })
}
export async function importBackup(text: string, password: string): Promise<AppState> {
  const f = JSON.parse(text)
  if (f.format !== 'orvane-backup') throw new Error('Keine gültige Backup-Datei.')
  const st = await openJson<AppState>(await deriveKey(password, unb64(f.salt)), f)
  if (st?.v !== 1 || !Array.isArray(st.txs) || !Array.isArray(st.holdings) || typeof st.balance !== 'number') throw new Error('Keine gültige Backup-Datei.')
  return st
}
