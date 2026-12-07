import { DEFAULT_ITERATIONS, deriveKey, randomSalt, seal, unseal, type Sealed } from '../crypto/cipher';
import type { GiftCard } from '../models/gift-card';
import { kvClear, kvGet, kvSet } from './kv';

const META_KEY = 'vault-meta';
const DATA_KEY = 'vault-data';

interface VaultMeta {
  v: 1;
  salt: string;
  iterations: number;
}

interface Backup {
  app: 'shovrit';
  v: 1;
  exportedAt: string;
  meta: VaultMeta;
  data: Sealed;
}

export class WrongPinError extends Error {
  constructor() {
    super('wrong pin');
  }
}

export class InvalidBackupError extends Error {}

export interface Unlocked {
  vault: Vault;
  cards: GiftCard[];
}

/**
 * The encrypted card store. Cards exist in plain form only in memory while unlocked;
 * IndexedDB holds the salt and one AES-GCM blob. The key never leaves memory.
 */
export class Vault {
  private constructor(
    private readonly key: CryptoKey,
    private readonly meta: VaultMeta,
  ) {}

  static async exists(): Promise<boolean> {
    return (await kvGet(META_KEY)) !== undefined;
  }

  static async create(pin: string): Promise<Unlocked> {
    const meta: VaultMeta = { v: 1, salt: randomSalt(), iterations: DEFAULT_ITERATIONS };
    const vault = new Vault(await deriveKey(pin, meta.salt, meta.iterations), meta);
    await vault.save([]);
    await kvSet(META_KEY, meta);
    return { vault, cards: [] };
  }

  static async unlock(pin: string): Promise<Unlocked> {
    const meta = await kvGet<VaultMeta>(META_KEY);
    const data = await kvGet<Sealed>(DATA_KEY);
    if (!meta || !data) throw new Error('no vault');
    const key = await deriveKey(pin, meta.salt, meta.iterations);
    try {
      return { vault: new Vault(key, meta), cards: await unseal<GiftCard[]>(key, data) };
    } catch {
      throw new WrongPinError();
    }
  }

  async save(cards: GiftCard[]): Promise<void> {
    await kvSet(DATA_KEY, await seal(this.key, cards));
  }

  /** The backup holds the same encrypted blob: it opens only with the personal code. */
  async exportBackup(): Promise<string> {
    const data = await kvGet<Sealed>(DATA_KEY);
    if (!data) throw new Error('no data');
    const backup: Backup = { app: 'shovrit', v: 1, exportedAt: new Date().toISOString(), meta: this.meta, data };
    return JSON.stringify(backup);
  }

  /** Restores a backup, replacing what is on this device. The backup's own code unlocks it. */
  static async importBackup(json: string, pin: string): Promise<Unlocked> {
    let backup: Backup;
    try {
      backup = JSON.parse(json) as Backup;
    } catch {
      throw new InvalidBackupError();
    }
    if (backup?.app !== 'shovrit' || !backup.meta?.salt || !backup.data?.iv) throw new InvalidBackupError();
    const key = await deriveKey(pin, backup.meta.salt, backup.meta.iterations);
    let cards: GiftCard[];
    try {
      cards = await unseal<GiftCard[]>(key, backup.data);
    } catch {
      throw new WrongPinError();
    }
    await kvSet(DATA_KEY, backup.data);
    await kvSet(META_KEY, backup.meta);
    return { vault: new Vault(key, backup.meta), cards };
  }

  static async wipe(): Promise<void> {
    await kvClear();
  }
}
