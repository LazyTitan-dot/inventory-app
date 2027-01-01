import { Children, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { NavigationChevron } from '../components/NavigationChevron';
import './Glide.css';

type Props = { children: ReactNode; label: string; kind: 'categories' | 'products'; twoRowHeight?: number };
type Drag = { id: number; x: number; left: number; time: number; moved: boolean };
const editing = 'input, select, textarea, [contenteditable], [popover], dialog';

function move(track: HTMLElement, page: number, animate = true) {
  const smooth = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollTo({ left: page * track.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
}

export default function Glide({ children, label, kind, twoRowHeight = 260 }: Props) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const anchor = useRef(0);
  const drag = useRef<Drag | null>(null);
  const [layout, setLayout] = useState({ columns: 4, rows: 2 });
  const [page, setPage] = useState(0);
  const tiles = Children.toArray(children);
  const size = layout.columns * layout.rows;
  const pages = Math.ceil(tiles.length / size);
  const current = Math.min(page, Math.max(0, pages - 1));

  // Keep the first visible item on screen when rotating or resizing the workspace.
  useLayoutEffect(() => {
    const root = track.current!.parentElement!;
    const measure = () => {
      const landscape = window.matchMedia('(max-height:540px) and (min-width:540px)').matches;
      const columns = landscape ? (root.clientWidth >= 680 ? 3 : 2)
        : root.clientWidth >= 780 ? 4 : root.clientWidth >= 540 ? 3 : 2;
      const rows = root.clientHeight < (landscape ? 202 : twoRowHeight) ? 1 : 2;
      setLayout(last => last.columns === columns && last.rows === rows ? last : { columns, rows });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    measure();
    return () => observer.disconnect();
  }, [twoRowHeight]);

  useLayoutEffect(() => {
    const node = track.current!;
    move(node, Math.min(pages - 1, Math.floor(anchor.current / size)), false);
  }, [size, pages]);

  // Touch uses native momentum. Group trackpad inertia into one page turn per gesture.
  useEffect(() => {
    if (pages < 2) return;
    const node = track.current!;
    let last = -Infinity, distance = 0, changed = false;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).closest(editing)) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      if (event.timeStamp - last > 150 || distance * delta < 0) {
        distance = 0;
        changed = false;
      }
      last = event.timeStamp;
      distance += delta * (event.deltaMode ? 20 : 1);
      if (changed || Math.abs(distance) < 15) return;
      changed = true;
      move(node, Math.round(node.scrollLeft / node.clientWidth) + Math.sign(distance));
    }
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [pages]);

  function start(event: PointerEvent<HTMLDivElement>) {
    drag.current = null;
    if (pages < 2 || event.pointerType !== 'mouse' || event.button !== 0 ||
      (event.target as Element).closest(editing)) return;
    drag.current = { id: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft,
      time: event.timeStamp, moved: false };
  }

  function pull(event: PointerEvent<HTMLDivElement>) {
    const node = event.currentTarget, gesture = drag.current;
    if (!gesture || !event.buttons || event.pointerId !== gesture.id) return;
    const dx = gesture.x - event.clientX;
    if (!gesture.moved) {
      if (Math.abs(dx) < 6) return;
      // Capture only after a real drag so taps still activate the original tile.
      node.setPointerCapture(event.pointerId);
      gesture.moved = true;
      node.dataset.dragging = '';
    }
    node.scrollLeft = gesture.left + dx;
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const node = event.currentTarget, gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    drag.current = null;
    if (!gesture.moved) return;
    delete node.dataset.dragging;
    const dx = gesture.x - event.clientX;
    const flick = Math.abs(dx) > 24 && Math.abs(dx) > .32 * (event.timeStamp - gesture.time);
    const advance = event.type === 'pointerup' && (Math.abs(dx) > node.clientWidth * .17 || flick);
    move(node, Math.round(gesture.left / node.clientWidth) + (advance ? Math.sign(dx) : 0));
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented ||
      (event.target as Element).closest(editing)) return;
    const next = event.key === 'ArrowRight' ? current + 1 : event.key === 'ArrowLeft' ? current - 1
      : event.key === 'Home' ? 0 : event.key === 'End' ? pages - 1 : null;
    if (next === null || pages < 2) return;
    event.preventDefault();
    if (next < 0 || next >= pages || next === current) return;
    const node = track.current!;
    if (event.target !== node && node.contains(event.target as Node)) {
      node.children[next]?.querySelector<HTMLElement>('button:not(:disabled), a[href]')?.focus({ preventScroll: true });
    }
    move(node, next);
  }

  return (
    <div className="pi-glide" data-kind={kind} onKeyDown={keyboard}>
      <div className="pi-track" ref={track} id={id} role="group" aria-label={label}
        aria-roledescription="carrusel" tabIndex={pages > 1 ? 0 : -1}
        onScroll={({ currentTarget: node }) => {
          if (!node.clientWidth) return;
          const index = Math.max(0, Math.min(pages - 1, Math.round(node.scrollLeft / node.clientWidth)));
          anchor.current = index * size;
          setPage(index);
        }}
        onDragStart={event => event.preventDefault()}
        onPointerDown={start} onPointerMove={pull} onPointerUp={release}
        onPointerCancel={release} onLostPointerCapture={release}>
        {Array.from({ length: pages }, (_, i) => (
          <div className="pi-slide" key={i} role="group" aria-label={`Página ${i + 1} de ${pages}`}
            style={{ gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))` }}>
            {tiles.slice(i * size, (i + 1) * size)}
          </div>
        ))}
      </div>
      {pages > 1 && (
        <div className="pi-pagination">
          <button type="button" aria-label="Página anterior" aria-controls={id} data-cue="step"
            disabled={!current} onClick={() => move(track.current!, current - 1)}>
            <NavigationChevron direction="back" size={17} />
          </button>
          <span aria-live="polite" aria-atomic="true">
            <span className="sr-only">Página {current + 1} de {pages}</span>
            {pages <= 7 ? Array.from({ length: pages }, (_, i) => (
              <i aria-hidden="true" key={i} className={current === i ? 'pi-here' : undefined} />
            )) : <b aria-hidden="true">{current + 1} / {pages}</b>}
          </span>
          <button type="button" aria-label="Página siguiente" aria-controls={id} data-cue="step"
            disabled={current === pages - 1} onClick={() => move(track.current!, current + 1)}>
            <NavigationChevron size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
