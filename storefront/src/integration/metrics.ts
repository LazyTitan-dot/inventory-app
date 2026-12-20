// No payload, search terms, product IDs or customer identifiers.
const events = ['zero_results', 'add_to_cart', 'order_received'] as const;
export type StoreEvent = typeof events[number];

export function recordStoreEvent(event: StoreEvent) {
  try {
    if (typeof window === 'undefined' || !events.includes(event)) return;
    const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (browser.globalPrivacyControl || browser.doNotTrack === '1' || browser.doNotTrack === 'yes') return;

    // Use a fixed first-party path and the default fetch mode. With no-referrer,
    // WebKit can send Origin: null in same-origin mode even for a local POST.
    void fetch('/api/metrics/v1', {
      method: 'POST',
      headers: { 'x-store-event': event },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'error',
      keepalive: true,
    }).catch(() => {});
  } catch { /* Metrics must never block browsing or checkout. */ }
}
