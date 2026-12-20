import * as React from 'react';
import { Expand, Heart } from 'lucide-react';
import { ActionButton } from './NativeEvents';
import { catalogImage, detailImage } from '../integration/catalog-image';
import { ScreenTV, crystalFront } from './ScreenTV';

function Photo({ src, alt, scale, thumbnail }: { src: string; alt: string; scale?: number; thumbnail?: boolean }) {
  const [retry, setRetry] = React.useState(false);
  const candidates = thumbnail ? { src: catalogImage(src, 192) } :
    retry ? { src: catalogImage(src, 384) } : detailImage(src, scale);
  // A failed rendition gets one smaller, publication-checked alternative.
  // Replacing the node avoids intermediate WebKit requests while the
  // responsive attributes are removed on a failed image.
  const art = <img key={retry ? 'retry' : 'primary'} {...candidates} alt={alt} draggable={false} style={scale ? { scale } : undefined}
    onError={!thumbnail && !retry && candidates.src !== src ? () => setRetry(true) : undefined} />;
  return src === crystalFront
    ? <span className="pd-tv"><ScreenTV>{art}</ScreenTV></span>
    : art;
}

export function ProductGallery({
  title, images, view, scale, favorite, desktop, onGallery, children,
}: {
  title: string;
  images: string[];
  view: number;
  scale?: number;
  favorite: boolean;
  desktop: boolean;
  onGallery?: (index: number, source: HTMLElement) => void;
  children: React.ReactNode;
}) {
  const start = React.useRef<React.Touch | null>(null);
  const multiple = images.length > 1;
  const next = (delta: number) => (view + delta + images.length) % images.length;
  const photo = images[view] || images[0];
  const controls = multiple && (
    <div className={desktop ? 'pd-thumbs' : 'pd-dots'} role="group" aria-label="Fotografías del producto">
      {images.map((src, i) => (
        <button type="button" key={src} data-gallery={i} aria-pressed={i === view}
          aria-label={'Ver imagen ' + (i + 1)}
          onClick={e => { e.stopPropagation(); onGallery?.(i, e.currentTarget); }}>
          {desktop ? <Photo thumbnail src={src} alt="" scale={i === 0 ? scale : undefined} /> : <i />}
        </button>
      ))}
    </div>
  );
  return (
    <section className="pd-gallery" aria-label="Fotos del producto"
      onKeyDown={e => {
        if (!multiple || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        const target = e.target as HTMLElement;
        if (!target.matches('[data-pdp-zoom], [data-gallery]')) return;
        e.preventDefault();
        const index = next(e.key === 'ArrowLeft' ? -1 : 1);
        onGallery?.(index, target);
        if (target.matches('[data-gallery]')) {
          e.currentTarget.querySelector<HTMLButtonElement>('[data-gallery="' + index + '"]')?.focus();
        }
      }}>
      {desktop && controls}
      <div className="pd-frame">
        <ActionButton type="button" action={{ type: 'detail-zoom' }}
          className="pd-open pdp-photo" data-pdp-zoom=""
          aria-label={'Ampliar foto ' + (view + 1) + ' de ' + images.length + ' de ' + title}
          onTouchStart={e => { start.current = e.touches.length === 1 ? e.touches[0] : null; }}
          onTouchCancel={() => { start.current = null; }}
          onTouchEnd={e => {
            const from = start.current, to = e.changedTouches[0];
            start.current = null;
            if (!from || !to || !multiple) return;
            const dx = to.clientX - from.clientX, dy = to.clientY - from.clientY;
            if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.5) {
              onGallery?.(next(dx > 0 ? -1 : 1), e.currentTarget);
            }
          }}>
          <span className="pd-art" data-front={photo === crystalFront}>
            <Photo key={photo} src={photo} alt={title + ' — fotografía'} scale={view === 0 ? scale : undefined} />
          </span>
          <span className="pd-icon pd-expand"><Expand size={18} /></span>
        </ActionButton>
        <ActionButton type="button" action={{ type: 'detail-save' }} className="pd-icon pd-heart" data-pdp-save=""
          aria-pressed={favorite} aria-label={favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}>
          <Heart size={19} fill={favorite ? 'currentColor' : 'none'} />
        </ActionButton>
        {!desktop && controls}
        {children}
      </div>
    </section>
  );
}
