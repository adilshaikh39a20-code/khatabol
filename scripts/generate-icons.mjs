import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const logo = await readFile(path.join(publicDir, 'icon.svg'));
const maskable = await readFile(path.join(publicDir, 'icon-maskable.svg'));
const green = { r: 46, g: 125, b: 50, alpha: 1 };

async function png(source, size, output) {
  await sharp(source, { density: 300 })
    .resize(size, size, { fit: 'contain', background: green })
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, output));
}

await png(logo, 192, 'icon-192x192.png');
await png(logo, 512, 'icon-512x512.png');
await png(maskable, 512, 'icon-512x512-maskable.png');
await png(logo, 180, 'apple-touch-icon.png');
await png(logo, 64, 'favicon.png');

const icoPng = await sharp(logo, { density: 300 })
  .resize(32, 32, { fit: 'contain', background: green })
  .png()
  .toBuffer();
const ico = Buffer.alloc(22 + icoPng.length);
ico.writeUInt16LE(0, 0);
ico.writeUInt16LE(1, 2);
ico.writeUInt16LE(1, 4);
ico.writeUInt8(32, 6);
ico.writeUInt8(32, 7);
ico.writeUInt8(0, 8);
ico.writeUInt8(0, 9);
ico.writeUInt16LE(1, 10);
ico.writeUInt16LE(32, 12);
ico.writeUInt32LE(icoPng.length, 14);
ico.writeUInt32LE(22, 18);
icoPng.copy(ico, 22);
await (await import('node:fs/promises')).writeFile(path.join(publicDir, 'favicon.ico'), ico);
console.log('Generated KhataPro PNG, maskable, Apple touch and favicon icons.');
