import * as React from 'react';
import { EditorialClip } from './EnhancedDescription';
import { samsungDimensions } from '../data/samsung-u8000h';

export function SamsungUltraIcon({ name }: { name: 'heart' | 'share' | 'bag' | 'shield' | 'ruler' | 'width' | 'arrow' | 'screen' | 'plus' | 'check' | 'add' | 'truck' }) {
  const paths = {
    heart: 'M20.6 4.9A5.6 5.6 0 0 0 12 6.2a5.6 5.6 0 0 0-8.6-1.3c-2.3 2.2-2.3 5.9 0 8.3L12 21l8.6-7.8a5.9 5.9 0 0 0 0-8.3Z',
    share: 'M12 15V2m-4 4 4-4 4 4M8 9H5v12h14V9h-3',
    bag: 'M3.5 8h17l1 13h-19l1-13ZM8 10V6a4 4 0 0 1 8 0v4',
    shield: 'M12 22c5-2 8-6 8-11V5l-8-3-8 3v6c0 5 3 9 8 11Zm-3-10 2 2 4-4',
    ruler: 'm3 16 13-13 5 5L8 21 3 16Zm6-6 2 2m2-6 2 2m-10 6 2 2',
    width: 'M3 5v14m18-14v14M5 12h14m-11-3-3 3 3 3m8-6 3 3-3 3',
    arrow: 'm9 6 6 6-6 6',
    screen: 'M3 4h18v13H3zM8 21h8m-4-4v4',
    plus: 'M5 12h14M12 5v14',
    check: 'm5 12 5 5L19 8',
    add: 'M4 7h16l1 14H3L4 7Zm4 1V6a4 4 0 0 1 8 0v2m-7 6h6m-3-3v6',
    truck: 'M2 5h12v12H2zM14 9h4l4 4v4h-8m-6 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  };
  return <svg viewBox="0 0 24 24" className="tv-ultra-icon" aria-hidden="true"><path d={paths[name]} /></svg>;
}

const cm = (mm: number) => (mm / 10).toLocaleString('es-DO', { maximumFractionDigits: 2 });
const asset = '/story-media/samsung-u8000h/';
const fulfillment = 'Entrega gratis en Santo Domingo. Para entregas fuera de Santo Domingo, confirmamos el costo antes de facturar. Puedes pagar por transferencia o en efectivo contra entrega, o coordinar un retiro.';
export function SamsungUltraDetails({ size, warranty }: { size: keyof typeof samsungDimensions; warranty: number | null }) {
  const [videoError, setVideoError] = React.useState(false);
  const d = samsungDimensions[size];
  const dimensions = [
    ['Con base', `${cm(d.width)} × ${cm(d.standHeight)} × ${cm(d.standDepth)} cm`],
    ['Sin base', `${cm(d.width)} × ${cm(d.height)} × ${cm(d.depth)} cm`],
    ['Base (ancho × fondo)', `${cm(d.standWidth)} × ${cm(d.standDepth)} cm`],
    ['Montaje VESA', '200 × 200 mm'],
  ];
  const code = `un${size}u8000hkxzl`;
  const samsungSource = 'https://www.samsung.com/co/' + (size === 50 ? 'business/' : '') + `tvs/uhd-4k-tv/u8000h-${size}-inch-crystal-uhd-4k-smart-tv-${code}/`;
  const rows = (values: string[][]) => <dl>{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
  return <div className="tv-ultra-lower">
    <section className="tv-ultra-story" aria-label="Características">
      <div className="tv-ultra-movie">
        {videoError ? <img src={asset + 'vision-ai-poster.webp'} alt="Samsung Crystal UHD 4K" /> :
          <EditorialClip src={asset + 'vision-ai.mp4'} poster={asset + 'vision-ai-poster.webp'} label="Demostración de Samsung Vision AI" onError={() => setVideoError(true)} />}
      </div>
      <div className="tv-ultra-story-head">
        <p className="tv-ultra-eyebrow">SAMSUNG U8000H</p><h3>Del iPhone a la pantalla grande.</h3>
        <p>Con AirPlay puedes mostrar fotos, videos y música desde tu iPhone. Conecta los dos dispositivos a la misma red Wi-Fi y elige el televisor en el menú de AirPlay.</p>
      </div>
      <div className="tv-ultra-features">
        <article><div className="tv-ultra-art" aria-hidden="true">4K</div><div><h4>Más detalle en tus películas</h4><p>El procesador Crystal 4K mejora la imagen de videos de menor resolución. La calidad final depende de la fuente.</p></div></article>
        <article><div className="tv-ultra-art"><SamsungUltraIcon name="screen" /></div><div><h4>Tus apps, en un solo lugar</h4><p>One UI Tizen reúne tus servicios de streaming. Con SmartThings también puedes controlar dispositivos compatibles desde el televisor.</p></div></article>
      </div>
    </section>
    <section className="tv-ultra-specs tv-ultra-specs-compact" aria-label="Ficha técnica">
      <div className="tv-ultra-spec-title"><p className="tv-ultra-eyebrow">DETALLES DE ESTA VERSIÓN</p><h3>Ficha técnica</h3>
        <p><strong>Samsung U8000H de {size}″.</strong>{' '}Medidas de <a href={samsungSource} target="_blank" rel="noopener noreferrer">referencia de Samsung</a>. Confirma el código regional antes de comprar un soporte.</p></div>
      <div className="tv-ultra-spec-groups">
        <details open><summary>Dimensiones e instalación <SamsungUltraIcon name="arrow" /></summary>
          {rows(dimensions)}<p>Las medidas del TV se muestran en orden de ancho, alto y fondo.</p>
        </details>
        <details><summary>Imagen y sonido <SamsungUltraIcon name="arrow" /></summary>
          {rows([['Resolución','4K UHD · 3840 × 2160'],['Procesador','Crystal 4K'],['Rango dinámico','HDR · compatible con HDR10'],['Audio','20 W · 2 canales']])}
        </details>
        <details><summary>Conexiones y funciones Smart <SamsungUltraIcon name="arrow" /></summary>
          {rows([['HDMI','3 entradas · 4K a 60 Hz, eARC'],['Otros puertos','1 USB-A y 1 LAN'],['Inalámbricas','Wi-Fi 5 y Bluetooth 5.3'],['Sistema','One UI Tizen'],['Compatibilidad','Apple AirPlay y SmartThings']])}
          <p>Algunas aplicaciones y funciones requieren una cuenta o suscripción y pueden variar según la región.</p>
        </details>
        <details><summary>Entrega, pago y garantía <SamsungUltraIcon name="arrow" /></summary>
          <p>El precio en pesos dominicanos incluye ITBIS. {fulfillment}</p><p>{warranty ? `Este televisor tiene ${warranty} ${warranty === 1 ? 'mes' : 'meses'} de garantía. ` : ''}Consulta la cobertura con S-Mart Living.</p>
        </details>
      </div>
    </section>
  </div>;
}
