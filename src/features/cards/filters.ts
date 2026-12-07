import { currentBalance, type GiftCard } from '../../core/models/gift-card';
import { daysUntil } from '../../utils/dates';
import { matchedStore } from '../networks/store-search';

export type Tab = 'active' | 'archived';
export type SortKey = 'expiry' | 'amount' | 'name' | 'recent';
export type CardStatus = 'active' | 'expired' | 'used';

/** A card counts as "expiring soon" this many days ahead. */
export const SOON_DAYS = 30;

export function cardStatus(card: GiftCard, now = new Date()): CardStatus {
  if (currentBalance(card) <= 0) return 'used';
  if (card.expiresOn && daysUntil(card.expiresOn, now) < 0) return 'expired';
  return 'active';
}

export function isExpiringSoon(card: GiftCard, now = new Date()): boolean {
  return (
    cardStatus(card, now) === 'active' && card.expiresOn !== null && daysUntil(card.expiresOn, now) <= SOON_DAYS
  );
}

const sorters: Record<SortKey, (a: GiftCard, b: GiftCard) => number> = {
  expiry: (a, b) => (a.expiresOn ?? '9999-12-31').localeCompare(b.expiresOn ?? '9999-12-31'),
  amount: (a, b) => currentBalance(b) - currentBalance(a),
  name: (a, b) => a.name.localeCompare(b.name, 'he'),
  recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
};

/** Matches the name, the notes, or any store the card is good at: "I'm at Zara, which cards work?" */
function matches(card: GiftCard, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [card.name, card.notes ?? ''].some((t) => t.toLowerCase().includes(q)) || matchedStore(card, q) !== undefined;
}

export function visibleCards(cards: GiftCard[], tab: Tab, sort: SortKey, query: string, now = new Date()): GiftCard[] {
  return cards
    .filter((c) => (cardStatus(c, now) === 'active') === (tab === 'active'))
    .filter((c) => matches(c, query))
    .sort(sorters[sort]);
}

export function summary(cards: GiftCard[], now = new Date()) {
  const active = cards.filter((c) => cardStatus(c, now) === 'active');
  return {
    total: active.reduce((s, c) => s + currentBalance(c), 0),
    count: active.length,
    soon: active.filter((c) => isExpiringSoon(c, now)),
  };
}
