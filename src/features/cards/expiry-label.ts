import type { GiftCard } from '../../core/models/gift-card';
import { daysUntil, formatDate } from '../../utils/dates';
import { cardStatus, SOON_DAYS } from './filters';

/** Short text and tone for a card's expiry: "עוד 5 ימים" (warn), "נוצל" (muted)... */
export function expiryLabel(card: GiftCard, now = new Date()): { text: string; tone: 'ok' | 'warn' | 'muted' } {
  const status = cardStatus(card, now);
  if (status === 'used') return { text: 'נוצל', tone: 'muted' };
  if (!card.expiresOn) return { text: 'ללא תוקף', tone: 'ok' };
  const days = daysUntil(card.expiresOn, now);
  if (days < 0) return { text: 'פג תוקף', tone: 'muted' };
  if (days === 0) return { text: 'פג היום!', tone: 'warn' };
  if (days === 1) return { text: 'פג מחר', tone: 'warn' };
  if (days <= SOON_DAYS) return { text: `עוד ${days} ימים`, tone: 'warn' };
  return { text: `עד ${formatDate(card.expiresOn)}`, tone: 'ok' };
}
