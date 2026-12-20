import type { StoreEvent } from '../../../../src/integration/metrics';

const events: Record<StoreEvent, true> = { zero_results: true, add_to_cart: true, order_received: true };
const empty = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const { headers } = request;
  const url = new URL(request.url);
  const event = headers.get('x-store-event');
  const site = headers.get('sec-fetch-site');
  if (headers.get('origin') !== url.origin || (site && site !== 'same-origin')) return empty(403);
  if (headers.get('sec-gpc') === '1' || headers.get('dnt') === '1') return empty(204);
  if (!event || !Object.hasOwn(events, event) || url.search || headers.has('cookie') ||
      headers.has('referer') || headers.has('authorization') || headers.has('content-type') ||
      (headers.has('content-length') && headers.get('content-length') !== '0')) return empty(400);

  // Next can expose an empty POST as a stream. Never buffer or log a payload.
  if (request.body && !(await request.body.getReader().read()).done) return empty(400);
  if (process.env.VERCEL === '1') console.info(JSON.stringify({ storefront_event: event }));
  return empty(204);
}
