import { base64ToBytes, bytesToBase64 } from '../../utils/base64';

/** PBKDF2 iterations (OWASP 2023 recommendation for SHA-256). */
export const DEFAULT_ITERATIONS = 600_000;

/** Encrypted payload: AES-GCM ciphertext plus its IV, both base64. */
export interface Sealed {
  iv: string;
  data: string;
}

export function randomSalt(): string {
  return bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
}

/** Derives a non-extractable AES-256-GCM key from the personal code. */
export async function deriveKey(pin: string, salt: string, iterations = DEFAULT_ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: base64ToBytes(salt), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function seal(key: CryptoKey, value: unknown): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return { iv: bytesToBase64(iv), data: bytesToBase64(new Uint8Array(cipher)) };
}

/** Decrypts; throws when the key is wrong or the data was tampered with. */
export async function unseal<T>(key: CryptoKey, sealed: Sealed): Promise<T> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(sealed.iv) },
    key,
    base64ToBytes(sealed.data),
  );
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
