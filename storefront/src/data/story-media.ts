// Editorial images belong to the description, never the gallery or catalog.
type StoryMedia = {
  hero: string;
  alt: string;
  video?: string;
  videoPoster?: string;
  kicker: string;
  title: string;
  theme?: 'burgundy' | 'samsung';
  highlights: { icon: 'air' | 'power' | 'smart' | 'storage' | 'screen' | 'seal'; text: string }[];
  feature: Record<string, string>;
};

const hisense = '/story-media/hisense-ac122ce/';
const burgundy = '/story-media/iphone-18-pro-max-burgundy/';
const storyMedia = new Map<string, StoryMedia>([
  ['e5c0d378-0630-47a0-bbd1-40d93e6afb0a', {
    hero: hisense + 'ac122ce-habitacion.webp',
    alt: 'Mini split Hisense AC122CE en una sala, con ilustración del flujo de aire',
    kicker: 'HISENSE · SERIE CE',
    title: 'Frescura a tu ritmo.',
    highlights: [
      { icon: 'air', text: '12,000 BTU/h de enfriamiento' },
      { icon: 'power', text: 'Alimentación de 220 V' },
      { icon: 'smart', text: 'Función Smart Sense' },
    ],
    feature: {
      'Enfriamiento a tu ritmo': hisense + 'ac122ce-flujo.webp',
      'Protección anticorrosiva Golden Fin': hisense + 'ac122ce-golden-fin.webp',
    },
  }],
  ['98b211d2-5489-4a5d-a229-9d8013ca3dc6', {
    hero: burgundy + 'burgundy-en-estudio.webp',
    video: burgundy + 'burgundy-unboxing.mp4',
    videoPoster: burgundy + 'burgundy-unboxing.webp',
    alt: 'Vistas frontal y trasera del iPhone 18 Pro Max Burgundy sobre un fondo de estudio granate',
    kicker: 'IPHONE 18 PRO MAX',
    title: 'Burgundy, de cerca.',
    theme: 'burgundy',
    highlights: [
      { icon: 'storage', text: '256 GB de almacenamiento' },
      { icon: 'screen', text: 'Pantalla de 6.9 pulgadas' },
      { icon: 'seal', text: 'Nuevo y sellado' },
    ],
    feature: {
      'Una pantalla de 6.9″': burgundy + 'burgundy-pantalla.webp',
      'Cámara Pro Fusion de 48 MP': burgundy + 'burgundy-camara.webp',
    },
  }],
  ['a419c680-0c05-4612-a57b-6ee250e27e81', {
    hero: '/story-media/samsung-u8000h/vision-ai-poster.webp',
    video: '/story-media/samsung-u8000h/vision-ai.mp4',
    alt: 'Video de Samsung: el televisor U8000H muestra tonos verdes y el logotipo Samsung Vision AI.',
    kicker: 'SAMSUNG · SERIE U8000H (2026)',
    title: 'Una pantalla para cada espacio.',
    theme: 'samsung',
    highlights: [
      { icon: 'screen', text: 'Crystal UHD 4K' },
      { icon: 'smart', text: 'One UI Tizen' },
      { icon: 'screen', text: '50″, 55″ y 65″' },
    ],
    feature: {
      'Más detalle con Crystal 4K': '/story-media/samsung-u8000h/crystal-4k.webp',
      'Todo a mano con One UI Tizen': '/story-media/samsung-u8000h/one-ui-tizen.webp',
    },
  }],
]);
export const editorialMediaFor = (id: string | undefined) => id ? storyMedia.get(id) : undefined;
