import type { ComponentType, ReactNode } from 'react';

declare const Pulso: ComponentType<{
  onLogout: () => Promise<void>;
  loggingOut: boolean;
  foundation?: { light: boolean; setLight: (light: boolean) => void };
  palette?: ReactNode;
  children?: ReactNode;
}>;
export default Pulso;
