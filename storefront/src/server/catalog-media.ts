import sharp from 'sharp';

// The caller has already requested the original through the publication gate.
// Never use an independent thumbnail store, CDN cache or public storage URL.
export async function catalogMedia(upstream: Response, width: number | undefined, headers: Record<string, string>) {
  const mime = upstream.headers.get('Content-Type')?.split(';')[0];
  if (upstream.status !== 200 || !mime || !['image/png', 'image/jpeg', 'image/webp'].includes(mime) || !upstream.body)
    throw Error('Medio inválido');
  if (!width) return new Response(upstream.body, { headers: { ...headers, 'Content-Type': mime } });
  const bytes = await sharp(await upstream.arrayBuffer())
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { ...headers, 'Content-Type': 'image/webp' } });
}
