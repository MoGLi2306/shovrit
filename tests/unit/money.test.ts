import { describe, expect, it } from 'vitest';
import { agorotToInput, formatILS, toAgorot } from '../../src/utils/money';

describe('toAgorot', () => {
  it.each([
    ['250', 25_000],
    ['1,000.5', 100_050],
    ['₪ 80', 8_000],
    ['99.99', 9_999],
    ['120 ש"ח', 12_000],
  ])('%s -> %i', (input, expected) => expect(toAgorot(input)).toBe(expected));

  it.each(['', 'abc', '1.234', '-5'])('rejects %j', (input) => expect(toAgorot(input)).toBeNull());
});

describe('formatting', () => {
  it('shows whole shekels without decimals', () => expect(formatILS(25_000)).toBe('₪250'));
  it('shows agorot when there are any', () => expect(formatILS(1_050)).toBe('₪10.50'));
  it('round-trips through the input', () => expect(toAgorot(agorotToInput(1_050))).toBe(1_050));
});
