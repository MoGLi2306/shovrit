import type { AppContext } from '../../app/context';
import { currentBalance, type GiftCard } from '../../core/models/gift-card';
import { h } from '../../ui/components/dom';
import { toast } from '../../ui/components/toast';
import { formatILS } from '../../utils/money';
import { exportToCalendar } from '../reminders/calendar-export';
import { openSettings } from '../settings/settings-sheet';
import { cardArt } from './card-art';
import { openCardDetail } from './card-detail';
import { openCardForm } from './card-form';
import { expiryLabel } from './expiry-label';
import { summary, visibleCards, type SortKey, type Tab } from './filters';
import { matchedStore } from '../networks/store-search';

const SORTS: Array<[SortKey, string]> = [
  ['expiry', 'לפי תוקף'],
  ['amount', 'לפי סכום'],
  ['name', 'לפי שם'],
  ['recent', 'נוספו לאחרונה'],
];

function cardRow(ctx: AppContext, card: GiftCard): HTMLElement {
  const label = expiryLabel(card);
  const store = ctx.ui.query ? matchedStore(card, ctx.ui.query) : undefined;
  return h(
    'li',
    null,
    h(
      'button',
      { class: 'card-row', type: 'button', onclick: () => openCardDetail(ctx, card.id) },
      cardArt(card, 'small'),
      h(
        'span',
        { class: 'card-row-text' },
        h('strong', null, card.name),
        store ? h('span', { class: 'badge ok' }, `✓ מתקבל ב${store}`) : h('span', { class: `badge ${label.tone}` }, label.text),
      ),
      h('span', { class: 'card-row-amount' }, formatILS(currentBalance(card))),
    ),
  );
}

export function renderMain(ctx: AppContext): HTMLElement {
  const stats = summary(ctx.cards);
  const list = h('ul', { class: 'card-list' });

  const fillList = () => {
    const cards = visibleCards(ctx.cards, ctx.ui.tab, ctx.ui.sort, ctx.ui.query);
    if (cards.length > 0) {
      list.replaceChildren(...cards.map((c) => cardRow(ctx, c)));
      return;
    }
    const empty = ctx.ui.query
      ? 'אין כרטיס שמתאים לחיפוש'
      : ctx.ui.tab === 'active'
        ? 'עוד אין כרטיסים. הוסיפו את הראשון 👇'
        : 'אין כרטיסים שפג תוקפם או נוצלו';
    list.replaceChildren(h('li', { class: 'empty' }, empty));
  };

  const tabButton = (tab: Tab, label: string) =>
    h(
      'button',
      {
        type: 'button',
        role: 'tab',
        class: ctx.ui.tab === tab ? 'tab active' : 'tab',
        'aria-selected': String(ctx.ui.tab === tab),
        onclick: () => {
          ctx.ui.tab = tab;
          ctx.rerender();
        },
      },
      label,
    );

  const soonBanner =
    stats.soon.length > 0
      ? h(
          'div',
          { class: 'banner', role: 'alert' },
          h('span', null, `⏰ ${stats.soon.length === 1 ? 'כרטיס אחד פג' : `${stats.soon.length} כרטיסים פגים`} תוך 30 יום`),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: () => {
                exportToCalendar(stats.soon);
                toast('קובץ תזכורות נוצר. בחרו "הוסף הכל" ביומן');
              },
            },
            '📅 תזכורת ביומן',
          ),
        )
      : null;

  const view = h(
    'main',
    { class: 'main' },
    h(
      'header',
      { class: 'top' },
      h('h1', null, '🎁 שוברית'),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'הגדרות וגיבוי', onclick: () => openSettings(ctx) }, '⚙️'),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'נעילה', onclick: () => ctx.lock() }, '🔒'),
      ),
    ),
    h(
      'section',
      { class: 'tiles' },
      h('div', { class: 'tile' }, h('strong', null, formatILS(stats.total)), h('span', null, 'סה״כ יתרה')),
      h('div', { class: 'tile' }, h('strong', null, String(stats.count)), h('span', null, 'כרטיסים')),
      h(
        'div',
        { class: stats.soon.length ? 'tile warn' : 'tile' },
        h('strong', null, String(stats.soon.length)),
        h('span', null, 'פגים בקרוב'),
      ),
    ),
    soonBanner,
    h('input', {
      class: 'search',
      type: 'search',
      placeholder: '🔍 איפה אני? (למשל: קסטרו, fox)',
      value: ctx.ui.query,
      'aria-label': 'חיפוש',
      oninput: (e: Event) => {
        ctx.ui.query = (e.target as HTMLInputElement).value;
        fillList();
      },
    }),
    h(
      'div',
      { class: 'controls' },
      h('div', { class: 'tabs', role: 'tablist' }, tabButton('active', 'פעילים'), tabButton('archived', 'פגו / נוצלו')),
      h(
        'select',
        {
          'aria-label': 'מיון',
          onchange: (e: Event) => {
            ctx.ui.sort = (e.target as HTMLSelectElement).value as SortKey;
            fillList();
          },
        },
        SORTS.map(([key, label]) => h('option', { value: key, selected: ctx.ui.sort === key }, label)),
      ),
    ),
    list,
    h('button', { class: 'fab', type: 'button', onclick: () => openCardForm(ctx) }, '＋ הוספת כרטיס'),
  );
  fillList();
  return view;
}
