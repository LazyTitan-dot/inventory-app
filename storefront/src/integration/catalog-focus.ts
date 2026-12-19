import type { FocusEvent } from 'react';

// Native Tab navigation can leave a partly visible tile clipped by its rail.
export function revealRailFocus({ target }: FocusEvent<HTMLElement>) {
  if (target.matches(':focus-visible')) {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
}

// A new commercial snapshot remounts the shadow tree. Preserve the exact
// focused result, never an ordinal that could now belong to another product.
export function rememberCatalogFocus() {
  const active = document.getElementById('shop')?.shadowRoot?.activeElement;
  if (!(active instanceof HTMLElement)) return;
  const card = active.closest<HTMLElement>('[data-card-product]');
  const id = card?.dataset.cardProduct;
  const search = active instanceof HTMLInputElement ? active.dataset.search : undefined;
  if (!id && !search) return;
  const control = active.matches('.card-add') ? ' .card-add' :
    active.matches('[data-favorite]') ? ' [data-favorite]' : '';
  const selector = id ? '[data-card-product="' + CSS.escape(id) + '"]' + control : '[data-search="' + CSS.escape(search ?? '') + '"]';
  const top = window.scrollY;
  const selection = active instanceof HTMLInputElement && search
    ? { value: active.value, start: active.selectionStart, end: active.selectionEnd }
    : null;
  const previousPath = location.href;
  const restore = () => {
    const host = document.getElementById('shop');
    const root = host?.shadowRoot;
    if (!host || !root) return;
    let frames = 0;
    const retry = () => {
      if (++frames < 12) requestAnimationFrame(restore);
    };
    function restore() {
      if (!host?.isConnected || host.hidden || !root || location.href !== previousPath ||
          (document.activeElement !== document.body && document.activeElement !== host)) return;
      // The new shell mounts before it applies the URL query. Setting the
      // caret on an empty controlled field would lose it on the next render.
      if (root.activeElement) return;
      if (!host.closest('#frames[data-ready="true"]')) return retry();
      if (selection && root.querySelector<HTMLInputElement>(selector)?.value !== selection.value)
        return retry();
      if (search === 'iphone') {
        const toggle = root.querySelector<HTMLButtonElement>('[data-mobile-search-toggle][aria-expanded="false"]');
        if (toggle?.getClientRects().length) toggle.click();
      }
      const target = Array.from(root.querySelectorAll<HTMLElement>(selector))
        .find(el => el.getClientRects().length > 0);
      if (!target) return retry();
      window.scrollTo({ top, behavior: 'instant' });
      target.focus({ preventScroll: true });
      if (selection && target instanceof HTMLInputElement && selection.start !== null && selection.end !== null)
        target.setSelectionRange(selection.start, selection.end);
    }
    requestAnimationFrame(restore);
  };
  return { restore, searchDraft: selection?.value };
}
