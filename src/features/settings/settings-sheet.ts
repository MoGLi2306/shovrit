import type { AppContext } from '../../app/context';
import { InvalidBackupError, Vault, WrongPinError } from '../../core/storage/vault';
import { h } from '../../ui/components/dom';
import { confirmDialog, openSheet } from '../../ui/components/sheet';
import { toast } from '../../ui/components/toast';
import { toISODate } from '../../utils/dates';
import { downloadText } from '../../utils/download';
import { exportToCalendar } from '../reminders/calendar-export';
import { cardStatus } from '../cards/filters';

/** Picks a backup file and restores it with the code typed in `pinInput`. Shared with the setup screen. */
export function restoreButton(pinInput: HTMLInputElement, onRestored: (u: Awaited<ReturnType<typeof Vault.importBackup>>) => void): HTMLElement {
  const fileInput = h('input', {
    type: 'file',
    accept: '.json,application/json',
    hidden: true,
    onchange: async () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (!file) return;
      try {
        onRestored(await Vault.importBackup(await file.text(), pinInput.value));
        toast('הגיבוי שוחזר ✓');
      } catch (err) {
        toast(
          err instanceof WrongPinError
            ? 'הקוד האישי לא מתאים לגיבוי הזה'
            : err instanceof InvalidBackupError
              ? 'זה לא קובץ גיבוי של שוברית'
              : 'השחזור נכשל',
        );
      }
    },
  });
  return h(
    'span',
    null,
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: () => (pinInput.value.length < 6 ? toast('הקלידו קודם את הקוד האישי של הגיבוי') : fileInput.click()),
      },
      '📥 שחזור מגיבוי',
    ),
    fileInput,
  );
}

export function openSettings(ctx: AppContext): void {
  const restorePin = h('input', {
    type: 'password',
    inputmode: 'numeric',
    autocomplete: 'off',
    placeholder: 'הקוד האישי של הגיבוי',
    'aria-label': 'הקוד האישי של הגיבוי',
  });

  const body = h(
    'div',
    { class: 'stack' },
    h('h3', null, '📅 תזכורות'),
    h('p', { class: 'muted' }, 'יוצר קובץ יומן עם התראות 30 ימים, 7 ימים ויום אחד לפני שהתוקף פג. הקוד וה-PIN לא נכנסים ליומן.'),
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: () => {
          const n = exportToCalendar(ctx.cards.filter((c) => cardStatus(c) === 'active'));
          toast(n ? `נוצרו תזכורות ל-${n} כרטיסים` : 'אין כרטיסים פעילים עם תאריך תוקף');
        },
      },
      'הוספת כל הכרטיסים ליומן',
    ),
    h('h3', null, '💾 גיבוי'),
    h('p', { class: 'muted' }, 'הגיבוי מוצפן ונפתח רק עם הקוד האישי. שמרו אותו ב-iCloud Drive (בחלון השמירה: "שמור בקבצים"), כדי שלא תאבדו כרטיסים אם הטלפון ילך לאיבוד.'),
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: async () => {
          downloadText(await ctx.vault().exportBackup(), `shovrit-backup-${toISODate(new Date())}.json`, 'application/json');
          toast('קובץ הגיבוי נוצר');
        },
      },
      '📤 ייצוא גיבוי מוצפן',
    ),
    h(
      'div',
      { class: 'row' },
      restorePin,
      restoreButton(restorePin, ({ vault, cards }) => {
        close();
        ctx.adopt(vault, cards);
      }),
    ),
    h('small', { class: 'muted' }, 'שחזור מחליף את כל הכרטיסים שבטלפון בכרטיסים שבגיבוי.'),
    h('h3', null, '⚠️ אזור מסוכן'),
    h(
      'button',
      {
        class: 'btn danger',
        type: 'button',
        onclick: async () => {
          if (await confirmDialog('מחיקת הכל', 'למחוק את כל הכרטיסים ואת הקוד האישי מהטלפון? בלי גיבוי אי אפשר לשחזר.', 'כן, למחוק הכל')) {
            await Vault.wipe();
            location.reload();
          }
        },
      },
      'מחיקת כל הנתונים',
    ),
  );
  const close = openSheet('הגדרות', body);
}
