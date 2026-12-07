import { describe, expect, it } from 'vitest';
import { parseCardText } from '../../src/features/autofill/parser';
import { visibleCards } from '../../src/features/cards/filters';
import { detectNetwork, NETWORKS } from '../../src/features/networks/catalog';
import { matchedStore } from '../../src/features/networks/store-search';
import { makeCard, NOW } from './helpers';

describe('catalog', () => {
  it('has unique ids and https links', () => {
    expect(new Set(NETWORKS.map((n) => n.id)).size).toBe(NETWORKS.length);
    for (const n of NETWORKS) {
      expect(n.storesUrl).toMatch(/^https:\/\//);
      if (n.balanceUrl) expect(n.balanceUrl).toMatch(/^https:\/\//);
    }
  });

  it('copies stores only where it claims to', () => {
    for (const n of NETWORKS) {
      if (n.coverage === 'link-only') expect(n.stores).toHaveLength(0);
      else expect(n.stores.length).toBeGreaterThan(5);
    }
  });

  it('has the full Tav HaZahav list', () => expect(NETWORKS.find((n) => n.id === 'tav-hazahav')!.stores.length).toBe(227));

  it('marks the unverified list as unofficial', () => expect(NETWORKS.find((n) => n.id === 'hever')!.official).toBe(false));
});

describe('detectNetwork', () => {
  it.each([
    ['קיבלת גיפט קארד עזריאלי מטעם מועדון חבר בסך 300 ש"ח', 'hever-azrieli'],
    ['כרטיס חבר שלך נטען ב-500 ₪', 'hever'],
    ['קיבלת DREAM GIFT CARD בסך 200 ₪', 'dream-card'],
    ['שובר דרים קארד', 'dream-card'],
    ['כרטיס תו פלוס מבית קרפור', 'tav-plus'],
    ['BUYME STYLE - קיבלת מתנה', 'buyme-style'],
    ['גיפט קארד מבית Swish', 'swish-plus'],
  ])('%s -> %s', (text, id) => expect(detectNetwork(text)?.id).toBe(id));

  it('does not take the word "friend" for Hever', () => expect(detectNetwork('מתנה ליום הולדת לחבר הכי טוב')).toBeUndefined());

  it('fills the network from an SMS', () => {
    const parsed = parseCardText('קיבלת DREAM GIFT CARD בסך 200 ₪, בתוקף עד 01/06/2028');
    expect(parsed.networkId).toBe('dream-card');
    expect(parsed.name).toBe('Dream Card');
    expect(parsed.balance).toBe(20_000);
  });
});

describe('store search', () => {
  const tav = makeCard({ id: 'tav', name: 'תו מהעבודה', networkId: 'tav-hazahav' });
  const dream = makeCard({ id: 'dream', name: 'מתנה מסבתא', networkId: 'dream-card' });
  const own = makeCard({ id: 'own', name: 'שובר', acceptedAt: ['מסעדת הדג הכחול'] });
  const cards = [tav, dream, own];
  const ids = (q: string) => visibleCards(cards, 'active', 'name', q, NOW).map((c) => c.id).sort();

  it('finds every card good at Fox, in Hebrew or English', () => {
    expect(ids('פוקס')).toEqual(['dream', 'tav']);
    expect(ids('fox')).toEqual(['dream', 'tav']);
  });

  it('only Tav HaZahav works at Castro', () => expect(ids('קסטרו')).toEqual(['tav']));

  it('matches H&M however it is typed', () => {
    expect(matchedStore(tav, 'h&m')).toBe("אייצ' אנד אם");
    expect(matchedStore(tav, 'אייצ אנד אם')).toBe("אייצ' אנד אם");
  });

  it('still searches stores typed by hand', () => expect(ids('הדג')).toEqual(['own']));

  it('ignores a single letter', () => expect(matchedStore(tav, 'פ')).toBeUndefined());
});
