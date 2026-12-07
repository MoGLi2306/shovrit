/** Category of a gift card. */
export type CardCategory = 'none' | 'food' | 'clothing' | 'entertainment' | 'home' | 'other';

/** One use of a card: an amount taken off its balance. */
export interface Redemption {
  id: string;
  /** Amount in agorot (integer, avoids floating-point errors). */
  amount: number;
  /** ISO date-time. */
  at: string;
  note?: string;
}

/** A gift card, voucher or loaded card. Stored only in encrypted form. */
export interface GiftCard {
  id: string;
  name: string;
  /** Initial balance in agorot. */
  initialBalance: number;
  /** ISO date (YYYY-MM-DD), or null when the card does not expire. */
  expiresOn: string | null;
  code?: string;
  pin?: string;
  category: CardCategory;
  /** Card network from the catalog (תו הזהב, Dream Card...), which brings its list of stores. */
  networkId?: string;
  redeemUrl?: string;
  whereToUseUrl?: string;
  acceptedAt?: string[];
  notes?: string;
  /** Card image as a data URL. */
  image?: string;
  redemptions: Redemption[];
  createdAt: string;
  updatedAt: string;
}

/** Current balance in agorot: the initial balance minus every redemption. */
export function currentBalance(card: GiftCard): number {
  return card.initialBalance - card.redemptions.reduce((sum, r) => sum + r.amount, 0);
}
