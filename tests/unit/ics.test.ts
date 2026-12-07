import { describe, expect, it } from 'vitest';
import { buildIcs } from '../../src/features/reminders/ics';
import { makeCard, NOW } from './helpers';

describe('buildIcs', () => {
  const card = makeCard({ name: 'BuyMe, יום הולדת', code: 'SECRET-CODE', pin: '9999' });
  const ics = buildIcs([card], NOW);

  it('makes an all-day event on the expiry date', () => {
    expect(ics).toContain('DTSTART;VALUE=DATE:20271231');
    expect(ics).toContain('DTEND;VALUE=DATE:20280101');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  });

  it('adds four alarms when the expiry is far away', () => expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(4));

  it('never puts the code or the PIN in the calendar', () => {
    expect(ics).not.toContain('SECRET');
    expect(ics).not.toContain('9999');
  });

  it('escapes commas', () => expect(ics.replace(/\r\n /g, '')).toContain('BuyMe\\, יום הולדת'));

  it('keeps every line within 75 bytes', () => {
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('skips alarms that are already in the past', () => {
    const near = buildIcs([makeCard({ expiresOn: '2026-12-10' })], NOW);
    expect(near.match(/BEGIN:VALARM/g)).toHaveLength(2); // the day before and on the day
  });

  it('skips expired cards', () => expect(buildIcs([makeCard({ expiresOn: '2026-12-01' })], NOW)).not.toContain('VEVENT'));
});
