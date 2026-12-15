import { readFile, readdir, writeFile } from 'node:fs/promises';

// Package the two private pages for offline review. Only referenced assets are embedded.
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
  .replace(/src="(covers\/[ab]\.webp)"/g, (_, file) => 'src="' + inline(file) + '"')
  .replace(/href="([ab])\.html"/g, 'href="#$1"')
  .replace(/href="covers\/([ab])-mobile\.webp"/g, 'href="#$1-mobile"')
  .replace('Локальный просмотр · Декабрь 2026', 'Дизайн сайта · Предварительный просмотр')
  .replace('Вернуться сюда можно по ссылке внизу каждой страницы.', 'В верхней строке можно сменить вариант и посмотреть, как он выглядит на телефоне.');
const data = {};
for (const variant of ['a','b']) {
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

const viewer = `
<style>
  body.viewing { overflow: hidden; }
  body.viewing main { display: none; }
  .review { position: fixed; inset: 0; display: flex; flex-direction: column; background: #dce5ee; }
  .bar { background: white; border-bottom: 1px solid #ccd7e2; display: flex; justify-content: center;
    align-items: center; gap: 20px; padding: 8px 18px; font-size: 14px; font-weight: 650; }
  .bar a, .bar button { padding: 9px 16px; border-radius: 5px; white-space: nowrap; }
  .bar a:first-child { margin-right: auto; }
  .bar button { margin-left: auto; border: 1px solid #b6c1cc; }
  .bar a[aria-current], .bar button[aria-pressed=true] { background: #0e2a49; color: white; }
  .bar a:hover { text-decoration: underline; text-underline-offset: 3px; }
  .stage { display: grid; place-items: center; flex: 1; min-height: 0; }
  iframe { display: block; width: 100%; height: 100%; border: 0; background: white; }
  .compact iframe { width: min(390px,100%); height: min(844px,100%); box-shadow: 0 8px 35px #0e2a4926; }
  .short { display: none; }
  @media (max-width: 760px) {
    .bar { gap: 5px; font-size: 13px; padding: 7px; }
    .bar a, .bar button { padding: 10px; }
    .short { display: inline; }
    .long { display: none; }
  }
  @media (max-width: 440px) {
    .bar button { display: none; }
    .bar a { padding-inline: 14px; }
  }
</style>
<section hidden class="review" aria-label="Просмотр главной">
  <div class="bar">
    <a href="#compare">← Сравнить</a>
    <a href="#a" data-tab="a" aria-label="Вариант А — Производство">А<span class="long"> · Производство</span></a>
    <a href="#b" data-tab="b" aria-label="Вариант Б — Каталог деталей">Б<span class="long"> · Каталог деталей</span></a>
    <button type="button" aria-pressed="false">Телефон</button>
  </div>
  <div class="stage"><iframe title="Макет главной страницы"></iframe></div>
</section>
<script>
  const pages = ${json(data)};
  const files = ${json(files)};
  const ui = ${json(interactive)};
  const review = document.querySelector('.review');
  const frame = document.querySelector('iframe');
  const mobile = document.querySelector('.bar button');
  const tabs = document.querySelectorAll('[data-tab]');
  const css = document.querySelector('style').textContent;
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    if (!doc?.querySelector('#theme')) return;
    doc.querySelector('#theme').textContent = css;
    for (const img of [...doc.querySelectorAll('[data-file]'), ...doc.querySelector('template').content.querySelectorAll('[data-file]')]) {
      img.src = files[img.dataset.file];
      img.removeAttribute('data-file');
    }
    const script = doc.createElement('script');
    script.textContent = ui;
    doc.body.append(script);
    doc.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link) return;
      const to = link.getAttribute('href');
      if (to === 'index.html') {
        event.preventDefault();
        location.hash = 'compare';
      } else if (to.startsWith('#')) {
        event.preventDefault();
        const section = doc.getElementById(to.slice(1));
        section.scrollIntoView({block: 'start'});
        if (section.id === 'main') section.focus({preventScroll:true});
      }
    });
  });
  function render() {
    const current = /^#(a|b)(-mobile)?$/.exec(location.hash);
    document.body.classList.toggle('viewing', !!current);
    review.hidden = !current;
    if (!current) {
      frame.removeAttribute('srcdoc');
      frame.removeAttribute('data-variant');
      return;
    }
    const [, key, small] = current;
    review.classList.toggle('compact', !!small);
    mobile.setAttribute('aria-pressed', String(!!small));
    mobile.textContent = small ? 'На весь экран' : 'Телефон';
    tabs.forEach(tab => {
      tab.href = '#' + tab.dataset.tab + (small || '');
      if (tab.dataset.tab === key) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    if (frame.dataset.variant !== key) {
      frame.dataset.variant = key;
      frame.srcdoc = pages[key];
    }
  }
  mobile.addEventListener('click', () => {
    location.hash = frame.dataset.variant + (review.classList.contains('compact') ? '' : '-mobile');
  });
  window.addEventListener('hashchange', render);
  render();
</script>`;
const notice = '<pre hidden>' + credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre>';
await writeFile(root + 'compare.html', shell.replace('</body>', () => viewer + notice + '\n</body>'));
console.log('Offline comparison ready.');
