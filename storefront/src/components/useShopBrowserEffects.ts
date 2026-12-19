import * as React from 'react';
/** Browser-specific behavior: native dialog lifecycle, pointer capture and scroll affordances. */
export function useShopBrowserEffects({
  root,
  viewer,
  zoomed,
  zoom,
  step,
  close,
}: {
  root: ShadowRoot;
  viewer: boolean;
  zoomed: boolean;
  zoom: () => void;
  step: (delta: number) => void;
  close: () => void;
}) {
  const [dragging, setDragging] = React.useState(false);
  const drag = React.useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(
      null,
    ),
    touch = React.useRef<[number, number] | null>(null);
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s);
  const exit = React.useRef<Animation | null>(null);
  const beforeZoom = React.useRef<DOMRect | undefined>(undefined);
  const motion = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const dismiss = () => {
    if (exit.current) return;
    const dialog = q('#imageViewer');
    if (!dialog || !motion()) return close();
    exit.current = dialog.animate([{ opacity: getComputedStyle(dialog).opacity }, { opacity: 0 }],
      { duration: 150, easing: 'ease-out', fill: 'forwards' });
    exit.current.onfinish = close;
  };
  const rememberBounds = () => {
    beforeZoom.current = motion() ? q('.viewer-photo')?.getBoundingClientRect() : undefined;
  };
  const toggleZoom = () => {
    rememberBounds();
    zoom();
  };
  const navigate = (delta: number) => {
    if (zoomed) rememberBounds();
    step(delta);
  };
  const stop = (canvas?: HTMLElement) => {
    const active = drag.current;
    drag.current = null;
    setDragging(false);
    if (active && canvas?.hasPointerCapture?.(active.id)) canvas.releasePointerCapture(active.id);
  };
  React.useLayoutEffect(() => {
    const dialog = q<HTMLDialogElement>('#imageViewer');
    if (!dialog) return;
    if (viewer && !dialog.open) {
      dialog.showModal();
      q('#viewerClose')?.focus();
    } else if (!viewer && dialog.open) dialog.close();
    return () => {
      exit.current?.cancel();
      exit.current = null;
      beforeZoom.current = undefined;
    };
  }, [viewer]);
  React.useLayoutEffect(() => {
    const canvas = q('#viewerCanvas');
    if (!canvas) return;
    stop(canvas);
    const from = beforeZoom.current;
    beforeZoom.current = undefined;
    const photo = q('.viewer-photo');
    if (from) photo?.getAnimations().forEach(animation => animation.cancel());
    canvas.scrollLeft = zoomed ? (canvas.scrollWidth - canvas.clientWidth) / 2 : 0;
    canvas.scrollTop = zoomed ? (canvas.scrollHeight - canvas.clientHeight) / 2 : 0;
    // Animate from the old fitted photo bounds, preserving native scroll and drag at full size.
    const image = q<HTMLImageElement>('#viewerImage');
    if (!from || !photo || !image?.naturalWidth) return;
    const to = photo.getBoundingClientRect();
    const fit = (box: DOMRect) => Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
    const x = from.left - to.left + (from.width - to.width) / 2;
    const y = from.top - to.top + (from.height - to.height) / 2;
    photo.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + fit(from) / fit(to) + ')' },
      { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,.7,.25,1)' });
  }, [viewer, zoomed]);
  React.useEffect(() => {
    if (!viewer) return;
    const abort = new AbortController();
    window.addEventListener('blur', () => stop(q('#viewerCanvas') ?? undefined), {
      signal: abort.signal,
    });
    return () => abort.abort();
  }, [viewer]);
  const viewerEvents = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      const c = e.currentTarget;
      if (
        !zoomed ||
        e.pointerType !== 'mouse' ||
        e.button !== 0 ||
        !viewer ||
        (c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight)
      )
        return;
      stop(c);
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: c.scrollLeft,
        top: c.scrollTop,
      };
      setDragging(true);
      c.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      e.currentTarget.scrollLeft = d.left - (e.clientX - d.x);
      e.currentTarget.scrollTop = d.top - (e.clientY - d.y);
      e.preventDefault();
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      if (drag.current?.id === e.pointerId) stop(e.currentTarget);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
      if (drag.current?.id === e.pointerId) stop(e.currentTarget);
    },
    onLostPointerCapture: () => {
      drag.current = null;
      setDragging(false);
    },
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      touch.current =
        !zoomed && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      const t = touch.current;
      touch.current = null;
      if (!t || zoomed) return;
      const dx = e.changedTouches[0].clientX - t[0],
        dy = e.changedTouches[0].clientY - t[1];
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    },
    onTouchCancel: () => {
      touch.current = null;
    },
  };
  const dialogEvents = {
    onCancel: (e: React.SyntheticEvent) => {
      e.preventDefault();
      dismiss();
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        navigate(e.key === 'ArrowLeft' ? -1 : 1);
      }
      if (e.key === 'Escape') e.stopPropagation();
    },
  };
  return { viewerEvents, dialogEvents, dragging, toggleZoom, navigate, dismiss };
}
