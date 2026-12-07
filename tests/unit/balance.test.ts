import { describe, expect, it } from 'vitest';
import { currentBalance } from '../../src/core/models/gift-card';
import { redeem, RedeemError, undoRedemption, withBalance } from '../../src/features/balance/balance';
import { makeCard, NOW } from './helpers';

describe('balance', () => {
  it('takes a purchase off the balance and records it', () => {
    const card = redeem(makeCard(), 4_050, undefined, NOW);
    expect(currentBalance(card)).toBe(20_950);
    expect(card.redemptions).toHaveLength(1);
  });

  it('refuses more than the balance, zero, or fractions of an agora', () => {
    expect(() => redeem(makeCard(), 25_001)).toThrow(RedeemError);
    expect(() => redeem(makeCard(), 0)).toThrow(RedeemError);
    expect(() => redeem(makeCard(), 10.5)).toThrow(RedeemError);
  });

  it('undoes a redemption', () => {
    const card = redeem(makeCard(), 5_000, undefined, NOW);
    expect(currentBalance(undoRedemption(card, card.redemptions[0].id))).toBe(25_000);
  });

  it('editing the balance keeps the history', () => {
    const card = withBalance(redeem(makeCard(), 5_000, undefined, NOW), 15_000);
    expect(currentBalance(card)).toBe(15_000);
    expect(card.redemptions).toHaveLength(1);
  });
});
