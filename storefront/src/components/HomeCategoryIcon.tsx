import { AirVent, CookingPot, Microwave, Package, Refrigerator, Smartphone, Tv, Utensils, WashingMachine, Wind, type LucideIcon } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  Celulares: Smartphone, Televisores: Tv, Aires: AirVent, Neveras: Refrigerator, Estufa: CookingPot,
  Lavadoras: WashingMachine, Secadoras: Wind, Lavavajillas: Utensils, Microondas: Microwave, Otros: Package,
};

const order = Object.keys(icons);
export const categoryOrder = (name: string) => order.includes(name) ? order.indexOf(name) : order.length;
export function CategoryIcon({ name, size = 21 }: { name: string; size?: number }) {
  const Icon = Object.hasOwn(icons, name) ? icons[name] : Package;
  return <Icon size={size} strokeWidth={1.85} />;
}
