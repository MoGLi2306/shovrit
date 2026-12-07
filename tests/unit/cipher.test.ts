import { describe, expect, it } from 'vitest';
import { deriveKey, randomSalt, seal, unseal } from '../../src/core/crypto/cipher';

const FAST = 1_000; // the app uses 600k; tests only need the round trip

describe('cipher', () => {
  it('decrypts with the right code', async () => {
    const salt = randomSalt();
    const key = await deriveKey('123456', salt, FAST);
    const sealed = await seal(key, [{ code: 'SECRET-123' }]);
    expect(sealed.data).not.toContain('SECRET');
    expect(await unseal(await deriveKey('123456', salt, FAST), sealed)).toEqual([{ code: 'SECRET-123' }]);
  });

  it('fails with a wrong code', async () => {
    const salt = randomSalt();
    const sealed = await seal(await deriveKey('123456', salt, FAST), { a: 1 });
    await expect(unseal(await deriveKey('654321', salt, FAST), sealed)).rejects.toThrow();
  });

  it('uses a new IV every time', async () => {
    const key = await deriveKey('123456', randomSalt(), FAST);
    const [a, b] = await Promise.all([seal(key, 1), seal(key, 1)]);
    expect(a.iv).not.toBe(b.iv);
  });
});
