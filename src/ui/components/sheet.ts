import { h } from './dom';

/** Opens a bottom sheet. Returns a function that closes it. */
export function openSheet(title: string, body: Node): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const overlay = h(
    'div',
    { class: 'overlay', onclick: (e: Event) => e.target === overlay && close() },
    h(
      'section',
      { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h(
        'header',
        { class: 'sheet-head' },
        h('h2', null, title),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'סגירה', onclick: () => close() }, '✕'),
      ),
      body,
    ),
  );
  document.body.append(overlay);
  document.addEventListener('keydown', onKey);
  return close;
}

export function closeAllSheets(): void {
  document.querySelectorAll('.overlay').forEach((o) => o.remove());
}

export function confirmDialog(title: string, message: string, okLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (ok: boolean) => {
      close();
      resolve(ok);
    };
    const close = openSheet(
      title,
      h(
        'div',
        { class: 'stack' },
        h('p', null, message),
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn danger', type: 'button', onclick: () => finish(true) }, okLabel),
          h('button', { class: 'btn', type: 'button', onclick: () => finish(false) }, 'ביטול'),
        ),
      ),
    );
  });
}
