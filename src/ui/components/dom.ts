export type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> | null;

const PROPERTY_KEYS = new Set(['value', 'checked', 'disabled', 'hidden']);

/** Tiny element builder: h('button', { class: 'btn', onclick }, 'שמירה'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = null,
  ...children: Array<Child | Child[]>
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2), value as EventListener);
    } else if (key === 'class') {
      el.className = String(value);
    } else if (PROPERTY_KEYS.has(key)) {
      Reflect.set(el, key, value);
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}
