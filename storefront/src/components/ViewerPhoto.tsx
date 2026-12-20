import * as React from 'react';

type Photo = { src: string; index: number };
type Frame = Photo & { failed?: boolean; preview?: boolean };

/** Keep the previous photo in place until the requested original has decoded. */
export function ViewerPhoto({ src, index, title, preview }: Photo & { title: string; preview?: string }) {
  // On a slow connection, show the rendition already visible in the gallery
  // until the original decodes. Never reuse a previous variant's photograph.
  const [frames, setFrames] = React.useState<Frame[]>(() => {
    if (!preview) return [];
    const url = new URL(preview);
    return url.origin === location.origin && url.pathname === src && url.search ? [{ src: preview, index, preview: true }] : [];
  });
  const current = frames.at(-1);
  const loading = current?.src !== src;
  const pending = React.useRef<HTMLImageElement>(null);

  React.useLayoutEffect(() => {
    const image = pending.current;
    if (!loading || !image) return;
    let stale = false;
    const reveal = () => {
      if (stale) return;
      const next = { src, index, failed: !image.naturalWidth };
      const animate = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
      setFrames(previous => {
        const last = previous.at(-1);
        return animate && last && !last.failed && !next.failed ? [last, next] : [next];
      });
    };
    // Some browsers can display a loaded image even when decode() rejects.
    image.decode().then(reveal, reveal);
    return () => { stale = true; };
  }, [src, index, loading]);

  // Reuse the exact DOM node that decoded. A quick reversal may target the outgoing frame.
  const request: Frame = { src, index };
  const layers = loading ? [...frames.filter(frame => frame.src !== src), request] : frames;
  const direction = current ? Math.sign(current.index - frames[0].index) : 0;
  return <div className="viewer-photo" aria-busy={loading}>
    {layers.map(frame => frame.failed
      ? <span key={frame.src} role="status">No se pudo cargar la imagen.</span>
      : <img key={frame.src} src={frame.src} draggable={false}
          ref={frame === request ? pending : null}
          id={frame === current && !frame.preview ? 'viewerImage' : undefined}
          alt={frame === current ? title + ' — imagen ' + (frame.index + 1) : ''}
          className={frame.preview ? 'viewer-preview' : frame === request ? 'viewer-pending' : frame === current ? 'viewer-current' : ''}
          style={frame === current ? { '--slide': direction + '%' } as React.CSSProperties : undefined}
          onAnimationEnd={() => {
            if (frame === current && frames.length > 1) setFrames(state => state === frames ? [frame] : state);
          }} />)}
  </div>;
}
