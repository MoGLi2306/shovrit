import type { GiftCard } from '../core/models/gift-card';
import { Vault, type Unlocked } from '../core/storage/vault';
import { renderMain } from '../features/cards/list-view';
import { closeAllSheets } from '../ui/components/sheet';
import type { AppContext } from './context';
import { renderLock, renderSetup } from './lock-screen';

/** Locks again after the app has been in the background this long. */
const AUTO_LOCK_MS = 5 * 60_000;

export async function start(root: HTMLElement): Promise<void> {
  let ctx: AppContext | null = null;
  const mount = (el: Node) => root.replaceChildren(el);

  const enter = ({ vault, cards }: Unlocked) => {
    ctx = createContext(vault, cards);
    ctx.rerender();
  };

  const lock = () => {
    ctx = null; // drops the key and the plain cards from memory
    closeAllSheets();
    mount(renderLock(enter));
  };

  function createContext(initialVault: Vault, initialCards: GiftCard[]): AppContext {
    let vault = initialVault;
    let cards = initialCards;
    const self: AppContext = {
      get cards() {
        return cards;
      },
      ui: { tab: 'active', sort: 'expiry', query: '' },
      vault: () => vault,
      async upsert(card) {
        const next = cards.some((c) => c.id === card.id) ? cards.map((c) => (c.id === card.id ? card : c)) : [...cards, card];
        await vault.save(next);
        cards = next;
        self.rerender();
      },
      async remove(id) {
        const next = cards.filter((c) => c.id !== id);
        await vault.save(next);
        cards = next;
        self.rerender();
      },
      adopt(nextVault, nextCards) {
        vault = nextVault;
        cards = nextCards;
        self.rerender();
      },
      rerender: () => mount(renderMain(self)),
      lock,
    };
    return self;
  }

  mount((await Vault.exists()) ? renderLock(enter) : renderSetup(enter));

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (ctx && Date.now() - hiddenAt > AUTO_LOCK_MS) lock();
  });
}
