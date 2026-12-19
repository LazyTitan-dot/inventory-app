import {
  AirVent, Camera, ChevronRight, CircleCheck, Clapperboard, Cpu, PanelsTopLeft,
  Smartphone, Snowflake, Speaker, Tv, Wind, Zap, type LucideIcon,
} from 'lucide-react';

type Highlight = [LucideIcon, string, string];
type Feature = {
  highlights: Highlight[];
  image: string;
  title: string;
  text: string;
  theme: string;
};

export const productFeatures: Record<'tv' | 'ac' | 'phone', Feature> = {
  tv: {
    highlights: [
      [Tv, '4K UHD', '3840 × 2160'],
      [Clapperboard, 'One UI Tizen', 'Smart TV'],
      [Speaker, 'Audio de 20 W', '2 canales'],
      [PanelsTopLeft, '3 HDMI', '1 USB-A'],
    ],
    image: '/story-media/samsung-u8000h/crystal-4k.webp',
    title: 'Procesador Crystal 4K',
    text: 'Más detalle en tus películas y series.',
    theme: 'pd-crystal',
  },
  ac: {
    highlights: [
      [Snowflake, '12,000 BTU/h', 'Solo frío'],
      [Zap, '220 V / 60 Hz', '1 fase'],
      [AirVent, 'Golden Fin', 'Anticorrosión'],
      [Wind, 'Filtro 4 en 1', '660 m³/h'],
    ],
    image: '/story-media/hisense-ac122ce/ac122ce-habitacion.webp',
    title: 'Climatización de 12,000 BTU/h',
    text: 'Solo frío, con Smart Sense y modo Sueño.',
    theme: 'pd-room',
  },
  phone: {
    highlights: [
      [Smartphone, 'OLED de 6.9″', 'Hasta 120 Hz'],
      [Camera, 'Cámara Fusion', '48 MP'],
      [Cpu, 'Chip A20 Pro', '256 GB'],
      [CircleCheck, 'SIM libre', 'Sin restricción'],
    ],
    image: '/story-media/iphone-18-pro-max-burgundy/burgundy-camara.webp',
    title: 'Cámara Fusion de 48 MP',
    text: 'Apertura variable y chip A20 Pro.',
    theme: 'pd-wine',
  },
};

export function FeatureBanner({ feature, onSpecs }: { feature: Feature; onSpecs: () => void }) {
  return <button type="button" className={'pd-banner ' + feature.theme} onClick={onSpecs}>
    <img src={feature.image} alt="" loading="lazy" decoding="async" />
    <span><strong>{feature.title}</strong><span>{feature.text}</span></span>
    <ChevronRight />
  </button>;
}
