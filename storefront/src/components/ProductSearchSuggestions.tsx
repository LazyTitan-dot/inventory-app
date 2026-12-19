import { catalogImage } from "../integration/catalog-image";
import * as React from 'react';
import type { Product } from '../data/contracts';
import { productSearchMatches } from '../data/product-search';
import { commercialMoney } from '../data/commercial/contract';
import { productPath } from '../integration/product-links';

type SearchMode = 'desktop' | 'iphone';
type Entry = { product: Product; href: string };

export function useProductSearchSuggestions(
  products: readonly Product[], query: string,
  openProduct: (id: string) => void, submit: () => void, closeMobile: () => void,
  candidates: readonly Product[] = products,
) {
  const id = React.useId();
  const [focused, setFocused] = React.useState<SearchMode | null>(null);
  const [highlight, setHighlight] = React.useState(-1);
  const results = React.useRef<HTMLUListElement>(null);
  React.useLayoutEffect(() => {
    const list = results.current;
    if (!list || highlight < 0) return;
    const option = list.querySelector('[aria-selected="true"]');
    if (!option) return;
    // Scroll only the suggestions, never the page or its enclosing storefront.
    const top = list.getBoundingClientRect().top + list.clientTop;
    const bottom = top + list.clientHeight;
    const rect = option.getBoundingClientRect();
    if (rect.top < top) list.scrollTop += rect.top - top;
    else if (rect.bottom > bottom) list.scrollTop += rect.bottom - bottom;
  }, [focused, highlight]);
  const matches = React.useMemo(() => productSearchMatches(candidates, query).flatMap((product): Entry[] => {
    const href = productPath(product, products);
    return href ? [{ product, href }] : [];
  }), [candidates, products, query]);
  React.useEffect(() => setHighlight(-1), [query]);
  const choose = (item: Entry) => {
    setFocused(null);
    setHighlight(-1);
    openProduct(item.product.id);
  };
  const listId = (mode: SearchMode) => id + '-' + mode + '-search-results';
  const isOpen = (mode: SearchMode) => focused === mode && matches.length > 0;
  const input = (mode: SearchMode) => {
    const open = isOpen(mode);
    return {
      role: 'combobox',
      'aria-label': 'Buscar productos, marcas o categorías',
      'aria-autocomplete': 'list',
      'aria-expanded': open,
      'aria-controls': open ? listId(mode) : undefined,
      'aria-activedescendant': open && matches[highlight] ? listId(mode) + '-' + highlight : undefined,
      onFocus: () => { setFocused(mode); setHighlight(-1); },
      onClick: () => { setFocused(mode); setHighlight(-1); },
      onBlur: () => setFocused(null),
      onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
          event.preventDefault();
          setFocused(mode);
          const direction = event.key === 'ArrowDown' ? 1 : -1;
          setHighlight((value) => value < 0
            ? direction > 0 ? 0 : matches.length - 1
            : (value + direction + matches.length) % matches.length);
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          if (open && matches[highlight]) choose(matches[highlight]);
          else { setFocused(null); submit(); }
        }
        if (event.key === 'Escape' && (open || mode === 'iphone')) {
          event.preventDefault();
          if (open) { setFocused(null); setHighlight(-1); }
          else closeMobile();
        }
      },
    };
  };
  const list = (mode: SearchMode) => isOpen(mode) ? (
    <ul ref={results} key="search-suggestions" className="product-search-results" id={listId(mode)} role="listbox" aria-label="Productos sugeridos">
      {matches.map((item, i) => {
        const { product, href } = item;
        const title = product.name.replace(/\s*·\s*Nuevo$/i, '');
        const variant = product.variantName?.split('·').map((value) => value.trim()).filter((value) =>
          value && !/^nuevo$/i.test(value) && !title.toLowerCase().includes(value.toLowerCase())).join(' · ');
        const price = commercialMoney(product.priceMinor ?? Math.round(product.price * 100));
        return <li key={product.id} role="presentation">
          <a id={listId(mode) + '-' + i} role="option" aria-selected={i === highlight} href={href} tabIndex={-1}
            onMouseDown={(event) => { if (event.button === 0 && !event.ctrlKey && !event.metaKey) event.preventDefault(); }}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
              event.preventDefault();
              choose(item);
            }}>
            <img src={catalogImage(product.img, 192)} alt="" />
            <span><b>{product.brand && !title.toLowerCase().startsWith(product.brand.toLowerCase()) ? product.brand + ' ' : ''}{title}</b>{variant && <small>{variant}</small>}</span>
            <strong>{price}</strong>
          </a>
        </li>;
      })}
    </ul>
  ) : null;
  return { input, list, reopen: (mode: SearchMode) => { setFocused(mode); setHighlight(-1); } };
}

export const productSearchStyles = `
.search:has(> .product-search-results){position:relative;z-index:32;overflow:visible}
.product-search-results{position:absolute;z-index:33;inset:calc(100% + 5px) 0 auto;min-width:min(270px,100%);max-height:min(45dvh,340px);overflow:auto;list-style:none;margin:0;padding:4px;background:#fff;color:#082a48;border:1px solid #c7ddeb;border-radius:12px;box-shadow:0 9px 22px #06173430}
.product-search-results li{margin:0;padding:0}
.product-search-results a{color:#082a48;text-decoration:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px;border-radius:7px;min-height:44px;font-size:13px;line-height:1.25}
.product-search-results a:hover,.product-search-results a[aria-selected="true"]{background:#e9f6ff}
.product-search-results a>span{min-width:0}
.product-search-results a b,.product-search-results a small{display:block;overflow-wrap:anywhere}
.product-search-results a small{color:#4a657e;margin-top:3px}
.product-search-results a strong{color:#0b507d;white-space:nowrap;font-size:12px}
.phone .product-search-results a{font-size:12px}
`;
