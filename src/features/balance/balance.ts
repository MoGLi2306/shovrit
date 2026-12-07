import { currentBalance, type GiftCard } from '../../core/models/gift-card';
import { newId } from '../../utils/id';

export class RedeemError extends Error {}

/** Takes an amount (agorot) off the card's balance and records it in the history. */
export function redeem(card: GiftCard, amount: number, note?: string, now = new Date()): GiftCard {
  if (!Number.isInteger(amount) || amount <= 0) throw new RedeemError('הסכום חייב להיות גדול מאפס');
  if (amount > currentBalance(card)) throw new RedeemError('הסכום גדול מהיתרה בכרטיס');
  const at = now.toISOString();
  return {
    ...card,
    redemptions: [...card.redemptions, { id: newId(), amount, at, ...(note ? { note } : {}) }],
    updatedAt: at,
  };
}

/** Removes a redemption (a mistake), returning its amount to the balance. */
export function undoRedemption(card: GiftCard, redemptionId: string, now = new Date()): GiftCard {
  return {
    ...card,
    redemptions: card.redemptions.filter((r) => r.id !== redemptionId),
    updatedAt: now.toISOString(),
  };
}

/** Sets the balance shown today by adjusting the initial balance, keeping the history. */
export function withBalance(card: GiftCard, balance: number): GiftCard {
  const used = card.initialBalance - currentBalance(card);
  return { ...card, initialBalance: balance + used };
}
