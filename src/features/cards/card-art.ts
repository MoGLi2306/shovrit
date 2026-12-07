import type { GiftCard } from '../../core/models/gift-card';
import { h } from '../../ui/components/dom';
import { CATEGORIES } from './categories';

function hue(text: string): number {
  let n = 0;
  for (const ch of text) n = (n * 31 + ch.codePointAt(0)!) % 360;
  return n;
}

/** The card's own image, or a generated one: a gradient from its name, with the category emoji. */
export function cardArt(card: Pick<GiftCard, 'name' | 'category' | 'image'>, size: 'small' | 'large'): HTMLElement {
  if (card.image) return h('img', { class: `art art-${size}`, src: card.image, alt: '' });
  const base = hue(card.name || '?');
  return h(
    'div',
    {
      class: `art art-${size}`,
      style: `background: linear-gradient(135deg, hsl(${base} 70% 52%), hsl(${(base + 40) % 360} 75% 40%))`,
      'aria-hidden': 'true',
    },
    h('span', { class: 'art-emoji' }, CATEGORIES[card.category].emoji),
    size === 'large' ? h('span', { class: 'art-name' }, card.name) : null,
  );
}
