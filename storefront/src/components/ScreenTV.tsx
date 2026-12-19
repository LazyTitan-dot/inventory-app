import type { ReactNode } from 'react';

// This clip follows the frame and feet of the approved Samsung U8000H photo.
// Use it inside a centered size container and leave gallery photos uncropped.
export const crystalFront = '/api/catalog/v1/media/45ac9007-7d00-d909-905e-cec5b48ffb1a';
const screenStyles = `
.screenTV {
  position: relative;
  aspect-ratio: 1184/724;
  width: 100%;
  max-width: 162cqh;
  display: block;
}
.screenTV > img {
  position: absolute;
  left: -7.77%;
  top: -25.41%;
  width: 115.54%;
  max-width: none;
  /* Give lazy images an observable box before the source is assigned. */
  height: 151.105%;
  display: block;
  clip-path: polygon(
    6.725% 16.819%,
    93.275% 16.819%,
    93.275% 78.793%,
    82.164% 78.793%,
    82.164% 80.439%,
    83.26% 82.267%,
    83.26% 82.998%,
    82.602% 82.998%,
    80.556% 80.713%,
    80.556% 79.616%,
    81.433% 78.793%,
    18.64% 78.793%,
    19.664% 79.707%,
    19.664% 80.53%,
    17.617% 82.998%,
    16.886% 82.998%,
    16.886% 82.267%,
    17.982% 80.347%,
    17.982% 78.793%,
    6.725% 78.793%
  );
}
`;

export function ScreenTV({ children }: { children: ReactNode }) {
  return (
    <span className="screenTV">
      <style>{screenStyles}</style>
      {children}
    </span>
  );
}
