import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import './opening.css';
export const metadata: Metadata = {
  title: 'S-mart Living | Tienda online',
  description: 'Explora el catálogo de tecnología y electrodomésticos de S-mart Living.',
  icons: {
    icon: [{ url: '/icons/official-v1-symbol-32.png', sizes: '32x32', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
