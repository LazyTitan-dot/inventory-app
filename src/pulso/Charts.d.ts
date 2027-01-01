import type { ComponentType } from 'react';

export const Ring: ComponentType<{
  stock?: boolean;
  segments: { label: string; color: string; value: number }[];
  total: number;
  onSelect: (index: number) => void;
  selectedIndex?: number;
}>;
