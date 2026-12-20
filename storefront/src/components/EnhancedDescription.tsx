import { useEffect, useRef, useState } from 'react';
import type { Product } from '../data/contracts';
import { enhancedContent, type Enhanced } from '../data/enhanced';
import { detailImage } from '../integration/catalog-image';
import { editorialMediaFor } from '../data/story-media';

const css = `
.pdp-lower .sl-story{container-type:inline-size;isolation:isolate;margin:16px 0 6px;padding:clamp(10px,2.1vw,24px);border-radius:24px;overflow:hidden;color:#f6fbff;background:radial-gradient(ellipse at top right,#11395a,transparent 48%),linear-gradient(145deg,#090e20,#0a192e);border:1px solid #74dcff32;overflow-wrap:anywhere;text-align:left}
.sl-story .sl-hero,.sl-story .sl-picture{display:block;width:100%;background:#f5f5f7;overflow:hidden;border-radius:16px;max-height:none}
.sl-story .sl-frame img{display:block;width:100%;height:100%;object-fit:contain;max-height:none;border-radius:0}
.sl-story .sl-hero{aspect-ratio:16/8.8}
.sl-story .sl-picture{aspect-ratio:16/10}
.pdp-lower .sl-story h4{font-size:clamp(20px,4cqw,34px);color:#fff;text-align:center;line-height:1.15;letter-spacing:-.035em;margin:1em .25em}
.sl-story .sl-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(10px,2cqw,20px)}
.sl-story .sl-feature{background:#ffffff09;border:1px solid #c0edff1f;border-radius:18px;overflow:hidden}
.sl-story .sl-feature:last-child:nth-child(odd){grid-column:1/-1}
.sl-story .sl-feature:last-child:nth-child(odd) .sl-picture{max-height:340px}
.pdp-lower .sl-story h5{font-size:clamp(16px,2.5cqw,21px);letter-spacing:-.02em;color:white;margin:15px 16px 6px}
.pdp-lower .sl-story p{margin:0 16px 18px;padding:0;color:#c8daea;line-height:1.55;font-size:clamp(14px,2cqw,16px)}
.pdp-lower .sl-story .sl-specs{display:grid;margin:1.4em 0 0;padding:0;gap:0}
.pdp-lower .sl-story .sl-specs div{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:14px;border-top:1px solid #bbebff29;padding:12px 4px}
.sl-story .sl-specs dt,.sl-story .sl-specs dd{font-size:14px;line-height:1.45;margin:0;text-align:left}
.pdp-lower .sl-story .sl-specs dt{color:#85e6fc;font-weight:600}
.pdp-lower .sl-story .sl-specs dd{color:#effaff}
/* Responsive editorial hero; the text is live HTML, not baked into the image. */
.sl-editorial-hero{position:relative;isolation:isolate;display:grid;align-items:center;min-height:clamp(280px,49cqw,560px);overflow:hidden;border-radius:16px;background:#10283c;border:1px solid #9addf348}
.sl-editorial-hero>img{position:absolute;inset:0;z-index:-2;display:block;width:100%;height:100%;max-height:none;border-radius:0;object-fit:cover;object-position:67% center}
.sl-editorial-hero::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(90deg,#081728e8 0%,#0a2133c7 32%,#0d1e2e38 51%,transparent 66%)}
.sl-story .sl-editorial-copy{box-sizing:border-box;width:min(47%,490px);padding:clamp(16px,3.6cqw,48px);display:grid;gap:clamp(10px,1.5cqw,20px);color:#f4fbff}
.sl-editorial-copy .sl-kicker{color:#a8edff;font-size:clamp(10px,1.3cqw,15px);font-weight:800;letter-spacing:.16em}
.pdp-lower .sl-story .sl-editorial-copy h4{font-size:clamp(24px,5cqw,60px);line-height:1.03;margin:0;text-align:left;text-wrap:balance;letter-spacing:-.045em}
.sl-story .sl-editorial-copy ul{display:grid;gap:8px;margin:3px 0 0;padding:0;list-style:none}
.sl-story .sl-editorial-copy li{display:flex;align-items:center;gap:10px;margin:0;color:#e0f2fa;font-size:clamp(13px,1.5cqw,17px);line-height:1.3}
.sl-editorial-copy svg{width:19px;height:19px;flex:none;stroke:#9ce8ff;stroke-width:1.5;fill:none;stroke-linecap:round;stroke-linejoin:round}
.sl-story .sl-editorial-hero + .sl-cards{margin-top:clamp(12px,2.5cqw,24px)}
.sl-story .sl-picture.sl-original-art{background:#10243a}
.pdp-lower .sl-story[data-story-theme="burgundy"]{background:radial-gradient(ellipse at top right,#401a34,transparent 52%),linear-gradient(145deg,#140d16,#251225);border-color:#c681a73d}
.sl-story[data-story-theme="burgundy"] .sl-editorial-hero{background:#1d0c1b;border-color:#e7a2bd49}
.sl-story[data-story-theme="burgundy"] .sl-editorial-hero::after{background:linear-gradient(90deg,#150a15bc 0%,#190c18a3 34%,#1a102225 52%,transparent 66%)}
.sl-story[data-story-theme="burgundy"] .sl-editorial-copy :is(.sl-kicker,svg){color:#f9b8d3;stroke:#f9b8d3}
.sl-story[data-story-theme="burgundy"] .sl-picture.sl-original-art{background:#230e20}
.sl-story[data-story-theme="burgundy"] .sl-picture.sl-siri-art{background:#000}
/* Samsung editorial media stays separate from the transactional gallery. */
.pdp-lower .sl-story[data-story-theme="samsung"]{background:linear-gradient(155deg,#f3f8fd,#e7f0f7);border-color:#b4ccdf;color:#14273b}
.sl-story .sl-samsung-hero{overflow:hidden;border-radius:18px;background:#fff;border:1px solid #c3d4e3;margin:0 0 clamp(12px,2.5cqw,24px)}
.sl-samsung-hero .sl-samsung-heading{padding:clamp(19px,4cqw,42px) 16px;text-align:center}
.sl-samsung-heading .sl-kicker{font-size:11px;letter-spacing:.13em;font-weight:750;color:#1d5d8e}
.pdp-lower .sl-story .sl-samsung-heading h4{font-size:clamp(26px,4.8cqw,53px);margin:8px 0 15px;color:#10253c;text-wrap:balance}
.sl-samsung-heading ul{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;list-style:none;padding:0;margin:0}
.sl-samsung-heading li{padding:5px 11px;border-radius:999px;color:#244865;background:#ecf4fb;font-size:clamp(12px,1.4cqw,15px);font-weight:650}
.sl-samsung-hero :is(img,video){display:block;width:100%;height:auto;aspect-ratio:1440/700;object-fit:contain;max-height:none;border-radius:0;background:#eef1f4}
.sl-samsung-clip{position:relative}
.pdp-lower .sl-story .sl-samsung-toggle{position:absolute;right:clamp(6px,1.5cqw,18px);bottom:clamp(6px,1.5cqw,18px);display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#373b40;cursor:pointer}
.sl-samsung-toggle span{display:grid;place-items:center;width:34px;height:34px;box-sizing:border-box;border:1px solid #51565b70;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0002}
.sl-samsung-toggle svg{width:20px;height:20px;fill:currentColor}
.sl-samsung-toggle:focus-visible{outline:2px solid #155e9a;outline-offset:1px}
.sl-story[data-story-theme="samsung"] .sl-feature{background:#fff;border-color:#c3d4e3}
.sl-story[data-story-theme="samsung"] .sl-picture{aspect-ratio:9/4;border-radius:0;background:#102337}
.pdp-lower .sl-story[data-story-theme="samsung"] h5,.pdp-lower .sl-story[data-story-theme="samsung"] .sl-specs dd{color:#14273b}
.pdp-lower .sl-story[data-story-theme="samsung"] p{color:#40576b}
.pdp-lower .sl-story[data-story-theme="samsung"] .sl-specs dt{color:#265575}
.pdp-lower .sl-story[data-story-theme="samsung"] .sl-specs div{border-top-color:#bacaD9}
.pdp-lower .sl-story[data-story-theme="samsung"] .sl-story-note{margin:12px 4px 0;font-size:12px}
/* Burgundy editorial carousel: one active video, dot navigation and a rotation control. */
.sl-story .sl-apple-demos{margin:clamp(18px,3cqw,32px) 0}
.sl-apple-demos .sl-apple-demo-screen{overflow:hidden;border-radius:15px;background:#080709}
.sl-apple-demos .sl-apple-demo-title{display:block;text-align:center;color:#fff;padding:clamp(10px,2.2cqw,24px) 10px 0;font-weight:700;font-size:clamp(16px,3cqw,30px);line-height:1.18}
.sl-apple-demos video{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;max-height:none;border-radius:0}
.sl-apple-demos .sl-apple-demo-fallback{display:grid;place-content:center;min-height:180px;padding:18px;text-align:center;color:#fff}
.sl-apple-demo-fallback a{color:#ffd5e8}
.sl-apple-demos .sl-apple-demo-controls{display:flex;align-items:center;justify-content:center;gap:9px;margin:12px 0 1px}
.sl-apple-demos .sl-apple-demo-dots{display:flex;align-items:center;list-style:none;margin:0;padding:0 5px;border-radius:999px;background:#ffffff12}
.pdp-lower .sl-story .sl-apple-demo-controls button{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer}
.pdp-lower .sl-story .sl-apple-demo-controls .sl-apple-demo-toggle{background:#ffffff12}
.sl-apple-demo-controls button:focus-visible{outline:2px solid #ffc8e4;outline-offset:1px}
.sl-apple-demo-controls .sl-apple-demo-dot{display:block;width:7px;height:7px;background:#dfc9d8;border-radius:999px}
.sl-apple-demo-controls button[aria-pressed="true"] .sl-apple-demo-dot{width:25px;background:#fbbad9}
.sl-apple-demo-toggle svg{width:19px;height:19px;fill:currentColor}
/* A Store-inspired product overview, scoped to Burgundy. */
.pdp-lower .sl-story .sl-apple-overview{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(18px,4cqw,64px);align-items:center;background:linear-gradient(145deg,#fbf5f6,#fff 58%);color:#221b20;border-radius:18px;padding:clamp(18px,4cqw,48px)}
.sl-apple-overview .sl-apple-visual{display:grid;place-items:center;min-width:0;margin:0}
.sl-apple-visual img{display:block;width:min(100%,330px);height:auto;aspect-ratio:640/783;object-fit:contain;max-height:none;border-radius:0}
.sl-apple-visual .sl-samsung-clip{width:min(88%,275px);overflow:hidden;border-radius:18px;background:#e1dce0}
.sl-apple-visual video{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:contain;max-height:none;border-radius:0}
.sl-apple-visual figcaption{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:14px;font-size:13px;font-weight:650;color:#5c5057}
.sl-apple-visual figcaption::before{content:"";width:11px;height:11px;border-radius:50%;background:#57293b;box-shadow:inset 0 0 0 1px #351721}
.sl-apple-overview .sl-apple-copy{min-width:0}
.sl-apple-copy .sl-kicker{color:#783d56;font-size:11px;letter-spacing:.14em;font-weight:800;text-transform:uppercase}
.pdp-lower .sl-story .sl-apple-copy h4{font-size:clamp(26px,4.5cqw,54px);font-weight:700;line-height:1.04;letter-spacing:-.055em;text-align:left;margin:6px 0 9px;color:#221b20;text-wrap:balance}
.pdp-lower .sl-story .sl-apple-copy .sl-apple-note{margin:0 0 16px;font-size:clamp(13px,1.8cqw,16px);color:#685b64;font-weight:650}
.sl-apple-copy .sl-apple-points{list-style:none;padding:0;margin:0}
.sl-apple-points li{border-top:1px solid #e4d8de;padding:11px 0;display:grid;grid-template-columns:21px minmax(0,1fr);align-items:start;gap:12px;line-height:1.35;font-size:clamp(13px,1.6cqw,16px);color:#51464d}
.sl-apple-points li:last-child{padding-bottom:0}
.sl-apple-points svg{width:20px;height:20px;fill:none;stroke:#783d56;stroke-width:1.55;stroke-linejoin:round;stroke-linecap:round}
.sl-apple-points strong{display:block;margin-bottom:2px;font-weight:700;color:#262024}
.sl-story .sl-apple-overview + .sl-cards{margin-top:clamp(12px,2.5cqw,24px)}
@container (max-width:600px){
 .pdp-lower .sl-story .sl-apple-overview{grid-template-columns:minmax(0,1fr);gap:18px}
 .sl-apple-visual img{width:min(57%,235px)}
 .sl-apple-visual .sl-samsung-clip{width:min(66%,245px)}
 .sl-apple-visual figcaption{margin-top:9px}
}
@container (max-width:600px){
 .sl-story[data-story-theme="burgundy"] .sl-editorial-copy{background:linear-gradient(145deg,#39172f,#1c101d)}
}
@container (max-width:600px){
 .sl-editorial-hero{display:flex;flex-direction:column;min-height:0;align-items:stretch}
 .sl-editorial-hero>img{position:relative;z-index:0;aspect-ratio:16/10;object-position:right center}
 .sl-editorial-hero::after{display:none}
 .sl-story .sl-editorial-copy{width:100%;padding:17px 18px 20px;background:linear-gradient(145deg,#163750,#0e2238)}
 .pdp-lower .sl-story .sl-editorial-copy h4{font-size:clamp(26px,7cqw,37px)}
}
@container (max-width:490px){.sl-story .sl-cards{grid-template-columns:1fr}.sl-story .sl-picture{aspect-ratio:16/9}.sl-story .sl-hero{aspect-ratio:4/3}}
`;
// Both responsive shells mount the same detail. Share only the in-flight read.
const reads = new Map<string, Promise<unknown>>();
function readStory(id: string) {
  const current = reads.get(id);
  if (current) return current;
  const request = fetch('/api/catalog/description/' + encodeURIComponent(id), {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(6000),
  }).then(r => r.ok ? r.json() : null).finally(() => reads.delete(id));
  reads.set(id, request);
  return request;
}
const glyph = {
  air: 'M3 8h13c3 0 3-4 0-4h-2M3 12h17M3 16h11c3 0 3 4 0 4h-2',
  power: 'M13 2 5 13h6l-1 9 9-12h-6l1-8Z',
  storage: 'M6 3h9l4 4v14H5V3h1ZM8 16h8m-8-4h8m-8-4h4',
  screen: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 3h4m-2 14h.01',
  seal: 'm12 3 2 2 3-.2 1 2.7 2.5 1.2-.4 3 .4 3-2.5 1.2-1 2.7-3-.2-2 2-2-2-3 .2-1-2.7L3.5 15l.4-3-.4-3L6 7.8l1-2.7 3 .2 2-2Zm-3 9 2 2 4-4',
  smart: 'm12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2ZM19 14v6m-3-3h6',
} as const;
const appleHighlights = [
  { title: 'Pantalla Super Retina XDR', text: '6.9 pulgadas con ProMotion de hasta 120 Hz.', icon: glyph.screen },
  { title: 'Cámara principal Fusion de 48 MP', text: 'Apertura variable para ajustar la luz y la profundidad de campo.', icon: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z' },
  { title: 'Cámara frontal Center Stage', text: '18 MP para encuadrar mejor selfies y videollamadas.', icon: 'M4 9V5h4m8 0h4v4m0 6v4h-4m-8 0H4v-4m11-4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-7 6a5 5 0 0 1 8 0' },
  { title: 'Chip A20 Pro', text: 'Cámara de vapor para disipar el calor en tareas exigentes.', icon: 'M7 7h10v10H7Zm3 3h4v4h-4ZM9 4v3m6-3v3M9 17v3m6-3v3M4 9h3m-3 6h3m10-6h3m-3 6h3' },
  { title: 'Hasta 45 horas de video', text: 'Autonomía de reproducción según las pruebas de Apple.', icon: 'M3 7h17v10H3ZM22 10v4M6 10v4m3-4v4m3-4v4m3-4v4' },
] as const;
const appleBurgundy = '/story-media/iphone-18-pro-max-burgundy/apple-burgundy-front-back.webp';
const appleSiriImage = 'https://www.apple.com/v/iphone-18-pro/e/images/overview/highlights/siri__eprmtp3edh8i_large.jpg';
const appleDemoBase = 'https://www.apple.com/105/media/us/iphone-18-pro/2026/591df885-5ee2-4173-86e6-401021249f7c/anim/';
const appleDemos = [
  { title: 'Apertura variable', path: 'highlights-camera/large.mp4' },
  { title: 'Zoom 8× de calidad óptica', path: '8x-zoom/large.mp4' },
  { title: 'Chip A20 Pro', path: 'highlights-chip/large.mp4' },
] as const;
function AppleDemos() {
  const [selected, setSelected] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [manual, setManual] = useState<boolean | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const pane = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const demo = appleDemos[selected];
  const url = appleDemoBase + demo.path;
  const rotating = manual ?? !reduceMotion;
  const shouldPlay = rotating && visible && tabVisible && !blocked;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduceMotion(media.matches);
    const visibility = () => setTabVisible(!document.hidden);
    motion();
    visibility();
    media.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    const el = pane.current;
    const observer = el && 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.4);
    }, { threshold: [0, 0.4] }) : undefined;
    if (observer && el) observer.observe(el);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      media.removeEventListener('change', motion);
    };
  }, []);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    if (shouldPlay) {
      video.muted = true;
      void video.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotAllowedError') setManual(false);
      });
    } else {
      video.pause();
    }
    return () => video.pause();
  }, [url, shouldPlay]);

  const select = (index: number) => {
    if (index === selected) return;
    setBlocked(false);
    setSelected(index);
  };
  const toggle = () => {
    const video = player.current;
    if (rotating) {
      video?.pause();
      setManual(false);
    } else {
      setManual(true);
      if (video) {
        video.muted = true;
        void video.play().catch(() => {});
      }
    }
  };

  return <section className="sl-apple-demos" aria-label="Carrusel de demostraciones oficiales de Apple">
    <div ref={pane} className="sl-apple-demo-screen">
      <strong className="sl-apple-demo-title">{demo.title}</strong>
      {blocked ? <div className="sl-apple-demo-fallback">
        <p>No se pudo cargar el video.</p>
        <a href={url} target="_blank" rel="noopener noreferrer">Ver en Apple ↗</a>
      </div> : <video key={url} ref={player} src={url} preload="none" playsInline muted aria-label={demo.title}
        onError={() => setBlocked(true)} onEnded={() => {
          if (shouldPlay) select((selected + 1) % appleDemos.length);
        }} />}
    </div>
    <div className="sl-apple-demo-controls">
      <ul className="sl-apple-demo-dots" aria-label="Elegir demostración">{appleDemos.map(({ title, path }, index) => <li key={path}>
        <button type="button" aria-label={title} aria-pressed={index === selected} onClick={() => select(index)}>
          <span className="sl-apple-demo-dot" aria-hidden="true" />
        </button>
      </li>)}</ul>
      <button type="button" className="sl-apple-demo-toggle" aria-label={rotating ? 'Pausar carrusel' : 'Reproducir carrusel'}
        onClick={toggle} disabled={blocked}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{rotating ?
          <path d="M6 4h4v16H6zm8 0h4v16h-4z" /> : <path d="M8 4v16l12-8z" />}</svg>
      </button>
    </div>
  </section>;
}
function BurgundyOverview({ clip, poster, onClipError, onError }: {
  clip?: string; poster?: string; onClipError: () => void; onError: () => void;
}) {
  return <div className="sl-apple-overview">
    <figure className="sl-apple-visual">
      {clip && poster ? <EditorialClip src={clip} poster={poster}
        label="Video: apertura de la caja y detalles del iPhone 18 Pro Max en acabado Burgundy" onError={onClipError} />
        : <img src={appleBurgundy} alt="Vistas frontal y trasera del iPhone 18 Pro Max Burgundy" width={640} height={783}
          loading="lazy" decoding="async" onError={onError} />}
      <figcaption>Acabado Burgundy</figcaption>
    </figure>
    <div className="sl-apple-copy">
      <span className="sl-kicker">Conócelo de cerca</span>
      <h4>iPhone 18 Pro Max</h4>
      <p className="sl-apple-note">256 GB · Nuevo y sellado</p>
      <ul className="sl-apple-points">{appleHighlights.map(({ title, text, icon }) => <li key={title}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
        <span><strong>{title}</strong>{text}</span>
      </li>)}</ul>
    </div>
  </div>;
}
export function EditorialClip({ src, poster, label, onError }: {
  src: string; poster?: string; label: string; onError: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const preference = useRef<'automatic' | 'play' | 'pause'>('automatic');
  const onscreen = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      const allowed = preference.current === 'play' || (preference.current === 'automatic' && !reduceMotion.matches);
      if (onscreen.current && !document.hidden && allowed) {
        el.muted = true;
        void el.play().catch(() => { /* The same button can start playback manually. */ });
      } else {
        el.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      onscreen.current = entry.isIntersecting && entry.intersectionRatio >= 0.4;
      sync();
    }, { threshold: [0, 0.4] });
    observer.observe(el);
    reduceMotion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      reduceMotion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      el.pause();
    };
  }, [src]);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) {
      preference.current = 'play';
      el.muted = true;
      void el.play().catch(() => {});
    } else {
      preference.current = 'pause';
      el.pause();
    }
  };
  return <div className="sl-samsung-clip">
    <video ref={video} src={src} poster={poster} aria-label={label} loop playsInline muted preload="none"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={onError} />
    <button type="button" className="sl-samsung-toggle" onClick={toggle}
      aria-label={playing ? 'Pausar video' : 'Reproducir video'}>
      <span aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">
        {playing ? <path d="M6 4h4v16H6zm8 0h4v16h-4z" /> : <path d="M8 4v16l12-8z" />}
      </svg></span>
    </button>
  </div>;
}
export function EnhancedDescription({ product: p }: { product: Product }) {
  const [content, setContent] = useState<Enhanced | null>(null);
  const id = p.productId, images = p.images ?? [];
  const editorial = editorialMediaFor(id);
  const editorialVideo = editorial?.video;
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const lose = (asset: string) => setMissing(previous => ({ ...previous, [asset]: true }));
  useEffect(() => {
    if (!id || p.source !== 'commercial') return;
    let active = true;
    readStory(id).then(value => {
      if (active) setContent(enhancedContent(value, images.length));
    }).catch(() => { /* The existing plain description stays visible. */ });
    return () => { active = false; };
  }, [id, p.source, images.length]);
  if (!content) return p.spec.trim() ? (
    <section className="pdp-description"><h3>Descripción</h3><p>{p.spec}</p></section>
  ) : null;
  const picture = (index: number, hero = false, zoom = 1, asset?: string) => {
    const dedicated = asset && !missing[asset] ? asset : undefined;
    if (editorial?.theme === 'samsung' && !dedicated) return null;
    return (
    <div className={hero ? 'sl-frame sl-hero' : 'sl-frame sl-picture' + (dedicated ? ' sl-original-art' : '')}>
      <img {...detailImage(dedicated ?? images[index], zoom, true)} loading="lazy" decoding="async"
        style={dedicated ? undefined : { transform: 'scale(' + zoom + ')' }}
        alt={hero ? p.brand + ' ' + p.name : editorial?.theme === 'samsung' ? (asset?.endsWith('crystal-4k.webp') ? 'Ilustración del procesador Crystal 4K' : 'Pantalla de inicio de One UI Tizen') : ''} onError={() => dedicated ? lose(dedicated) : setContent(null)} />
    </div>
    );
  };
  return <section className="sl-story" data-story-theme={editorial?.theme} aria-label="Descripción del producto">
    <style>{css}</style>
    {editorial?.theme === 'samsung' ? <div className="sl-samsung-hero">
      {editorialVideo && !missing[editorialVideo] ? <EditorialClip src={editorialVideo} poster={editorial.hero}
        label={editorial.alt} onError={() => lose(editorialVideo)} />
        : !missing[editorial.hero] && <img src={editorial.hero} alt={editorial.alt} loading="lazy" decoding="async"
          onError={() => lose(editorial.hero)} />}
      <div className="sl-samsung-heading">
        <span className="sl-kicker">{editorial.kicker}</span>
        <h4>Conoce tu Samsung U8000H</h4>
        <p>Una mirada a la pantalla Crystal UHD 4K. Las funciones que aparecen en el video pueden variar según el país.</p>
      </div>
    </div> : editorial?.theme === 'burgundy' && !missing[appleBurgundy] ? <BurgundyOverview
      clip={editorialVideo && !missing[editorialVideo] ? editorialVideo : undefined}
      poster={editorial.videoPoster} onClipError={() => { if (editorialVideo) lose(editorialVideo); }}
      onError={() => lose(appleBurgundy)} />
    : editorial && !missing[editorial.hero] ? <div className="sl-editorial-hero">
      <img src={editorial.hero} alt={editorial.alt} loading="lazy" decoding="async" onError={() => lose(editorial.hero)} />
      <div className="sl-editorial-copy">
        <span className="sl-kicker">{editorial.kicker}</span>
        <h4>{editorial.title}</h4>
        <ul>{editorial.highlights.map(({ icon, text }) => <li key={text}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={glyph[icon]} /></svg>{text}
        </li>)}</ul>
      </div>
    </div> : <>{picture(content.hero, true, content.hero_zoom)}<h4>{content.headline}</h4></>}
    {editorial?.theme === 'burgundy' && <AppleDemos />}
    <div className="sl-cards">{content.features.map((card, i) => {
      if (editorial?.theme === 'burgundy' && /^Una pantalla de 6[.,]9[″”"]?$/u.test(card.title.trim())) {
        return <article key={i} className="sl-feature">
          {!missing[appleSiriImage] && <div className="sl-frame sl-picture sl-siri-art">
            <img src={appleSiriImage} width={1260} height={612} alt="Tres iPhone muestran ejemplos de Siri AI"
              loading="lazy" decoding="async" onError={() => lose(appleSiriImage)} />
          </div>}
          <h5>Conoce a Siri AI</h5>
          <p>Usa Siri en español para hacer preguntas y dictar texto en distintas apps. Algunas funciones pueden variar según la región y el idioma.</p>
        </article>;
      }
      return <article key={i} className="sl-feature">{editorial?.theme === 'samsung'
        ? <span className="sl-feature-mark" aria-hidden="true">{/4K/i.test(card.title) ? '4K' : /Tizen/i.test(card.title) ? '▣' : '◇'}</span>
        : picture(card.image, false, card.zoom, editorial?.feature[card.title])}
        <h5>{card.title}</h5><p>{card.text}</p>
      </article>;
    })}</div>
    <dl className="sl-specs">
      {content.specs.map((item, i) => <div key={i}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
      {p.variantName && editorial?.theme !== 'samsung' && <div><dt>Variante</dt><dd>{p.variantName}</dd></div>}
      {p.warrantyMonths !== undefined && <div><dt>Garantía</dt><dd>{p.warrantyMonths ? p.warrantyMonths + ' meses' : 'Sin garantía comercial'}</dd></div>}
    </dl>
    {editorial?.theme === 'samsung' && <p className="sl-story-note">Imágenes ilustrativas de Samsung. Las aplicaciones y servicios pueden variar según la región.</p>}
  </section>;
}
