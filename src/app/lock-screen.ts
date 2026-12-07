import { Vault, WrongPinError, type Unlocked } from '../core/storage/vault';
import { restoreButton } from '../features/settings/settings-sheet';
import { h } from '../ui/components/dom';

const MIN_PIN = 6;

const pinInput = (placeholder: string, autocomplete: string) =>
  h('input', {
    class: 'pin',
    type: 'password',
    inputmode: 'numeric',
    autocomplete,
    placeholder,
    'aria-label': placeholder,
  });

function shell(subtitle: string, ...content: HTMLElement[]): HTMLElement {
  return h(
    'main',
    { class: 'lock-screen' },
    h('div', { class: 'lock-logo', 'aria-hidden': 'true' }, '🎁'),
    h('h1', null, 'שוברית'),
    h('p', { class: 'muted' }, subtitle),
    ...content,
  );
}

/** First run: choose the personal code that encrypts everything. */
export function renderSetup(onReady: (u: Unlocked) => void): HTMLElement {
  const pin = pinInput(`קוד אישי (לפחות ${MIN_PIN} ספרות)`, 'new-password');
  const again = pinInput('הקוד שוב, לאימות', 'new-password');
  const error = h('p', { class: 'error', role: 'alert' });
  const submit = h('button', { class: 'btn primary', type: 'submit' }, 'יצירת הכספת');
  const form = h(
    'form',
    {
      class: 'stack',
      onsubmit: async (e: Event) => {
        e.preventDefault();
        if (pin.value.length < MIN_PIN) return void (error.textContent = `הקוד צריך לפחות ${MIN_PIN} תווים`);
        if (pin.value !== again.value) return void (error.textContent = 'הקודים לא זהים');
        submit.disabled = true;
        submit.textContent = 'מצפין…';
        onReady(await Vault.create(pin.value));
      },
    },
    pin,
    again,
    error,
    submit,
  );
  return shell(
    'כל כרטיסי המתנה והשוברים שלך, מוצפנים בטלפון בלבד.',
    form,
    h(
      'div',
      { class: 'note' },
      h('strong', null, '⚠️ חשוב: '),
      'אם תשכחו את הקוד, אין דרך לשחזר אותו. זה המחיר של הצפנה אמיתית. שמרו גיבוי מההגדרות.',
    ),
    h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'יש לכם גיבוי מטלפון קודם? הקלידו את הקוד שלו למעלה:'), restoreButton(pin, onReady)),
  );
}

/** Every later run: unlock with the personal code. */
export function renderLock(onReady: (u: Unlocked) => void): HTMLElement {
  const pin = pinInput('קוד אישי', 'current-password');
  const error = h('p', { class: 'error', role: 'alert' });
  const submit = h('button', { class: 'btn primary', type: 'submit' }, 'פתיחה');
  const form = h(
    'form',
    {
      class: 'stack',
      onsubmit: async (e: Event) => {
        e.preventDefault();
        submit.disabled = true;
        submit.textContent = 'פותח…';
        try {
          onReady(await Vault.unlock(pin.value));
        } catch (err) {
          error.textContent = err instanceof WrongPinError ? 'קוד שגוי' : 'הפתיחה נכשלה';
          pin.value = '';
          pin.focus();
          submit.disabled = false;
          submit.textContent = 'פתיחה';
        }
      },
    },
    pin,
    error,
    submit,
  );
  queueMicrotask(() => pin.focus());
  return shell('הכספת נעולה', form);
}
