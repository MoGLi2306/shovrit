import type { GiftCard } from '../../core/models/gift-card';
import { networkById } from './catalog';

/** Lowercase, without spaces and punctuation: "H&M" -> "hm", "פוט לוקר" -> "פוטלוקר". */
export const normalizeStore = (s: string): string => s.toLowerCase().replace(/[\s'"׳״`.\-_&+,()]/g, '');

/** Hebrew and English names of the same chain, so "fox" finds "פוקס". */
const SYNONYMS: string[][] = [
  ['פוקס', 'fox'], ['קסטרו', 'castro'], ['גולף', 'golf'], ['מנגו', 'mango'], ['נייקי', 'nike'], ['אדידס', 'adidas'],
  ['פוטלוקר', 'footlocker'], ['אמריקן איגל', 'american eagle'], ['ללין', 'laline'], ['שילב', 'shilav'],
  ["אייצ' אנד אם", 'h&m'], ["אייצ' אנד או", 'h&o'], ['זארה', 'zara'], ['טרמינל איקס', 'terminal x'],
  ['סטימצקי', 'steimatzky'], ['צומת ספרים', 'tzomet'], ['ארי', 'aerie'], ['מיננה', 'minene'], ['יאנגה', 'yanga'],
  ['רובי ביי', 'ruby bay'], ['בילבונג', 'billabong'], ['קוויקסילבר', 'quiksilver', 'quicksilver'], ['קונברס', 'converse'],
  ['פליינג טייגר', 'פליינגטייגר', 'flying tiger'], ['סאנגלאס האט', 'סאן גלאסס', 'sunglass hut'], ['רנואר', 'renuar'],
  ['פקטורי 54', 'factory 54'], ['אמפוריום', 'emporium'], ['המשביר', 'hamashbir'], ['סופר פארם', 'super pharm'],
  ['בי פארם', 'be pharm'], ['שופרסל', 'shufersal'], ['קרפור', 'carrefour'], ['סינמה סיטי', 'cinema city'],
  ['אייס', 'ace'], ['אוטו דיפו', 'auto depot'], ['מגה ספורט', 'mega sport'], ['איב רושה', 'yves rocher'],
  ['סבון', 'sabon'], ['ורדינון', 'vardinon'], ['נעמן', 'naaman'], ["דה צ'ילדרנס פלייס", "children's place"],
  ['ריפליי', 'replay'], ['טימברלנד', 'timberland'], ['לי קופר', 'lee cooper'], ['אלדו', 'aldo'],
  ['סטיב מאדן', 'steve madden'], ['נאוטיקה', 'nautica'], ['טומי הילפיגר', 'tommy hilfiger'],
  ['קלוין קליין', 'calvin klein'], ['ליוויס', 'levis'], ['לקוסט', 'lacoste'], ['פומה', 'puma'], ['ריבוק', 'reebok'],
  ['אסיקס', 'asics'], ["סקצ'רס", 'skechers'], ['ואנס', 'vans'], ['דסיגואל', 'desigual'], ['מאק', 'mac'],
  ['קיקו מילאנו', 'kiko'], ['דלתא', 'delta'], ['כיתן', 'kitan'], ['פולגת', 'polgat'], ['אינטימה', 'intima'],
  ['גאס', 'guess'], ['דיזל', 'diesel'], ['הודיס', 'hoodies'], ['אופטיקנה', 'opticana'], ['שקם אלקטריק', 'shekem'],
  ['דומינוס', 'dominos'], ["בורגר ראנץ'", 'burger ranch'], ['ארקיע', 'arkia'], ['טרקלין חשמל', 'traklin'],
  ['מחסני חשמל', 'machsanei chashmal'], ['קולומביה', 'columbia'], ['אאוטסיידרס', 'outsiders'], ['טוס', 'tous'],
  ['איתי ברנדס', 'itay brands'], ["ג'מבו", 'jumbo'], ['בורדריידרס', 'boardriders'], ['גולברי', 'golbary'],
].map((group) => group.map(normalizeStore));

/** Every spelling the query may stand for. Empty when the query is too short to mean a store. */
function expand(query: string): string[] {
  const q = normalizeStore(query);
  if (q.length < 2) return [];
  const terms = new Set([q]);
  for (const group of SYNONYMS) {
    if (group.some((t) => t === q || (q.length >= 3 && t.startsWith(q)))) group.forEach((t) => terms.add(t));
  }
  return [...terms];
}

/** A store name matches when it contains a term (or starts with it, for 2-letter terms). */
const hit = (store: string, terms: string[]) => {
  const s = normalizeStore(store);
  return terms.some((t) => (t.length >= 3 ? s.includes(t) : s.startsWith(t)));
};

/** All the stores a card is good at: its network's list plus the ones typed by hand. */
export function cardStores(card: GiftCard): string[] {
  return [...(networkById(card.networkId)?.stores ?? []), ...(card.acceptedAt ?? [])];
}

/** The first of the card's stores that matches the query, or undefined. */
export function matchedStore(card: GiftCard, query: string): string | undefined {
  const terms = expand(query);
  if (terms.length === 0) return undefined;
  return cardStores(card).find((s) => hit(s, terms));
}
