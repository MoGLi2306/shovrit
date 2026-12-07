import { h } from '../../ui/components/dom';
import { formatDate } from '../../utils/dates';
import type { CardNetwork } from './catalog';

const COVERAGE_TEXT: Record<CardNetwork['coverage'], (n: number) => string> = {
  full: (n) => `מתקבל ב-${n} רשתות`,
  partial: (n) => `${n} רשתות ידועות (רשימה חלקית)`,
  'link-only': () => 'הרשימה ארוכה מדי להעתקה. היא נמצאת בקישור הרשמי',
};

/** Where a network's card is accepted: count, source, note, store chips and the official links. */
export function networkInfo(network: CardNetwork, opts: { showStores: boolean }): HTMLElement {
  const stores = network.stores;
  const chips =
    opts.showStores && stores.length
      ? h(
          'details',
          { class: 'stores' },
          h('summary', null, `הצג את ${stores.length} הרשתות`),
          h('div', { class: 'chips' }, stores.map((s) => h('span', { class: 'chip' }, s))),
        )
      : null;
  return h(
    'div',
    { class: 'network-info' },
    h('strong', null, `🏬 ${COVERAGE_TEXT[network.coverage](stores.length)}`),
    network.note ? h('p', { class: 'note-text' }, network.note) : null,
    chips,
    h(
      'div',
      { class: 'row wrap' },
      h('a', { class: 'btn small', href: network.storesUrl, target: '_blank', rel: 'noopener noreferrer' }, 'לרשימה הרשמית'),
      network.balanceUrl
        ? h('a', { class: 'btn small', href: network.balanceUrl, target: '_blank', rel: 'noopener noreferrer' }, 'בירור יתרה')
        : null,
      network.balancePhone
        ? h('a', { class: 'btn small', href: `tel:${network.balancePhone.replace(/-/g, '')}` }, `📞 ${network.balancePhone}`)
        : null,
    ),
    h(
      'small',
      { class: network.official ? 'muted' : 'warn-text' },
      network.official ? '' : '⚠️ מקור לא רשמי. ',
      `מקור: ${network.source}. נבדק ב-${formatDate(network.checkedOn)}. רשתות נכנסות ויוצאות, אז לפני קנייה גדולה כדאי לבדוק ברשימה הרשמית.`,
    ),
  );
}
