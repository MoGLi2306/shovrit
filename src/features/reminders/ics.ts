import { currentBalance, type GiftCard } from '../../core/models/gift-card';
import { formatILS } from '../../utils/money';
import { daysUntil, parseISODate } from '../../utils/dates';

/**
 * Alarms at 09:00 local: 30 days, 7 days and 1 day before the expiry, and on the day.
 * The event is all-day, so triggers are relative to midnight at its start.
 */
const ALARMS = [
  { daysBefore: 30, trigger: '-P29DT15H' },
  { daysBefore: 7, trigger: '-P6DT15H' },
  { daysBefore: 1, trigger: '-PT15H' },
  { daysBefore: 0, trigger: 'PT9H' },
];

const escapeText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const compact = (iso: string) => iso.replace(/-/g, '');

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Folds a content line at 75 octets (RFC 5545 §3.1), safe for multi-byte Hebrew. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > 75) {
      parts.push(cur);
      cur = ' ';
      bytes = 1;
    }
    cur += ch;
    bytes += n;
  }
  parts.push(cur);
  return parts.join('\r\n');
}

/**
 * Builds a calendar file with one all-day event per card on its expiry date.
 * Deliberately leaves out the code and the PIN: calendars sync to the cloud.
 */
export function buildIcs(cards: GiftCard[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shovrit//Gift cards//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const card of cards) {
    if (!card.expiresOn || daysUntil(card.expiresOn, now) < 0) continue;
    const start = parseISODate(card.expiresOn);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    const endIso = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, '0')}${String(end.getDate()).padStart(2, '0')}`;
    const balance = formatILS(currentBalance(card));
    lines.push(
      'BEGIN:VEVENT',
      `UID:${card.id}@shovrit`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART;VALUE=DATE:${compact(card.expiresOn)}`,
      `DTEND;VALUE=DATE:${endIso}`,
      `SUMMARY:${escapeText(`🎁 פג תוקף: ${card.name} (${balance})`)}`,
      `DESCRIPTION:${escapeText(`נשארו ${balance} ב"${card.name}". לממש לפני שהתוקף פג. הפרטים המלאים באפליקציית שוברית.`)}`,
      'TRANSP:TRANSPARENT',
    );
    for (const alarm of ALARMS) {
      const fires = new Date(start.getFullYear(), start.getMonth(), start.getDate() - alarm.daysBefore, 9);
      if (fires <= now) continue;
      const when = alarm.daysBefore === 0 ? 'היום' : alarm.daysBefore === 1 ? 'מחר' : `בעוד ${alarm.daysBefore} ימים`;
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `TRIGGER:${alarm.trigger}`,
        `DESCRIPTION:${escapeText(`${card.name}: התוקף פג ${when}`)}`,
        'END:VALARM',
      );
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
