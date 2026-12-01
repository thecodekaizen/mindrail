import { WORDS } from './words';

/**
 * A sync code is 16 random bytes shown as 16 words. Both the server-side id and the
 * AES-GCM key are derived from it with HKDF, so the server only ever sees an opaque id
 * and ciphertext; it can't read progress or recover the code.
 */

export const CODE_WORDS = 16;
const enc = new TextEncoder();

export function newSecret(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(CODE_WORDS));
}

export function secretToCode(secret: Uint8Array): string {
  return Array.from(secret, (b) => WORDS[b]).join('-');
}

/** Accepts any separators and case; returns null unless it is exactly 16 known words. */
export function codeToSecret(code: string): Uint8Array<ArrayBuffer> | null {
  const parts = code.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (parts.length !== CODE_WORDS) return null;
  const out = new Uint8Array(CODE_WORDS);
  for (let i = 0; i < parts.length; i++) {
    const idx = WORDS.indexOf(parts[i]!);
    if (idx < 0) return null;
    out[i] = idx;
  }
  return out;
}

export interface SyncKeys {
  id: string;
  key: CryptoKey;
}

export async function deriveKeys(secret: Uint8Array): Promise<SyncKeys> {
  const base = await crypto.subtle.importKey('raw', secret as BufferSource, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const params = (info: string): HkdfParams => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('mindrail-sync-v1'), info: enc.encode(info) });
  const idBits = await crypto.subtle.deriveBits(params('id'), base, 256);
  const key = await crypto.subtle.deriveKey(params('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { id: Array.from(new Uint8Array(idBits), (b) => b.toString(16).padStart(2, '0')).join(''), key };
}

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/** base64(iv ‖ ciphertext). */
export async function encryptJson(key: CryptoKey, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value))));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return toBase64(out);
}

/** Throws if the blob was not written with this key or was tampered with. */
export async function decryptJson(key: CryptoKey, blob: string): Promise<unknown> {
  const bytes = fromBase64(blob);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
