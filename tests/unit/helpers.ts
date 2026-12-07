import type { GiftCard } from '../../src/core/models/gift-card';

export function makeCard(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'card-1',
    name: 'BuyMe',
    initialBalance: 25_000,
    expiresOn: '2027-12-31',
    category: 'none',
    redemptions: [],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

/** A fixed "now": 7 Dec 2026, 12:00 local. */
export const NOW = new Date(2026, 11, 7, 12);
