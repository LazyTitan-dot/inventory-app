import * as React from 'react';
import { samsungDimensions } from '../data/samsung-u8000h';
type Size = keyof typeof samsungDimensions;
const cm = (mm: number) => new Intl.NumberFormat('es-DO', {maximumFractionDigits:1}).format(mm / 10) + ' cm';
export function SamsungMeasurements({ size }: { size: Size }) {
  const [stand, setStand] = React.useState(true);
  const [width, setWidth] = React.useState('');
  const d = samsungDimensions[size];
  const h = stand ? d.standHeight : d.height;
  const depth = stand ? d.standDepth : d.depth;
  const widthValue = Number(width.trim().replace(',', '.'));
  const valid = /^\d+([.,]\d+)?$/.test(width.trim()) && Number.isFinite(widthValue) && widthValue > 0;
  return <section className="tv-measurements" aria-label="Medidas del televisor">
    <div className="tv-blueprint">
      <svg viewBox="0 0 580 335" role="img" aria-label={size + ' pulgadas; ancho ' + cm(d.width) + '; alto ' + cm(h)}>
        <g fill="none" stroke="#9bdbff">
          <path d="M81 49H540 M81 41V56 M540 41V56 M59 67V306 M50 67H66 M50 306H66" opacity=".85" />
          <rect x="81" y="67" width="459" height={stand ? '221' : '239'} rx="1" fill="#0b3270" fillOpacity=".68" strokeWidth="1.5" />
          <path d="M87 282L533 72" strokeDasharray="4 5" opacity=".68" />
          {stand && <path d="M154 288l-12 17h20 M462 288l12 17h-20" strokeWidth="2" />}
        </g>
        <g fill="white" textAnchor="middle" fontWeight="750">
          <rect x="242" y="35" width="138" height="27" rx="5" fill="#082c62" />
          <text x="311" y="55" fontSize="21">{cm(d.width)}</text>
          <text transform="translate(43 183) rotate(-90)" fontSize="21">{cm(h)}</text>
          <rect x="227" y="127" width="168" height="105" rx="12" fill="#0d3774" />
          <text x="311" y="197" fontSize="68">{size}″</text>
          <text x="311" y="218" fontSize="12" letterSpacing="3" fill="#b0e5ff">DIAGONAL</text>
        </g>
      </svg>
      <div className="tv-measure-footer"><span>Medidas de referencia</span><button type="button" onClick={() => setStand(v => !v)} aria-pressed={stand}>{stand ? 'Con base' : 'Sin base'} <span aria-hidden="true">↻</span></button></div>
    </div>
    <div className="tv-fit">
      <h3>¿Cabe en tu espacio?</h3>
      <p>Profundidad: <strong>{cm(depth)}</strong>{stand && <> · Ancho de la base: <strong>{cm(d.standWidth)}</strong></>}</p>
      <label>Ancho disponible (cm)<input inputMode="decimal" maxLength={8} value={width} placeholder="Ej. 130" onChange={e => setWidth(e.currentTarget.value)} /></label>
      <p role="status">{valid ? widthValue >= d.width / 10 ? 'El ancho del TV entra. Confirma la profundidad, la ventilación y el espacio para los cables.' : 'El TV supera el ancho disponible.' : width ? 'Escribe un ancho mayor que cero.' : 'Compara el ancho de tu espacio con el del televisor.'}</p>
      <small>Referencia del modelo regional Samsung. Confirma el código antes de comprar un soporte.</small>
    </div>
  </section>;
}
