import { TAV_HAZAHAV_STORES } from './tav-hazahav-stores';

/**
 * How complete our copy of the store list is:
 * - full:      the whole list from the issuer's page
 * - partial:   only part of it (the rest is in the official link)
 * - link-only: the list is too long or changes too often to copy; only the official link
 */
export type Coverage = 'full' | 'partial' | 'link-only';

export interface CardNetwork {
  id: string;
  name: string;
  /** Finds the network in an SMS, an email or OCR text. */
  detect: RegExp;
  /** Official page with the full, current list of stores. */
  storesUrl: string;
  balanceUrl?: string;
  balancePhone?: string;
  stores: readonly string[];
  coverage: Coverage;
  /** false when the list comes from a third party, not the issuer. */
  official: boolean;
  /** Where the list was taken from and when (YYYY-MM-DD). */
  source: string;
  checkedOn: string;
  /** Anything the holder must know (e.g. only inside certain malls). */
  note?: string;
}

/**
 * Card networks with their stores. The lists were read from the issuers' own pages
 * (or marked unofficial) on the date in `checkedOn`; stores join and leave, so every
 * network keeps the link to the official list.
 * Order matters for detection: the more specific network comes first.
 */
export const NETWORKS: readonly CardNetwork[] = [
  {
    id: 'hever-azrieli',
    name: 'חבר – גיפט קארד עזריאלי',
    detect: /עזריאלי.{0,40}חבר|חבר.{0,40}עזריאלי|azrieli.{0,40}hever/i,
    storesUrl:
      'https://buyme.co.il/page/%D7%A2%D7%A1%D7%A7%D7%99%D7%9D%20%D7%9E%D7%9B%D7%91%D7%93%D7%99%D7%9D%20%D7%A2%D7%96%D7%A8%D7%99%D7%90%D7%9C%D7%99%20%D7%97%D7%91%D7%A8%20(%D7%92%D7%A8%D7%A1%D7%94%20%D7%A0%D7%92%D7%99%D7%A9%D7%94)',
    stores: [
      'גולף אנד קו', 'גולף', 'גולף קידס', 'פולגת', 'מקס מורטי', 'אינטימה', 'כיתן', 'פמינה', "ג'אמפ אנד עונות",
      'אופטיקנה', 'תיק התיקים', 'גולברי', 'פוטלוקר', 'קונברס', 'בילבונג', 'קוויקסילבר', 'בורדריידרס', 'ללין', 'ארי',
      'אמריקן איגל', 'יאנגה', 'רובי ביי', 'שילב', 'סאנגלאס האט', 'מיננה', 'פוקס הום', 'פוקס', "דה צ'ילדרנס פלייס",
      'מנגו', 'פליינג טייגר', 'הום סטייל', "בורגר ראנץ'", 'אופטיקה הלפרין', 'סבון', 'טרקלין חשמל', 'מאק', 'אסתי לאודר',
      'בובי בראון', 'אריסטו שמט', 'סטימצקי', 'און', 'יולו', 'טוס', 'דסיגואל', 'סולתם', 'וינטג׳ אוריג׳ינל',
      'מחסני חשמל', 'אילמקיאז׳', 'טופ טן', 'הודיס', 'קרולינה למקה', 'איב רושה', 'קיקו מילאנו', 'אורבניקה', 'קסטרו',
      'קסטרו הום', 'נאוטיקה', 'טימברלנד', 'ניין ווסט', 'גלי', 'לי קופר', 'אלדו', 'לי קופר קידס', 'ורדינון', 'נעמן',
      'אפרודיטה', 'בוניטה דה מאס', 'צומת ספרים', 'ליאור מוצרי חשמל', "אינטר ג'ינס", 'סטיב מאדן', 'ריפליי', 'נייקי',
      'פוד אפיל', 'אאוטסיידרס', 'קולומביה',
    ],
    coverage: 'full',
    official: true,
    source: 'BuyMe (מנפיקת הכרטיס עבור "חבר" וקניוני עזריאלי)',
    checkedOn: '2026-12-07',
    note:
      'מתקבל רק בחנויות שבקניוני עזריאלי: איילון, הנגב, תל אביב, חולון, הוד השרון, מודיעין, גבעתיים, חיפה, עכו, אאוטלט הרצליה, אאוטלט אור יהודה, ראשונים, ירושלים, רמלה, מול הים אילת, מרכז העסקים חולון ושרונה.',
  },
  {
    id: 'hever',
    name: 'חבר (כרטיס נטען)',
    detect: /מועדון\s*חבר|כרטיס\s*חבר|["״]חבר["״]|\bhever\b|\bhvr\b/i,
    storesUrl: 'https://www.hvr.co.il/',
    balancePhone: '03-6100100',
    stores: ['אמפוריום', 'פקטורי 54', 'פוקס', 'פוקס הום', 'אייצ\' אנד או', 'טרמינל איקס', 'ללין', 'אייס', 'אוטו דיפו', 'שקם אלקטריק', 'פוטלוקר', 'סינמה סיטי'],
    coverage: 'partial',
    official: false,
    source: 'Click Coupon (אתר צד שלישי). הרשימה הרשמית נמצאת באזור האישי באתר "חבר", שדורש כניסה',
    checkedOn: '2026-12-07',
    note: 'הרשימה לא אומתה מול "חבר". את הרשימה המלאה רואים באזור האישי באתר "חבר".',
  },
  {
    id: 'tav-hazahav',
    name: 'תו הזהב',
    detect: /תו\s*הזהב|tav\s*ha\s*zahav/i,
    storesUrl: 'https://tavhazahav.shufersal.co.il/tavhazahav/home',
    balanceUrl: 'https://tavhazahav.shufersal.co.il/tavhazahav/home',
    stores: TAV_HAZAHAV_STORES,
    coverage: 'full',
    official: true,
    source: 'האתר הרשמי של תו הזהב (שופרסל)',
    checkedOn: '2026-12-07',
  },
  {
    id: 'dream-card',
    name: 'Dream Card',
    detect: /dream\s*(?:gift\s*)?card|דרים\s*קא?רד/i,
    storesUrl: 'https://dreamgiftcard.co.il/',
    balanceUrl: 'https://dreamgiftcard.co.il/voucher-budget',
    stores: [
      'פוקס', 'פוקס הום', 'אמריקן איגל', 'נייקי', 'פוטלוקר', 'שילב', "דה צ'ילדרנס פלייס", 'מנגו', 'יאנגה', 'ארי', 'ללין',
      'בילבונג', 'בורדריידרס', 'קוויקסילבר', 'קונברס', 'פליינג טייגר', 'מיננה', 'רובי ביי', 'סאנגלאס האט', "ג'מבו",
      'Strongful', 'ADAH', 'איתי ברנדס', 'טרמינל איקס',
    ],
    coverage: 'full',
    official: true,
    source: 'האתר הרשמי של Dream Gift Card (קבוצת פוקס)',
    checkedOn: '2026-12-07',
    note: 'מותגי קבוצת פוקס, יותר מ-830 חנויות.',
  },
  {
    id: 'tav-plus',
    name: 'תו פלוס',
    detect: /תו\s*פלוס|tav\s*plus/i,
    storesUrl: 'https://tavplus.co.il/wp-content/uploads/2022/02/301441.6_alon_tav-plus_f2-1.pdf',
    balanceUrl: 'https://tavplus.mltp.co.il/',
    balancePhone: '077-6051717',
    stores: [
      'קרפור', 'ללין', 'פוקס הום', 'פוקס', 'ארי', 'אמריקן איגל', 'מנגו', 'בילבונג', 'מיננה', "דה צ'ילדרנס פלייס", 'שילב',
      'פוטלוקר', 'ורדינון', 'נעמן', 'שבילים', 'סטיב מאדן', "אינטר ג'ינס", 'סינמה סיטי', 'גולף', 'מחסני חשמל',
      'שקם אלקטריק', 'ארקוסטיל', 'אדידס',
    ],
    coverage: 'partial',
    official: true,
    source: 'עלון הרשתות הרשמי של תו פלוס (קרפור), מעודכן ל-17.11.26',
    checkedOn: '2026-12-07',
    note: 'מתקבל ביותר מ-100 רשתות ו-150 סניפי מזון. כאן מופיעה רק רשימה חלקית. לחלק מהרשתות יש החרגות (חנויות עודפים, חברי מועדון).',
  },
  {
    id: 'buyme-style',
    name: 'BUYME STYLE',
    detect: /buy\s*me\s*style/i,
    storesUrl: 'https://buyme.co.il/brands/7565407',
    stores: [],
    coverage: 'link-only',
    official: true,
    source: 'BuyMe',
    checkedOn: '2026-12-07',
    note: '254 מותגי אופנה ולייף סטייל. הרשימה המלאה בקישור.',
  },
  {
    id: 'buyme-together',
    name: 'BUYME TOGETHER',
    detect: /buy\s*me\s*together/i,
    storesUrl: 'https://buyme.co.il/brands/17574075',
    stores: [],
    coverage: 'link-only',
    official: true,
    source: 'BuyMe',
    checkedOn: '2026-12-07',
  },
  {
    id: 'buyme-all',
    name: 'BUYME ALL',
    detect: /buy\s*me\s*all/i,
    storesUrl: 'https://buyme.co.il/brands/13438757',
    stores: [],
    coverage: 'link-only',
    official: true,
    source: 'BuyMe',
    checkedOn: '2026-12-07',
    note: 'אלפי בתי עסק: מסעדות, ספא, מלונות, אופנה וחוויות. הרשימה המלאה בקישור, עם סינון לפי אזור.',
  },
  {
    id: 'max-gift',
    name: 'MAX גיפט קארד',
    detect: /max\s*(?:super\s*)?gift|גיפט\s*קארד\s*(?:של\s*)?max|מקס\s*גיפט|mygift/i,
    storesUrl: 'https://www.max.co.il/cards/giftcards',
    balanceUrl: 'https://www.gift-card.co.il/',
    balancePhone: '03-6177711',
    stores: [],
    coverage: 'link-only',
    official: true,
    source: 'MAX',
    checkedOn: '2026-12-07',
    note: 'יותר מ-100 רשתות. הרשימה העדכנית בקישור ובאפליקציית MyGift.',
  },
  {
    id: 'swish-plus',
    name: 'Swish Plus (נופשונית)',
    detect: /swish|נופשונית|nofshonit/i,
    storesUrl: 'https://swish.co.il/home/all-gifts-giftcard/product-105380',
    stores: [],
    coverage: 'link-only',
    official: true,
    source: 'Swish (לשעבר נופשונית)',
    checkedOn: '2026-12-07',
    note: 'יותר מ-900 רשתות ומותגים. הרשימה המלאה בעמוד המוצר.',
  },
];

export function networkById(id: string | undefined): CardNetwork | undefined {
  return id ? NETWORKS.find((n) => n.id === id) : undefined;
}

export function detectNetwork(text: string): CardNetwork | undefined {
  return NETWORKS.find((n) => n.detect.test(text));
}
