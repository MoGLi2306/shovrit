/** Parses a shekel amount ("250", "1,000.50", "₪ 80") into agorot. Returns null when invalid. */
export function toAgorot(input: string | number): number | null {
  const s = String(input)
    .replace(/ש["״']?ח|NIS|ILS/gi, '')
    .replace(/[₪,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2));
}

/** Formats agorot as shekels: 25000 -> "₪250", 1050 -> "₪10.50". */
export function formatILS(agorot: number): string {
  const hasFraction = agorot % 100 !== 0;
  return (
    '₪' +
    (agorot / 100).toLocaleString('he-IL', {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

/** Agorot as a plain input value: 1050 -> "10.50", 25000 -> "250". */
export function agorotToInput(agorot: number): string {
  return agorot % 100 === 0 ? String(agorot / 100) : (agorot / 100).toFixed(2);
}
