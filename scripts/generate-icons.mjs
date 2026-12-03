// Rasterizes public/icons/ghost.svg to icon-192.png and icon-512.png.
// Run once: node scripts/generate-icons.mjs (outputs are committed).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const dir = fileURLToPath(new URL('../public/icons/', import.meta.url));
const svg = readFileSync(dir + 'ghost.svg');

for (const size of [192, 512]) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(`${dir}icon-${size}.png`, png);
  console.log(`wrote icon-${size}.png`);
}
