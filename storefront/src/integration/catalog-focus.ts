// A new commercial snapshot remounts the shadow tree. Preserve the exact
// focused result, never an ordinal that could now belong to another product.
export function rememberCatalogFocus() {
  const active = document.getElementById('shop')?.shadowRoot?.activeElement;
  if (!(active instanceof HTMLElement)) return;
  const card = active.closest<HTMLElement>('[data-card-product]');
  const id = card?.dataset.cardProduct;
  const search = active instanceof HTMLInputElement && active.hasAttribute('data-search');
  if (!id && !search) return;
  const control = active.matches('.card-add') ? ' .card-add' :
    active.matches('[data-favorite]') ? ' [data-favorite]' : '';
  const selector = id ? '[data-card-product="' + CSS.escape(id) + '"]' + control : '[data-search]';
  const top = window.scrollY;
  const start = search ? active.selectionStart : null;
  const end = search ? active.selectionEnd : null;
  const previousPath = location.href;
  return () => {
    const host = document.getElementById('shop');
    const root = host?.shadowRoot;
    if (!host || !root) return;
    let frames = 0;
    function restore() {
      if (!host?.isConnected || host.hidden || !root || location.href !== previousPath ||
          (document.activeElement !== document.body && document.activeElement !== host)) return;
      if (search) {
        const toggle = root.querySelector<HTMLButtonElement>('[data-mobile-search-toggle][aria-expanded="false"]');
        if (toggle?.getClientRects().length) toggle.click();
      }
      const target = Array.from(root.querySelectorAll<HTMLElement>(selector))
        .find(el => el.getClientRects().length > 0);
      if (!target) {
        if (++frames < 6) requestAnimationFrame(restore);
        return;
      }
      window.scrollTo({ top, behavior: 'instant' });
      target.focus({ preventScroll: true });
      if (search && target instanceof HTMLInputElement && start !== null && end !== null)
        target.setSelectionRange(start, end);
    }
    requestAnimationFrame(restore);
  };
}
