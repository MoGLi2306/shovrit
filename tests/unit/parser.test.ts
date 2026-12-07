import { describe, expect, it } from 'vitest';
import { parseCardText } from '../../src/features/autofill/parser';

describe('parseCardText', () => {
  it('reads a BuyMe SMS', () => {
    const sms =
      'BuyMe: קיבלת מתנה בסך 250 ש"ח! קוד השובר: 4829 1736 5520 קוד סודי: 8841. בתוקף עד 31/12/2027. למימוש: https://buyme.co.il/redeem/abc123.';
    expect(parseCardText(sms)).toEqual({
      name: 'BuyMe',
      balance: 25_000,
      expiresOn: '2027-12-31',
      code: '4829 1736 5520',
      pin: '8841',
      redeemUrl: 'https://buyme.co.il/redeem/abc123',
    });
  });

  it('reads a loaded card with ₪ before the amount and a 2-digit year', () => {
    const text = 'כרטיס תו הזהב נטען ב-₪1,000. מספר כרטיס 6012345678901234 תוקף 05.03.28';
    expect(parseCardText(text)).toEqual({
      name: 'תו הזהב',
      networkId: 'tav-hazahav',
      balance: 100_000,
      expiresOn: '2028-03-05',
      code: '6012345678901234',
    });
  });

  it('prefers the amount next to "יתרה" and the date next to "תוקף"', () => {
    const text = 'רכישה ב-01/01/2026 על סך 40 ₪. יתרה: 160 ₪. תוקף הכרטיס 30-06-2027';
    const parsed = parseCardText(text);
    expect(parsed.balance).toBe(16_000);
    expect(parsed.expiresOn).toBe('2027-06-30');
  });

  it('ignores impossible dates', () => expect(parseCardText('תוקף 31/02/2027').expiresOn).toBeUndefined());

  it('returns nothing for unrelated text', () => expect(parseCardText('שלום, מה שלומך?')).toEqual({}));
});
