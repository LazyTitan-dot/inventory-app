import { productPaymentTerms } from './orderFulfillment';
import * as React from 'react';
import { ChevronRight } from 'lucide-react';
import { hisenseDimensions, hisenseSpecSheet } from '../data/hisense-ultra';
import { SamsungUltraIcon } from './SamsungUltraDetails';

const media = '/story-media/hisense-ac122ce/';
const number = new Intl.NumberFormat('es-DO', { maximumFractionDigits: 2 });
const dimension = (s: string) => {
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(s.trim())) return null;
  const n = Number(s.replace(',', '.'));
  return n > 0 && n <= 50 ? n : null;
};

export function HisenseMeasurements() {
  return <section className="hisense-blueprint" aria-label="Medidas del equipo Hisense">
    <div className="hisense-blueprint-content">
    <p className="tv-ultra-eyebrow">GUÍA DE INSTALACIÓN</p><h3>Medidas del equipo</h3>
    <div className="hisense-blueprint-grid">
      {hisenseDimensions.map(d => <article key={d.label}>
        <h4>{d.label}</h4>
        <svg viewBox="0 0 248 99" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M38 14H198m-160-5v10m160-10v10m18 10v63m-5-63h10m-10 63h10" />
            {d.wide
              ? <><rect x="38" y="41" width="160" height="38" rx="9"/><path d="M49 67h138m-126 6h114"/></>
              : <><rect x="38" y="32" width="160" height="59" rx="7"/><circle cx="86" cy="61" r="21"/><circle cx="86" cy="61" r="13"/><path d="M128 46h56m-56 8h56m-56 8h56m-56 8h56"/></>}
          </g>
        </svg>
        <strong>{d.width} × {d.height} × {d.depth} cm</strong>
      </article>)}
    </div>
    <small>Ancho × alto × fondo. Esquema no a escala; confirma el espacio con tu técnico.</small>
    </div>
  </section>;
}

export function HisenseRoomGuide() {
  const [length, setLength] = React.useState('');
  const [width, setWidth] = React.useState('');
  const [flags, setFlags] = React.useState<string[]>([]);
  const l = dimension(length), w = dimension(width);
  const area = l !== null && w !== null ? l * w : null;
  const factors = ['Sol directo por la tarde', 'Techo alto o expuesto al sol', 'Más de dos personas habitualmente'];
  return <div className="hisense-guide">
    <details>
      <summary><SamsungUltraIcon name="ruler"/><span><b>¿Me sirve para mi habitación?</b><small>Calcula el área y revisa qué debe evaluar el técnico.</small></span><SamsungUltraIcon name="arrow"/></summary>
      <div className="hisense-guide-body">
        <div className="hisense-room-fields">
          <label>Largo (m)<input inputMode="decimal" value={length} onChange={e => setLength(e.target.value)} maxLength={6} autoComplete="off" /></label>
          <label>Ancho (m)<input inputMode="decimal" value={width} onChange={e => setWidth(e.target.value)} maxLength={6} autoComplete="off" /></label>
          <output aria-live="polite">{area === null ? 'Área: —' : 'Área: ' + number.format(area) + ' m²'}</output>
        </div>
        <fieldset><legend>Marca lo que aplica</legend>
          {factors.map(f => <label key={f}><input type="checkbox" checked={flags.includes(f)} onChange={e => setFlags(prev => e.target.checked ? [...prev, f] : prev.filter(s => s !== f))}/>{f}</label>)}
        </fieldset>
        <p aria-live="polite">{flags.length ? 'Coméntale al técnico los factores que marcaste. Pueden aumentar la capacidad necesaria.' : 'La altura, las ventanas, el aislamiento y el clima también influyen.'} El área por sí sola no confirma que 12,000 BTU/h sean suficientes.</p>
      </div>
    </details>
    <details>
      <summary><SamsungUltraIcon name="shield"/><span><b>Antes de instalar</b><small>Revisa la conexión eléctrica, el espacio y la cotización.</small></span><SamsungUltraIcon name="arrow"/></summary>
      <div className="hisense-guide-body"><ul>
        <li>Confirma una alimentación compatible de <strong>220 V / 60 Hz</strong>.</li>
        <li>Confirma con el instalador el espacio libre para ventilar ambas unidades, la salida de agua y la ruta de tubería.</li>
        <li>Pide el costo de instalación, mano de obra, tuberías, soportes y materiales por separado.</li>
      </ul><p>La entrega gratis en Santo Domingo no implica que la instalación esté incluida.</p></div>
    </details>
  </div>;
}

const specs = [
  ['Capacidad e instalación', [
    ['Enfriamiento', '12,000 BTU/h · solo frío'], ['Alimentación', '220 V / 60 Hz · 1 fase'],
    ...hisenseDimensions.map(d => [d.label, d.width + ' × ' + d.height + ' × ' + d.depth + ' cm']),
    ['Línea máxima / desnivel máximo', '15 m / 5 m'],
  ]],
  ['Funciones y controles', [
    ['Temporizador', 'Encendido y apagado programables (24 h)'], ['Modos', 'Sleep, Smart Sense y Super'],
    ['Filtración', 'Filtro 4 en 1'], ['Otras funciones', 'Reinicio automático y atenuador de luz'],
  ]],
  ['Datos eléctricos y del equipo', [
    ['Potencia de entrada', '1,108 W'], ['Corriente nominal', '4,7 A'], ['Refrigerante', 'R410A'],
    ['Protección', 'Golden Fin'], ['Peso interior / exterior', '8,5 kg / 25 kg'], ['Flujo de aire', '660 m³/h'], ['Extracción de humedad', '1,5 L/h'],
  ]],
] satisfies [string, string[][]][];

export function HisenseUltraDetails({ warranty, onMeasures, specifications }: { specifications: boolean; warranty: number | null; onMeasures: () => void }) {
  return <div className="tv-ultra-lower hisense-ultra-lower">
    {!specifications ? <section className="tv-ultra-story" aria-label="Conoce el Hisense AC122CE">
      <div className="pd-story">
        <div>
          <h3>Antes de instalar tu aire</h3>
          <p>Confirma con tu técnico la alimentación de 220 V / 60 Hz y el espacio para ventilar ambas unidades. Cotiza aparte la mano de obra, las tuberías, los soportes y los materiales.</p>
          <button type="button" className="pd-link" onClick={onMeasures}>Calcular el área de mi habitación <ChevronRight size={17} /></button>
        </div>
        <img loading="lazy" decoding="async" src={media + 'ac122ce-flujo.webp'} alt="Flujo de aire de la unidad interior" />
      </div>
      <div className="pd-story">
        <div>
          <h3>Protección Golden Fin y filtro 4 en 1</h3>
          <p>La unidad interior mueve hasta 660 m³ de aire por hora. La ubicación y los obstáculos afectan su distribución. Para descansar, activa el modo Sleep o programa el apagado con el temporizador de 24 horas.</p>
        </div>
        <img src={media + 'ac122ce-golden-fin.webp'} alt="Recubrimiento anticorrosivo Golden Fin" loading="lazy" decoding="async" />
      </div>
    </section> : <section className="tv-ultra-specs tv-ultra-specs-compact" aria-label="Ficha técnica">
      <div className="tv-ultra-spec-title"><p className="tv-ultra-eyebrow">HISENSE AC122CE</p><h3>Ficha técnica</h3>
        <p>Medidas en orden de ancho, alto y fondo. <a href={hisenseSpecSheet} target="_blank" rel="noopener noreferrer">Consultar la ficha técnica en PDF</a>.</p></div>
      <div className="tv-ultra-spec-groups">
        {specs.map(([title, fields], i) => <details key={title} open={i === 0}>
          <summary>{title}<SamsungUltraIcon name="arrow"/></summary>
          <dl>{fields.map(([field,value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>
          {i === 0 && <button type="button" className="pd-link" onClick={onMeasures}><SamsungUltraIcon name="ruler"/> Ver medidas del equipo</button>}
        </details>)}
        <details><summary>Entrega, pago y garantía<SamsungUltraIcon name="arrow"/></summary>
          <p>Entrega gratis en Santo Domingo. {productPaymentTerms}</p>
          {warranty && <p>Garantía: {warranty} {warranty === 1 ? 'mes' : 'meses'}. Consulta los términos con S-Mart Living.</p>}
        </details>
      </div>
    </section>}
  </div>;
}
