import { isoFromParts } from '../../utils/dates';
import { detectNetwork } from '../networks/catalog';
import { toAgorot } from '../../utils/money';

/** What could be read from an SMS, an email or a screenshot. Every field is a guess. */
export interface ParsedCard {
  name?: string;
  networkId?: string;
  balance?: number;
  expiresOn?: string;
  code?: string;
  pin?: string;
  redeemUrl?: string;
}

const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?`;
const AMOUNT_RE = new RegExp(String.raw`₪\s*(${NUM})|(${NUM})\s*(?:₪|ש["״']?ח|שקלים|שקל|NIS|ILS)`, 'gi');
const BALANCE_HINT = /יתר|בסך|סכום|שווי|טעון|נטען|טעינה|ערך|balance|amount|value/i;
const DATE_RE = /(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/g;
const EXPIRY_HINT = /תוקף|בתוקף|עד|valid|expir|exp/i;
const PIN_RE = /(?:PIN|פין|קוד\s*סודי|CVV)\s*[:：#-]?\s*(\d{3,8})/i;
const CODE_RE =
  /(?:קוד(?:\s*ה?(?:שובר|כרטיס|מימוש|מתנה))?|מספר\s*ה?(?:כרטיס|שובר)|מס['׳]\s*ה?(?:כרטיס|שובר)|code|card\s*(?:no\.?|number))(?!\s*סודי)\s*[:：#-]?\s*([A-Z0-9][A-Z0-9-]{3,30}(?:\s\d{2,})*)/i;
const URL_RE = /https?:\/\/[^\s<>"']+/i;

/** Known issuers and chains, matched first so the card gets a clean name. */
const BRANDS: Array<[RegExp, string]> = [
  [/buy\s*me|ביי\s*מי/i, 'BuyMe'],
  [/תו\s*הזהב/, 'תו הזהב'],
  [/תו\s*פלוס|tav\s*plus/i, 'תו פלוס'],
  [/נופשונית|nofshonit/i, 'נופשונית'],
  [/dream\s*card|דרים\s*קארד/i, 'Dream Card'],
  [/max\s*gift|גיפט\s*קארד\s*של\s*מקס|מקס\s*גיפט/i, 'Max Gift Card'],
  [/שופרסל|shufersal/i, 'שופרסל'],
  [/רמי\s*לוי/, 'רמי לוי'],
  [/ויקטורי/, 'ויקטורי'],
  [/יוחננוף/, 'יוחננוף'],
  [/איקאה|ikea/i, 'איקאה'],
  [/קסטרו|castro/i, 'קסטרו'],
  [/פוקס|\bfox\b/i, 'Fox'],
  [/זארה|zara/i, 'Zara'],
  [/H&M/i, 'H&M'],
  [/סטימצקי|steimatzky/i, 'סטימצקי'],
  [/צומת\s*ספרים/, 'צומת ספרים'],
  [/סופר[-\s]?פארם|super[-\s]?pharm/i, 'סופר-פארם'],
  [/יס\s*פלאנט|yes\s*planet/i, 'יס פלאנט'],
  [/סינמה\s*סיטי|cinema\s*city/i, 'סינמה סיטי'],
  [/wolt|וולט/i, 'Wolt'],
  [/תן\s*ביס|10bis/i, 'תן ביס'],
  [/cibus|סיבוס/i, 'סיבוס'],
];

const hintBefore = (text: string, index: number, re: RegExp, window = 30) =>
  re.test(text.slice(Math.max(0, index - window), index));

function findBalance(text: string): number | undefined {
  let first: number | undefined;
  for (const m of text.matchAll(AMOUNT_RE)) {
    const value = toAgorot(m[1] ?? m[2]);
    if (value === null || value === 0) continue;
    if (hintBefore(text, m.index, BALANCE_HINT)) return value;
    first ??= value;
  }
  return first;
}

function findExpiry(text: string): string | undefined {
  let latest: string | undefined;
  for (const m of text.matchAll(DATE_RE)) {
    const iso = isoFromParts(Number(m[1]), Number(m[2]), Number(m[3]));
    if (!iso) continue;
    if (hintBefore(text, m.index, EXPIRY_HINT)) return iso;
    if (!latest || iso > latest) latest = iso;
  }
  return latest;
}

function findName(text: string): string | undefined {
  for (const [re, name] of BRANDS) if (re.test(text)) return name;
  return undefined;
}

export function parseCardText(text: string): ParsedCard {
  const result: ParsedCard = {};
  const network = detectNetwork(text);
  if (network) result.networkId = network.id;
  const name = network?.name ?? findName(text);
  if (name) result.name = name;
  const balance = findBalance(text);
  if (balance !== undefined) result.balance = balance;
  const expiresOn = findExpiry(text);
  if (expiresOn) result.expiresOn = expiresOn;
  const pin = PIN_RE.exec(text)?.[1];
  if (pin) result.pin = pin;
  const code = CODE_RE.exec(text)?.[1]?.trim();
  if (code && /\d/.test(code) && code !== pin) result.code = code;
  const url = URL_RE.exec(text)?.[0]?.replace(/[.,;:)\]]+$/, '');
  if (url) result.redeemUrl = url;
  return result;
}
