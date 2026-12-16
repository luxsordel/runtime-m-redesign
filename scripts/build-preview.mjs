import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homepage } from '../preview/layout.mjs';
import { proposals, variants } from '../preview/variants.mjs';

const source = '.local/preview-source';
const target = '.local/preview';
const data = JSON.parse(await readFile(source + '/content.json', 'utf8'));
for (let i = 0; i < 3; i++) {
  data.media['studio-' + i] = {width:1600, height:1600, widths:[480,960,1600]};
}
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
await copyFile('preview/ui.js', target + '/ui.js');
const css = await Promise.all(['styles','concepts','precision'].map(name => readFile('preview/'+name+'.css','utf8')));
await writeFile(target + '/styles.css', css.join('\n'));
const index = await readFile('preview/index.html', 'utf8');
const cards = Object.entries(variants).map(([key,v]) => `
  <a class="choice" href="${key}.html" data-key="${key}">
    <img src="covers/${key}.webp" alt="" width="1440" height="900">
    <div><h2><b>${v.letter}</b> ${v.name}</h2><p>${v.summary}</p></div>
  </a>`).join('');
await writeFile(target + '/index.html', index.replace('<!-- choices -->', cards));
for (const variant of Object.keys(proposals)) {
  await writeFile(`${target}/${variant}.html`, homepage(data, variant));
}
console.log('Built local homepages in', target);
