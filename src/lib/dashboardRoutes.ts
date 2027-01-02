// The classic dashboard must remain directly reachable even if Pulso fails to load.
export const CLASSIC_HOME = '/?panel=classic';
export const PULSO_HOME = '/pulso';

export function entryBase({ pathname, search }: Location, manageBusiness: boolean) {
  if (/^\/pulso(?:\/|$)/.test(pathname)) return PULSO_HOME;
  if (manageBusiness && pathname === '/' && !new URLSearchParams(search).has('panel')) {
    return null;
  }
  return '/';
}
