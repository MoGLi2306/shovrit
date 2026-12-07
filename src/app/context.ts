import type { GiftCard } from '../core/models/gift-card';
import type { Vault } from '../core/storage/vault';
import type { SortKey, Tab } from '../features/cards/filters';

/** What every screen gets: the unlocked cards and the actions that change them. */
export interface AppContext {
  readonly cards: GiftCard[];
  ui: { tab: Tab; sort: SortKey; query: string };
  upsert(card: GiftCard): Promise<void>;
  remove(id: string): Promise<void>;
  vault(): Vault;
  /** Switches to another vault (after restoring a backup). */
  adopt(vault: Vault, cards: GiftCard[]): void;
  rerender(): void;
  lock(): void;
}
