import type { AppContext } from '../../app/context';
import { currentBalance, type GiftCard } from '../../core/models/gift-card';
import { h } from '../../ui/components/dom';
import { confirmDialog, openSheet } from '../../ui/components/sheet';
import { toast } from '../../ui/components/toast';
import { formatDate } from '../../utils/dates';
import { formatILS, toAgorot } from '../../utils/money';
import { redeem, RedeemError, undoRedemption } from '../balance/balance';
import { exportToCalendar } from '../reminders/calendar-export';
import { cardArt } from './card-art';
import { openCardForm } from './card-form';
import { CATEGORIES } from './categories';
import { expiryLabel } from './expiry-label';
import { networkById } from '../networks/catalog';
import { networkInfo } from '../networks/network-info';

/** A secret (code / PIN) hidden by default, with show and copy. */
function secretRow(label: string, value: string): HTMLElement {
  const text = h('code', { class: 'secret' }, '••••••');
  let shown = false;
  return h(
    'div',
    { class: 'field-row' },
    h('span', { class: 'muted' }, label),
    text,
    h(
      'button',
      {
        class: 'btn small',
        type: 'button',
        onclick: (e: Event) => {
          shown = !shown;
          text.textContent = shown ? value : '••••••';
          (e.target as HTMLButtonElement).textContent = shown ? 'הסתר' : 'הצג';
        },
      },
      'הצג',
    ),
    h(
      'button',
      {
        class: 'btn small',
        type: 'button',
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(value);
            toast(`${label} הועתק`);
          } catch {
            toast('ההעתקה נכשלה');
          }
        },
      },
      'העתק',
    ),
  );
}

const link = (href: string, label: string) =>
  h('a', { class: 'btn small', href, target: '_blank', rel: 'noopener noreferrer' }, label);

export function openCardDetail(ctx: AppContext, cardId: string): void {
  const card = ctx.cards.find((c) => c.id === cardId);
  if (!card) return;
  const balance = currentBalance(card);
  const label = expiryLabel(card);
  const network = networkById(card.networkId);

  const reopen = async (updated: GiftCard) => {
    await ctx.upsert(updated);
    close();
    openCardDetail(ctx, updated.id);
  };

  const amountInput = h('input', {
    type: 'text',
    inputmode: 'decimal',
    placeholder: 'כמה שילמתם? ₪',
    'aria-label': 'סכום הקנייה',
  });
  const redeemForm = h(
    'form',
    {
      class: 'row',
      onsubmit: async (e: Event) => {
        e.preventDefault();
        const amount = toAgorot(amountInput.value);
        if (amount === null) return toast('סכום לא תקין');
        try {
          await reopen(redeem(card, amount));
          toast(`ירד ${formatILS(amount)} מהיתרה`);
        } catch (err) {
          toast(err instanceof RedeemError ? err.message : 'השמירה נכשלה');
        }
      },
    },
    amountInput,
    h('button', { class: 'btn primary', type: 'submit' }, 'הורד מהיתרה'),
  );

  const history = [...card.redemptions].reverse().map((r) =>
    h(
      'li',
      null,
      h('span', null, `−${formatILS(r.amount)}`),
      h('span', { class: 'muted' }, formatDate(r.at.slice(0, 10))),
      h(
        'button',
        {
          class: 'icon-btn',
          type: 'button',
          'aria-label': 'ביטול המימוש',
          onclick: async () => {
            if (await confirmDialog('ביטול מימוש', `להחזיר ${formatILS(r.amount)} ליתרה?`, 'כן, להחזיר')) {
              await reopen(undoRedemption(card, r.id));
            }
          },
        },
        '↩',
      ),
    ),
  );

  const body = h(
    'div',
    { class: 'stack' },
    cardArt(card, 'large'),
    h(
      'div',
      { class: 'balance-line' },
      h('strong', { class: 'big' }, formatILS(balance)),
      h('span', { class: `badge ${label.tone}` }, label.text),
    ),
    h('p', { class: 'muted' }, `${CATEGORIES[card.category].emoji} ${CATEGORIES[card.category].label}`),
    balance > 0 ? redeemForm : null,
    card.code ? secretRow('קוד', card.code) : null,
    card.pin ? secretRow('PIN', card.pin) : null,
    card.redeemUrl || card.whereToUseUrl
      ? h(
          'div',
          { class: 'row' },
          card.redeemUrl ? link(card.redeemUrl, '🔗 מימוש השובר') : null,
          card.whereToUseUrl ? link(card.whereToUseUrl, '🏬 איפה לממש') : null,
        )
      : null,
    network ? networkInfo(network, { showStores: true }) : null,
    card.acceptedAt?.length
      ? h('div', null, network ? h('h3', null, 'חנויות נוספות') : null, h('div', { class: 'chips' }, card.acceptedAt.map((s) => h('span', { class: 'chip' }, s))))
      : null,
    card.notes ? h('p', { class: 'notes' }, card.notes) : null,
    history.length ? h('div', null, h('h3', null, 'היסטוריית מימושים'), h('ul', { class: 'history' }, history)) : null,
    h(
      'div',
      { class: 'row wrap' },
      card.expiresOn && balance > 0
        ? h(
            'button',
            {
              class: 'btn',
              type: 'button',
              onclick: () => {
                exportToCalendar([card]);
                toast('קובץ תזכורת נוצר. הוסיפו אותו ליומן');
              },
            },
            '📅 תזכורת ביומן',
          )
        : null,
      h(
        'button',
        {
          class: 'btn',
          type: 'button',
          onclick: () => {
            close();
            openCardForm(ctx, card);
          },
        },
        '✏️ עריכה',
      ),
      h(
        'button',
        {
          class: 'btn danger',
          type: 'button',
          onclick: async () => {
            if (await confirmDialog('מחיקת כרטיס', `למחוק את "${card.name}"? אי אפשר לבטל.`, 'כן, למחוק')) {
              await ctx.remove(card.id);
              close();
              toast('הכרטיס נמחק');
            }
          },
        },
        '🗑 מחיקה',
      ),
    ),
  );

  const close = openSheet(card.name, body);
}
