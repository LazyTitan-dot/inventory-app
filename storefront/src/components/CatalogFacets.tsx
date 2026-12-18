import type { Product } from '../data/contracts';
import { availableFacetValues, facetKeysFor, facetLabel, facetTitles } from '../integration/catalog-facets';
import { selectProducts, type Filters } from '../integration/shop-actions';
import { ActionButton } from './NativeEvents';

export function CatalogFacets({ products, filters }: { products: readonly Product[]; filters: Filters }) {
  const groups = facetKeysFor(filters.cat).flatMap(key => {
    const value = filters.facets?.[key];
    const matches = selectProducts(products, { ...filters, facets: { ...filters.facets, [key]: undefined } });
    const options = availableFacetValues(matches, key);
    return options.length ? [{ key, value, options }] : [];
  });
  if (!groups.length) return null;
  return (
    <div className="sml-facets" aria-label="Filtros específicos de la categoría">
      <style>{`
        .sml-facets{display:flex;flex-wrap:wrap;align-items:start;gap:10px 22px;margin:2px 0 14px}
        .sml-facet-group{display:flex;flex-direction:column;gap:6px;min-width:0}
        .sml-facet-title{font-weight:700;font-size:12px;color:#315474}
        .sml-facet-values{display:flex;flex-wrap:wrap;gap:6px}
        .sml-facet-values button{display:inline-flex;align-items:center;justify-content:center;min-height:36px;border-radius:999px;border:1px solid #bed6e9;background:#f5fbff;color:#154d78;padding:0 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
        .sml-facet-values button:hover,.sml-facet-values button[aria-pressed="true"]{background:#075992;color:white;border-color:#075992}
        .sml-facet-values button:focus-visible{outline:2px solid #1483b9;outline-offset:2px}
        .phone .sml-facets{padding-inline:10px;margin-bottom:12px;gap:8px 16px}
        .phone .sml-facet-values button{min-height:44px}
        #mobileFilterSheet .sml-facets{padding:0;margin:14px 0 0}
      `}</style>
      {groups.map(({ key, value, options }) => (
        <div role="group" aria-label={facetTitles[key]} className="sml-facet-group" key={key}>
          <span className="sml-facet-title">{facetTitles[key]}</span>
          <div className="sml-facet-values">
            {options.map((option) => (
              <ActionButton key={option} type="button" aria-pressed={value === option}
                action={{ type: 'catalog-facet', key, value: value === option ? undefined : option }}>
                {facetLabel(key, option)}
              </ActionButton>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
