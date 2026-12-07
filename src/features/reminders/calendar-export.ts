import type { GiftCard } from '../../core/models/gift-card';
import { downloadText } from '../../utils/download';
import { buildIcs } from './ics';

/** Hands the calendar file to the phone: on iPhone Safari offers "Add to Calendar". */
export function exportToCalendar(cards: GiftCard[]): number {
  const withExpiry = cards.filter((c) => c.expiresOn);
  if (withExpiry.length === 0) return 0;
  downloadText(buildIcs(withExpiry), 'shovrit-reminders.ics', 'text/calendar;charset=utf-8');
  return withExpiry.length;
}
