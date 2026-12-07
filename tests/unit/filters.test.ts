import { describe, expect, it } from 'vitest';
import { cardStatus, summary, visibleCards } from '../../src/features/cards/filters';
import { makeCard, NOW } from './helpers';

const soon = makeCard({ id: 'soon', name: 'קסטרו', expiresOn: '2026-12-20', initialBalance: 10_000, acceptedAt: ['קסטרו', 'זארה'] });
const later = makeCard({ id: 'later', name: 'BuyMe', expiresOn: '2027-12-31', initialBalance: 25_000 });
const noExpiry = makeCard({ id: 'none', name: 'Wolt', expiresOn: null, initialBalance: 5_000, createdAt: '2026-12-05T00:00:00Z' });
const expired = makeCard({ id: 'expired', expiresOn: '2026-11-30' });
const used = makeCard({ id: 'used', redemptions: [{ id: 'r', amount: 25_000, at: '2026-12-01T00:00:00Z' }] });
const all = [later, expired, noExpiry, used, soon];

describe('cards', () => {
  it('knows active, expired and used', () => {
    expect(cardStatus(later, NOW)).toBe('active');
    expect(cardStatus(expired, NOW)).toBe('expired');
    expect(cardStatus(used, NOW)).toBe('used');
  });

  it('sums only active cards and counts the ones expiring within 30 days', () => {
    const s = summary(all, NOW);
    expect(s.total).toBe(40_000);
    expect(s.count).toBe(3);
    expect(s.soon.map((c) => c.id)).toEqual(['soon']);
  });

  it('sorts by expiry with no-expiry cards last', () =>
    expect(visibleCards(all, 'active', 'expiry', '', NOW).map((c) => c.id)).toEqual(['soon', 'later', 'none']));

  it('sorts by amount, largest first', () =>
    expect(visibleCards(all, 'active', 'amount', '', NOW).map((c) => c.id)).toEqual(['later', 'soon', 'none']));

  it('finds cards by the store they are accepted at', () =>
    expect(visibleCards(all, 'active', 'expiry', 'זארה', NOW).map((c) => c.id)).toEqual(['soon']));

  it('puts expired and used cards in the archive tab', () =>
    expect(visibleCards(all, 'archived', 'name', '', NOW).map((c) => c.id).sort()).toEqual(['expired', 'used']));
});
