import { readFile, readdir, writeFile } from 'node:fs/promises';
import { variants } from '../preview/variants.mjs';

// Package the private pages for offline review. Only referenced assets are embedded.
const root = '.local/preview/';
const read = file => readFile(root + file, 'utf8');
const assets = {};
for (const dir of ['media','covers']) {
  for (const file of await readdir(root + dir)) {
    if (!/^[\w-]+\.(webp|woff2)$/.test(file)) continue;
    const type = file.endsWith('.woff2') ? 'font/woff2' : 'image/webp';
    const name = dir + '/' + file;
    assets[name] = 'data:' + type + ';base64,' + (await readFile(root + name)).toString('base64');
  }
}
function inline(name) {
  if (!Object.hasOwn(assets, name)) throw Error('Missing local asset: ' + name);
  return assets[name];
}
const css = (await read('styles.css')).replace(/url\("(media\/[^"]+)"\)/g, (_, file) => 'url("' + inline(file) + '")');
const interactive = await read('ui.js');
const license = await readFile('wp-content/themes/twentytwentyfour/assets/fonts/inter/LICENSE.txt', 'utf8');
const credits = 'Copyright (c) 2018 The Manrope Project Authors\n' + license;
const shell = (await read('index.html'))
  .replace('<link rel="stylesheet" href="styles.css">', '<style>' + css + '</style>')
  .replace(/src="(covers\/[a-e]\.webp)"/g, (_, file) => 'src="' + inline(file) + '"')
  .replace(/href="([a-e])\.html"/g, 'href="#$1"');
const data = {};
for (const variant of Object.keys(variants)) {
  const page = (await read(variant + '.html'))
    .replace(/<link rel="preload"[^>]+>/, '')
    .replace('<link rel="stylesheet" href="styles.css">', '<style id="theme"></style>')
    .replace('<script src="ui.js" defer></script>', '')
    .replace(/\s+srcset="[^"]+" sizes="[^"]+"/g, '')
    .replace(/src="(media\/[^"]+)"/g, (_, file) => {
      inline(file);
      return 'data-file="' + file + '"';
    });
  data[variant] = page;
}
const fileNames = new Set(Object.values(data).flatMap(page =>
  [...page.matchAll(/data-file="([^"]+)"/g)].map(match => match[1])));
const files = Object.fromEntries([...fileNames].map(name => [name, inline(name)]));
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');

const tabs = Object.entries(variants).map(([key,v]) =>
  `<a href="#${key}" data-tab="${key}" aria-label="Вариант ${v.letter} — ${v.name}" title="${v.name}">
    <b>${v.letter}</b><span>${v.name}</span></a>`).join('');
const viewer = (await readFile('preview/viewer.html', 'utf8'))
  .replace('<!-- tabs -->', tabs)
  .replace('/* payload */', () => json({ pages:data, files, ui:interactive }));
const notice = '<pre hidden>' + credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre>';
await writeFile(root + 'compare.html', shell.replace('</body>', () => viewer + notice + '\n</body>'));
console.log('Offline comparison ready.');

const standalone = (await read('f.html'))
  .replace(/<link rel="preload"[^>]+>/, '')
  .replace('<link rel="stylesheet" href="styles.css">', () => '<style>' + css + '</style>')
  .replace('<script src="ui.js" defer></script>', '')
  .replace(/\s+srcset="[^"]+" sizes="[^"]+"/g, '')
  .replace(/src="(media\/[^"]+)"/g, (_, file) => 'src="' + inline(file) + '"')
  .replace('<a href="index.html">Сравнить варианты</a>', '')
  .replace('</body>', () => '<script>' + interactive + '</script>' + notice + '</body>');
await writeFile(root + 'precision.html', standalone);
console.log('Standalone proposal ready.');
