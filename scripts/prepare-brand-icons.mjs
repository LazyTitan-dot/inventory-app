/** S-Mart Living Brand Kit V1.0 — immutable, approved original PNGs.
 * Copy exact full-logo assets to old icon routes for cached manifests.
 * Never redraw, crop, or regenerate the artwork.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const icons = resolve(root, 'public/icons');
const signature = Buffer.from([137,80,78,71,13,10,26,10]);

for (const size of [180,192,512]) {
  const image = readFileSync(resolve(icons,'official-v1-full-' + size + '.png'));
  if (!image.subarray(0,8).equals(signature) ||
      image.readUInt32BE(16) !== size ||
      image.readUInt32BE(20) !== size) {
    throw new Error('Invalid official Brand Kit full-logo icon (' + size + 'px).');
  }
  mkdirSync(icons,{recursive:true});
  for (const version of [3,4]) {
    writeFileSync(resolve(icons,'s-mart-living-v' + version + '-' + size + '.png'),image);
  }
}
