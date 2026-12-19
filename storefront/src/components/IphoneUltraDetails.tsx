import { productPaymentTerms } from './orderFulfillment';
import * as React from 'react';
import { SamsungUltraIcon } from './SamsungUltraDetails';

const root = '/story-media/iphone-18-pro-max-burgundy/';
const apple = 'https://www.apple.com/105/media/us/iphone-18-pro/2026/591df885-5ee2-4173-86e6-401021249f7c/anim/';
const clips = [
  { title: 'Unboxing Burgundy', src: root+'burgundy-unboxing.mp4', poster: root+'burgundy-unboxing.webp' },
  { title: 'Apertura variable', src: apple+'highlights-camera/large.mp4', poster: root+'burgundy-camara.webp' },
  { title: 'Zoom 8×', src: apple+'8x-zoom/large.mp4', poster: root+'burgundy-camara.webp' },
  { title: 'Chip A20 Pro', src: apple+'highlights-chip/large.mp4', poster: root+'apple-burgundy-front-back.webp' },
];
const sections = [
  ['Configuración', [['Color y capacidad', 'Burgundy · 256 GB'], ['Condición', 'Nuevo y sellado'], ['Operador', 'Sin restricción de SIM']]],
  ['Pantalla, cámara y chip', [['Pantalla', 'OLED Super Retina XDR de 6.9″ · hasta 120 Hz'], ['Cámara principal', 'Fusion de 48 MP con apertura variable'], ['Procesador', 'A20 Pro']]],
] as const;

export function IphoneUltraDetails({warranty, specifications}: {warranty: number | null; specifications: boolean}) {
  const [active, setActive] = React.useState(0);
  const [visible, setVisible] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [manual, setManual] = React.useState<boolean | null>(null);
  const [motion, setMotion] = React.useState(false);
  const [tabVisible, setTabVisible] = React.useState(true);
  const [failed, setFailed] = React.useState(false);
  const ref = React.useRef<HTMLVideoElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const slide = clips[active];
  const auto = manual ?? !motion;
  const play = auto && visible && tabVisible && !failed;

  React.useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setMotion(reduced.matches);
    const syncTab = () => setTabVisible(!document.hidden);
    syncMotion(); syncTab();
    reduced.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncTab);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.5);
    }, {threshold: [0, 0.5]});
    if (frame.current) observer.observe(frame.current);
    return () => {
      observer.disconnect();
      reduced.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncTab);
    };
  }, []);
  React.useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (play) { video.muted = true; void video.play().catch(() => {/* allow manual playback */}); }
    else video.pause();
  }, [slide.src, play]);
  const select = (idx: number) => {
    const next = (idx + clips.length) % clips.length;
    if (next === active) return;
    setPlaying(false);
    setFailed(false);
    setActive(next);
  };
  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (!video.paused) { setManual(false); video.pause(); }
    else { setManual(true); if (video.ended) video.currentTime = 0; void video.play().catch(() => {/* native policy */}); }
  };
  return <div className="iphone-editorial">
    {!specifications ? <section aria-label="Conoce el iPhone 18 Pro Max">
      <div className="pd-story">
        <div>
          <h3>Pantalla Super Retina XDR de 6.9″</h3>
          <p>La pantalla OLED con ProMotion admite hasta 120 Hz. Esta versión en color Burgundy incluye 256 GB. El chip A20 Pro incorpora una cámara de vapor para disipar el calor.</p>
        </div>
        <img src={root + 'apple-burgundy-display.webp'} width={1246} height={518} loading="lazy" decoding="async"
          alt="Detalle de la pantalla y las cámaras del iPhone 18 Pro Max en color Burgundy" />
      </div>
      <p className="iphone-kicker">En video</p><h3>Conoce el iPhone 18 Pro Max</h3>
      <div className="iphone-screen tv-ultra-movie" ref={frame} role="region" aria-roledescription="carrusel" aria-label="Unboxing Burgundy y tres videos oficiales de Apple">
        <video key={slide.src} ref={ref} src={slide.src} poster={slide.poster} muted playsInline preload="metadata" aria-label={slide.title}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onError={() => { setFailed(true); setPlaying(false); }} onEnded={() => { if (play) select(active + 1); else setPlaying(false); }} />
        <button type="button" className="iphone-carousel-prev" aria-label="Video anterior" onClick={() => select(active - 1)}>‹</button>
        <button type="button" className="iphone-carousel-next" aria-label="Video siguiente" onClick={() => select(active + 1)}>›</button>
        <button type="button" className="iphone-carousel-play" onClick={toggle} disabled={failed} aria-label={playing ? 'Pausar video' : 'Reproducir video'}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d={playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M8 4v16l13-8z'} /></svg>
        </button>
        {failed && <p role="status" className="iphone-video-error">No se pudo reproducir este video. Puedes ver otro en el carrusel.</p>}
      </div>
      <div className="iphone-video-tabs" role="group" aria-label="Videos del producto">
        {clips.map(({title},i) => <button type="button" key={title} aria-pressed={active === i} onClick={() => select(i)}>{title}</button>)}
      </div>
    </section> : <section className="iphone-specs" aria-label="Ficha técnica">
      <p className="iphone-kicker">Detalles de esta versión</p><h3>Ficha técnica</h3>
      {sections.map(([label, rows],i) => <details key={label} open={i===0}>
        <summary>{label}<SamsungUltraIcon name="plus" /></summary>
        <dl>{rows.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>
      </details>)}
      <details><summary>Entrega, pago y garantía<SamsungUltraIcon name="plus" /></summary>
        <dl><div><dt>Entrega</dt><dd>Gratis en Santo Domingo. Fuera de la ciudad se cotiza.</dd></div>
          <div><dt>Pago</dt><dd>{productPaymentTerms}</dd></div>
          {warranty && <div><dt>Garantía</dt><dd>{warranty} {warranty === 1 ? 'mes' : 'meses'}</dd></div>}</dl>
      </details>
    </section>}
  </div>;
}
