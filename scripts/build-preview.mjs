import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homepage } from '../preview/layout.mjs';

const source = '.local/preview-source';
const target = '.local/preview';
const data = JSON.parse(await readFile(source + '/content.json', 'utf8'));
await mkdir(target + '/media', { recursive: true });
await mkdir(target + '/covers', { recursive: true });

const media = ['manrope.woff2', 'inter.woff2'];
for (const [key, image] of Object.entries(data.media)) {
  if (!/^[a-z0-9-]+$/.test(key) || !image.widths.every(w => Number.isInteger(w) && w > 0 && w <= image.width)) {
    throw Error('Unexpected image name or dimensions');
  }
  for (const w of image.widths) media.push(`${key}-${w}.webp`);
}
for (const file of media) await copyFile(source + '/media/' + file, target + '/media/' + file);
for (const name of ['styles.css', 'ui.js', 'index.html']) await copyFile('preview/' + name, target + '/' + name);
for (const variant of ['a','b']) {
  await writeFile(`${target}/${variant}.html`, homepage(data, variant));
}
console.log('Built local homepages in', target);
