import type { AppContext } from '../../app/context';
import { currentBalance, type CardCategory, type GiftCard } from '../../core/models/gift-card';
import { h } from '../../ui/components/dom';
import { openSheet } from '../../ui/components/sheet';
import { toast } from '../../ui/components/toast';
import { newId } from '../../utils/id';
import { fileToCompressedDataUrl } from '../../utils/image';
import { agorotToInput, formatILS, toAgorot } from '../../utils/money';
import { recognizeImage } from '../autofill/ocr';
import { parseCardText, type ParsedCard } from '../autofill/parser';
import { withBalance } from '../balance/balance';
import { cardArt } from './card-art';
import { CATEGORIES } from './categories';
import { NETWORKS, networkById } from '../networks/catalog';
import { networkInfo } from '../networks/network-info';

const optional = (s: string) => s.trim() || undefined;

function field(label: string, control: HTMLElement, hint?: string): HTMLElement {
  return h('label', { class: 'field' }, h('span', null, label, hint ? h('small', null, ` (${hint})`) : null), control);
}

/** Add or edit a card. `existing` means edit. */
export function openCardForm(ctx: AppContext, existing?: GiftCard): void {
  let image = existing?.image;

  const name = h('input', { type: 'text', required: true, value: existing?.name ?? '', autocomplete: 'off' });
  const balance = h('input', {
    type: 'text',
    inputmode: 'decimal',
    required: true,
    value: existing ? agorotToInput(currentBalance(existing)) : '',
  });
  const expiresOn = h('input', { type: 'date', value: existing?.expiresOn ?? '' });
  const code = h('input', { type: 'text', value: existing?.code ?? '', autocomplete: 'off', dir: 'ltr' });
  const pin = h('input', { type: 'text', inputmode: 'numeric', value: existing?.pin ?? '', autocomplete: 'off', dir: 'ltr' });
  const category = h(
    'select',
    null,
    (Object.keys(CATEGORIES) as CardCategory[]).map((key) =>
      h('option', { value: key, selected: (existing?.category ?? 'none') === key }, `${CATEGORIES[key].emoji} ${CATEGORIES[key].label}`),
    ),
  );
  const networkBox = h('div');
  const network = h(
    'select',
    null,
    h('option', { value: '' }, 'לא ידוע / כרטיס של חנות אחת'),
    NETWORKS.map((n) => h('option', { value: n.id, selected: existing?.networkId === n.id }, n.name)),
  );
  const renderNetwork = () => {
    const n = networkById(network.value);
    networkBox.replaceChildren(n ? networkInfo(n, { showStores: false }) : '');
  };
  network.addEventListener('change', () => {
    const n = networkById(network.value);
    if (n && !name.value.trim()) name.value = n.name;
    renderNetwork();
    renderPreview();
  });
  const redeemUrl = h('input', { type: 'url', value: existing?.redeemUrl ?? '', dir: 'ltr' });
  const whereToUseUrl = h('input', { type: 'url', value: existing?.whereToUseUrl ?? '', dir: 'ltr' });
  const acceptedAt = h('input', { type: 'text', value: existing?.acceptedAt?.join(', ') ?? '', placeholder: 'זארה, קסטרו, פוקס' });
  const notes = h('textarea', { rows: '2' }, existing?.notes ?? '');

  // --- image ---
  const preview = h('div', { class: 'preview' });
  const renderPreview = () =>
    preview.replaceChildren(
      cardArt({ name: name.value || 'כרטיס', category: category.value as CardCategory, image }, 'large'),
    );
  const imageInput = h('input', {
    type: 'file',
    accept: 'image/*',
    hidden: true,
    onchange: async () => {
      const file = imageInput.files?.[0];
      if (!file) return;
      image = await fileToCompressedDataUrl(file);
      renderPreview();
    },
  });
  name.addEventListener('input', renderPreview);
  category.addEventListener('change', renderPreview);

  // --- autofill ---
  const status = h('p', { class: 'muted', 'aria-live': 'polite' });
  const apply = (parsed: ParsedCard) => {
    const filled: string[] = [];
    if (parsed.name && !name.value) (name.value = parsed.name), filled.push('שם');
    if (parsed.networkId) {
      network.value = parsed.networkId;
      renderNetwork();
      filled.push(`רשת: ${networkById(parsed.networkId)?.name}`);
    }
    if (parsed.balance !== undefined) (balance.value = agorotToInput(parsed.balance)), filled.push(`יתרה ${formatILS(parsed.balance)}`);
    if (parsed.expiresOn) (expiresOn.value = parsed.expiresOn), filled.push('תוקף');
    if (parsed.code) (code.value = parsed.code), filled.push('קוד');
    if (parsed.pin) (pin.value = parsed.pin), filled.push('PIN');
    if (parsed.redeemUrl) (redeemUrl.value = parsed.redeemUrl), filled.push('קישור');
    renderPreview();
    status.textContent = filled.length
      ? `✓ מולא: ${filled.join(', ')}. בדקו שהכל נכון לפני השמירה.`
      : 'לא מצאתי פרטים. אפשר למלא ידנית.';
  };
  const pasteBox = h('textarea', { rows: '3', placeholder: 'הדביקו כאן את ה-SMS או המייל שקיבלתם עם השובר' });
  const ocrInput = h('input', {
    type: 'file',
    accept: 'image/*',
    hidden: true,
    onchange: async () => {
      const file = ocrInput.files?.[0];
      if (!file) return;
      status.textContent = 'קורא את התמונה… (בפעם הראשונה זה לוקח קצת יותר)';
      try {
        const text = await recognizeImage(file, (p) => (status.textContent = `קורא את התמונה… ${Math.round(p * 100)}%`));
        apply(parseCardText(text));
        if (!image) {
          image = await fileToCompressedDataUrl(file);
          renderPreview();
        }
      } catch {
        status.textContent = 'קריאת התמונה נכשלה. צריך חיבור לאינטרנט בפעם הראשונה.';
      }
      ocrInput.value = '';
    },
  });
  const autofill = h(
    'details',
    { class: 'autofill', open: !existing },
    h('summary', null, '✨ מילוי אוטומטי'),
    h(
      'div',
      { class: 'stack' },
      pasteBox,
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => apply(parseCardText(pasteBox.value)) }, '📋 מלא מהטקסט'),
        h('button', { class: 'btn', type: 'button', onclick: () => ocrInput.click() }, '📷 מצילום מסך'),
      ),
      ocrInput,
      status,
      h('small', { class: 'muted' }, '🔒 הכל מעובד בטלפון. הטקסט והתמונה לא נשלחים לשום מקום.'),
    ),
  );

  const form = h(
    'form',
    {
      class: 'stack',
      novalidate: true,
      onsubmit: async (e: Event) => {
        e.preventDefault();
        const amount = toAgorot(balance.value);
        if (!name.value.trim()) return toast('חסר שם לכרטיס');
        if (amount === null) return toast('היתרה לא תקינה');
        const now = new Date().toISOString();
        const fields = {
          name: name.value.trim(),
          expiresOn: expiresOn.value || null,
          code: optional(code.value),
          pin: optional(pin.value),
          category: category.value as CardCategory,
          networkId: network.value || undefined,
          redeemUrl: optional(redeemUrl.value),
          whereToUseUrl: optional(whereToUseUrl.value),
          acceptedAt: acceptedAt.value.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean),
          notes: optional(notes.value),
          image,
          updatedAt: now,
        };
        const card: GiftCard = existing
          ? withBalance({ ...existing, ...fields }, amount)
          : { id: newId(), initialBalance: amount, redemptions: [], createdAt: now, ...fields };
        try {
          await ctx.upsert(card);
          close();
          toast(existing ? 'הכרטיס עודכן' : 'הכרטיס נשמר 🎉');
        } catch {
          toast('השמירה נכשלה');
        }
      },
    },
    existing ? null : autofill,
    preview,
    field('שם הכרטיס', name),
    h('div', { class: 'grid2' }, field('יתרה נוכחית (₪)', balance), field('תוקף', expiresOn)),
    h('div', { class: 'grid2' }, field('קוד / מספר כרטיס', code, 'לא חובה'), field('PIN', pin, 'לא חובה')),
    field('קטגוריה', category),
    field('רשת הכרטיס', network, 'קובעת איפה הכרטיס מתקבל'),
    networkBox,
    field('חנויות נוספות', acceptedAt, 'אם יש, מופרדות בפסיק'),
    field('קישור למימוש השובר', redeemUrl, 'לא חובה'),
    field('קישור: איפה לממש', whereToUseUrl, 'רשימת בתי עסק, לא חובה'),
    field('הערות', notes, 'לא חובה'),
    h(
      'div',
      { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => imageInput.click() }, '🖼 תמונת כרטיס'),
      h(
        'button',
        {
          class: 'btn',
          type: 'button',
          onclick: () => {
            image = undefined;
            renderPreview();
          },
        },
        'הסרת תמונה',
      ),
      imageInput,
    ),
    h('div', { class: 'row sticky-actions' }, h('button', { class: 'btn primary grow', type: 'submit' }, 'שמירה')),
  );
  renderPreview();
  renderNetwork();
  const close = openSheet(existing ? 'עריכת כרטיס' : 'כרטיס חדש', form);
}
