import { catalogOrigin } from '../../../../../src/server/catalog-origin';
import { enhancedContent } from '../../../../../src/data/enhanced';

export const dynamic = 'force-dynamic';
const reply = (value: unknown) => Response.json(value, {
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
// Uses only the existing project publishable key, never a privileged key or a customer session.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key?.startsWith('sb_publishable_') || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    return reply(null);
  try {
    const response = await fetch(new URL('/rest/v1/rpc/storefront_description_v12', catalogOrigin), {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(4500),
      headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ product: id }),
    });
    if (!response.ok) return reply(null);
    return reply(enhancedContent(await response.json()));
  } catch {
    return reply(null);
  }
}
