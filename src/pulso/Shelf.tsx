import type { Product } from '../lib/contracts';
import { categoryName, integer } from '../lib/format';
import { NavigationChevron } from '../components/NavigationChevron';
import Glide from './Glide';
import { ProductImage } from '../components/ProductImage';
import { parseProductImageSource } from '../lib/media';
import './Inventory.css';

export function CategoryArt({ category }: { category: string }) {
  return <img src={art(category)} alt="" draggable={false} />;
}

const models = new Set(['tv', 'phone', 'refrigerator', 'washing_machine', 'dryer', 'blender',
  'small_appliance', 'air_conditioner', 'stove', 'freezer', 'dishwasher', 'microwave']);
const art = (category: string) => '/assets/pulso/categories/' + (models.has(category) ? category : 'other') + '.webp';

export function Categories({ rows, onPick }: { rows: { product: Product }[]; onPick: (key: string) => void }) {
  const totals = new Map<string, number>();
  for (const { product } of rows) totals.set(product.category, (totals.get(product.category) ?? 0) + 1);
  const groups = [...totals].sort(([a, x], [b, y]) => y - x || categoryName(a).localeCompare(categoryName(b), 'es'));
  return (
    <Glide kind="categories" label="Categorías">
      {groups.map(([key, total]) => (
        <button key={key} type="button" className="pi-category" data-cue="focus"
          aria-label={categoryName(key)} aria-description={integer(total) + (total === 1 ? ' variante' : ' variantes')}
          onClick={() => onPick(key)}>
          <span className="pi-object"><CategoryArt category={key} /></span>
          <span className="pi-caption"><strong>{categoryName(key)}</strong><b>{integer(total)}</b></span>
        </button>
      ))}
    </Glide>
  );
}

export function Scan({ scan, label = 'Escanear código' }: { scan: () => void; label?: string }) {
  return (
    <button type="button" className="pi-scanner ice14 board14" aria-label={label} onClick={scan} data-cue="panel">
      <span className="pi-barcode" aria-hidden="true"><i /><b /><i /></span>
      <strong>Escanear código <NavigationChevron size={17} /></strong>
    </button>
  );
}

export function Photo({ product }: { product: Product }) {
  const source = product.images.find(image => parseProductImageSource(image));
  return source ? <ProductImage productId={product.id} source={source} alt="" /> :
    <span className="pv-fallback" title={categoryName(product.category)}><CategoryArt category={product.category} /></span>;
}
