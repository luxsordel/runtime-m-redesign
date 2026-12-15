import { blueprint } from './blueprint.mjs';
import { proposals } from './variants.mjs';

const safe = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch]);
const number = i => String(i + 1).padStart(2, '0');

const paths = {
  diagonal: 'M5 19 19 5M6 5h13v13',
  down: 'M12 4v16m7-7-7 7-7-7',
  plus: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M19 5 5 19',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  copy: 'M8 8h12v13H8zM4 16H3V3h12v1',
  menu: 'M2 8h20M2 16h20',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  phone: 'M8 3H4a1 1 0 0 0-1 1c.3 9 8 17 17 17a1 1 0 0 0 1-1v-4l-5-2-2 2c-2-1-5-4-6-6l2-2Z',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  top: 'M12 20V4m-7 7 7-7 7 7'
};
function icon(name) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}

function image(data, key, alt, sizes, className = '', eager = false) {
  const { widths, width, height } = data.media[key];
  const file = w => `media/${key}-${w}.webp`;
  const srcset = widths.map(w => `${file(w)} ${w}w`).join(', ');
  return `<img class="${className}" src="${file(widths.at(-1))}" width="${width}" height="${height}"
    srcset="${srcset}" sizes="${sizes}" alt="${safe(alt)}" decoding="async"
    ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>`;
}

function primary(label = 'Отправить запрос') {
  return `<button type="button" class="action" data-request>${label} ${icon('diagonal')}</button>`;
}

function header(d, dark, concept) {
  const logo = concept ? wordmark(d, concept) :
    image(d, dark ? 'logo-night' : 'logo-day', d.brand, '140px', 'brand', true);
  const links = [['services','Услуги'], ['portfolio','Портфолио'], ['about','О компании'], ['contacts','Контакты']];
  if (!dark && !concept) [links[0], links[1]] = [links[1], links[0]];
  return `<a class="skip" href="#main">К содержанию</a>
    <header class="masthead" id="top">
      <div class="wrap head-row">
        <a class="logo" href="#top" aria-label="${safe(d.brand)} — к началу">${logo}</a>
        <button type="button" class="menu" aria-label="Открыть меню" aria-expanded="false" aria-controls="sections">
          ${icon('menu')}${icon('close')}
        </button>
        <nav id="sections" aria-label="Разделы главной">
          ${links.map(([key,label])=>`<a href="#${key}">${label}</a>`).join('')}
        </nav>
        <div class="header-contact">
          <a class="header-phone" href="tel:${d.phones[0].replace(/[^\d+]/g,'')}">
            ${icon('phone')}<span>${safe(d.phones[0])}</span>
          </a>
          ${dark || concept ? '' : primary('Связаться')}
        </div>
      </div>
    </header>`;
}

function location(d) {
  return `<p class="eyebrow location">${icon('pin')} ${safe(d.city)} <span></span> ${safe(d.since)}</p>`;
}

function darkHero(d) {
  return `<section class="night-hero" aria-label="Производство">
    <div class="hero-photo">
      ${image(d,'cutting','Обработка металлической заготовки фрезой','(max-width: 720px) 920px, 1600px','',true)}
    </div>
    <div class="wrap night-inner">
      <div class="intro">
        ${location(d)}
        <h1>${safe(d.headline)}</h1>
        <p class="lead">${safe(d.lead)}</p>
        <div class="actions">${primary()}<a class="inline-link" href="#portfolio">Примеры работ ${icon('down')}</a></div>
      </div>
      <a class="annotation" href="#services"><span class="target"></span>
        <svg viewBox="0 0 136 52" aria-hidden="true"><path d="M0 0 47 47H136" fill="none" stroke="currentColor"/></svg>
        <span>Фрезерная обработка</span>
      </a>
    </div>
  </section>`;
}

function drawing(d) {
  const product = d.products[0];
  return `<section class="drawing" id="portfolio" aria-label="Портфолио" aria-roledescription="Карусель">
    <div class="sheet">
      <span class="registration" aria-hidden="true"></span><span class="registration" aria-hidden="true"></span>
      <span class="registration" aria-hidden="true"></span><span class="registration" aria-hidden="true"></span>
      <div class="sheet-title eyebrow">Деталь <span data-count>01 / ${number(d.products.length-1)}</span></div>
      <button class="sheet-image" type="button" data-zoom="0" aria-label="Увеличить изображение детали">
        ${image(d,product.photo,product.alt,'(max-width: 720px) 90vw, 46vw','specimen',true)}
        <span class="expand">${icon('expand')}</span>
      </button>
      <div class="plate-controls">
        <div aria-live="polite" aria-atomic="true" class="plate-name">${safe(product.label)}</div>
        <div class="arrows">
          <button type="button" data-step="-1" aria-label="Предыдущая деталь">${icon('prev')}</button>
          <button type="button" data-step="1" aria-label="Следующая деталь">${icon('next')}</button>
        </div>
      </div>
    </div>
    <div class="thumbnails" role="group" aria-label="Выбрать деталь">
      ${d.products.map((p,i)=>`<button type="button" aria-label="${safe(p.label)}" data-select="${i}" aria-pressed="${i===0}">
        ${image(d,p.photo,'','84px')}
      </button>`).join('')}
    </div>
  </section>`;
}

function lightHero(d) {
  const [, ...rest] = d.headline.split(' ');
  return `<div class="wrap light-hero">
    <section class="intro" aria-label="Производство">
      ${location(d)}
      <h1>${safe(rest[0].charAt(0).toUpperCase()+rest[0].slice(1))} <span>${safe(rest.slice(1).join(' '))}</span></h1>
      <p class="lead">${safe(d.offering)}</p>
      <div class="actions">${primary()}<a class="inline-link" href="#services">Услуги ${icon('down')}</a></div>
    </section>
    ${drawing(d)}
  </div>`;
}

function services(d, dark, compact = false) {
  const symbols = [
    'M5 3h14v5H5zM8 8v4l4 4 4-4V8M3 16v5h18v-5M10 19h4',
    'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M8 5l9 5',
    'M14 4a6 6 0 0 0-7 8L2 17l5 5 5-5a6 6 0 0 0 8-7l-4 4-5-5z',
    'M4 3v18h16M8 15l4-4 3 3 6-7m-6 0h6v6'
  ];
  const items = d.services.map((service,i)=>`<article class="service">
      ${dark ? image(d,service.photo,'','(max-width: 600px) 90vw, 25vw','service-photo') : ''}
      <h3><button type="button" data-service="${i}" aria-expanded="false" aria-controls="operation-${i}">
        ${compact ? `<svg class="operation-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[i]}"/></svg>` :
          `<span class="ordinal">${number(i)}</span>`}<span>${compact && i === 3 ? 'Услуги партнёров' : safe(service.title)}</span>
        <span class="reveal">${icon('plus')}</span>
      </button></h3>
      <div id="operation-${i}" class="description" hidden>
        <p>${safe(service.text)}</p>
        ${compact && i === 0 ? '<p class="selection-help">Не знаете, какой способ обработки выбрать? Приложите к письму чертёж в PDF и задайте вопрос о выборе технологии.</p>' : ''}
        <button class="text-button" type="button" data-request>${compact ? 'Запросить расчёт' : 'Отправить запрос'} ${icon('diagonal')}</button>
      </div>
    </article>`).join('');
  return `<section id="services" class="services section"><div class="wrap">
    <div class="section-title"><h2>Услуги</h2>${dark ? '' : '<span class="rule-mark" aria-hidden="true"></span>'}</div>
    <div class="operations">${items}</div>
  </div></section>`;
}

function gallery(d, compact = false) {
  return `<section id="portfolio" class="section gallery"><div class="wrap">
    <div class="section-title"><h2>${compact ? 'Примеры работ' : safe(d.productHeading)}</h2>
      <div class="arrows">
        <button type="button" data-gallery="-1" aria-label="Предыдущие работы">${icon('prev')}</button>
        <button type="button" data-gallery="1" aria-label="Следующие работы">${icon('next')}</button>
      </div>
    </div>
    <div class="works" aria-live="polite">
      ${d.products.map((p,i)=>`<button type="button" data-zoom="${i}" class="work" ${i>2?'hidden':''}>
        ${image(d,p.photo,p.alt,'(max-width: 600px) 85vw, 32vw')}
        <span>${safe(p.label)} ${icon('expand')}</span></button>`).join('')}
    </div>
    ${compact ? `<button type="button" class="text-button gallery-request" data-request>Запросить расчёт ${icon('diagonal')}</button>` : ''}
  </div></section>`;
}

function about(d, concept) {
  const visual = concept === 'poster' ? `<div class="year">${safe(d.since)}</div>` :
    `<div class="workshop">${image(d,'tools','Фрезы и оснастка для обработки деталей','(max-width: 760px) 95vw, 45vw')}</div>`;
  return `<section class="wrap section about" id="about">
    ${visual}
    <div class="story">
      <h2>${safe(d.aboutHeading)}</h2>
      <p>${safe(d.about)}</p><p>${safe(d.projects)}</p>
    </div>
  </section>`;
}

function contactInfo(d) {
  return `<div class="contact-list">
    ${d.phones.map(phone=>`<a href="tel:${phone.replace(/[^\d+]/g,'')}">${safe(phone)}</a>`).join('')}
    <a href="mailto:${safe(d.email)}">${safe(d.email)}</a>
  </div>`;
}

function footer(d, compact) {
  return `<footer id="contacts">
    <div class="wrap">
      <div class="contact-block"><h2>Контакты</h2>${contactInfo(d)}${primary(compact ? 'Запросить расчёт' : undefined)}</div>
      <div class="footer-line">
        <span>© ${safe(d.legal)} · ${safe(d.city)}</span>
        <a href="index.html">Сравнить варианты</a>
        <a href="#top">Наверх ${icon('top')}</a>
      </div>
    </div>
  </footer>`;
}

function dialogs(d, compact) {
  const close = `<button class="dismiss" type="button" aria-label="Закрыть" data-close>${icon('close')}</button>`;
  return `<dialog class="request" aria-labelledby="request-title">
    ${close}
    <h2 id="request-title">${compact ? 'Как запросить расчёт' : 'Отправить запрос'}</h2>
    <p>${compact ? 'Отправьте чертёж на почту по ссылке ниже. Если есть 3D-модель, приложите её к письму.' : safe(d.request)}</p>
    <p class="file-note">${safe(d.file)}</p>
    ${contactInfo(d)}
    <button class="copy" type="button" data-copy="${safe(d.email)}">${icon('copy')} Скопировать почту</button>
    <span role="status" class="copy-status"></span>
    <p class="note">Локальный макет. Форма отключена. Ссылки открывают приложение телефона или почты.</p>
  </dialog>
  <dialog class="lightbox" aria-labelledby="picture-title">
    ${close}
    <div class="picture"></div>
    <div class="image-footer">
      <div><span class="eyebrow" data-count></span><h2 id="picture-title" aria-live="polite"></h2></div>
      <div class="arrows">
        <button type="button" data-step="-1" aria-label="Предыдущая деталь">${icon('prev')}</button>
        <button type="button" data-step="1" aria-label="Следующая деталь">${icon('next')}</button>
      </div>
    </div>
  </dialog>
  <template id="product-images">
    ${d.products.map(p=>`<figure><figcaption>${safe(p.label)}</figcaption>${image(d,p.photo,p.alt,'(max-width: 720px) 90vw, 720px')}</figure>`).join('')}
  </template>`;
}

function wordmark(d, concept) {
  const marks = {
    studio: 'M1 34 15 3h8L9 34zm12 0L27 3h10L23 34zm17-12 8 12H27l-2-4z',
    poster: 'M0 0h36v36H0zM8 28h6v-8h8l6-6V8H8z',
    plan: 'M18 0 35 9.5V28L18 37 1 28V9.5zm0 6L7 12l11 6 11-6zm-12 11v8l9 5v-8zm24 0-9 5v8l9-5z',
    precision: 'M2 3h23a11 11 0 0 1 3 21l9 11H26L12 17h13a3 3 0 0 0 0-6H2zm0 12 8 10v10H2z'
  };
  return `<span class="wordmark"><svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
    <path d="${marks[concept]}" fill-rule="evenodd" fill="currentColor"/></svg>${safe(d.brand)}</span>`;
}

function studio(d) {
  const angles = ['В перспективе', 'Сверху', 'Сбоку'];
  return `<section class="showroom" aria-label="Обработка на станках с ЧПУ">
    <div class="wrap studio-layout">
      <div class="intro">
        <p class="tech"><i></i>${safe(d.city)} &nbsp; / &nbsp; ${safe(d.since)}</p>
        <h1>Точная<br>обработка<br>металла<span>.</span></h1>
        <p class="lead">Фрезерные и токарные работы<br>на станках с ЧПУ под заказ</p>
        <div class="actions">${primary('Запросить расчёт')}<a class="inline-link" href="#portfolio">Наши работы ${icon('down')}</a></div>
      </div>
      <figure class="turntable">
        <div class="render">
          ${angles.map((name,i)=>`<div data-angle-view="${i}" ${i ? 'hidden' : ''}>
            ${image(d,'studio-'+i,'Студийная модель фланца. '+name,'(max-width: 720px) 95vw, 55vw','',!i)}
          </div>`).join('')}
        </div>
        <figcaption><span class="tech">Фланец <span>/ 3D-модель</span></span>
          <div class="angle-picks" role="group" aria-label="Ракурс модели">
            ${angles.map((name,i)=>`<button type="button" data-angle="${i}" aria-pressed="${!i}" aria-label="${name}" title="${name}">
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                ${['<path d="M14 2 25 8v12l-11 6L3 20V8zM3 8l11 6 11-6M14 14v12"/>',
                  '<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="5"/>',
                  '<path d="M3 12h22v8H3zM8 12V8h12v4M3 17h22"/>'][i]}
              </svg></button>`).join('')}
          </div>
        </figcaption>
      </figure>
    </div>
  </section>`;
}

function poster(d) {
  const slides = [['tools','Фрезы и оснастка'],['cutting','Обработка заготовки']];
  return `<section class="wrap poster-layout" aria-label="Производство">
    <div class="folio tech"><span>${safe(d.city)} · ${safe(d.since)}</span><a href="#portfolio">Портфолио ${icon('diagonal')}</a></div>
    <h1>Металлообработка</h1>
    <div class="press">
      <figure class="film">
        ${slides.map(([key,label],i)=>`<div data-shot-view="${i}" ${i?'hidden':''}>
          ${image(d,key,label,'(max-width: 720px) 95vw, 64vw','',!i)}
        </div>`).join('')}
        <figcaption class="tech">
          ${slides.map(([,label],i)=>`<button type="button" data-shot="${i}" aria-label="${number(i)} · ${label}" aria-pressed="${!i}">${number(i)}</button>`).join('')}
        </figcaption>
      </figure>
      <div class="intro">
        <svg class="slashes" viewBox="0 0 98 32" width="98" height="32" fill="currentColor" aria-hidden="true">
          <path d="M0 32 19 0h20L20 32zm29 0L48 0h20L49 32zm29 0L77 0h20L78 32z"/></svg>
        <h2>На станках<br>с ЧПУ</h2>
        <p class="lead">Фрезерная и токарная обработка.<br>Изготовление деталей на заказ.</p>
        ${primary('Отправить чертёж')}
      </div>
    </div>
  </section>`;
}

function plan(d) {
  return `<section class="drafting" aria-label="Изготовление деталей">
    <div class="plan-content wrap">
      <div class="intro">
        <p class="tech">${safe(d.city)} &nbsp; / &nbsp; ${safe(d.since)}</p>
        <h1>Детали <br>по вашим<br><span>чертежам</span></h1>
        <p class="lead">Металлообработка на станках с ЧПУ и инжиниринговые услуги</p>
        ${primary('Обсудить заказ')}
        <a class="inline-link" href="#portfolio">Посмотреть работы ${icon('down')}</a>
      </div>
      <figure class="blueprint">
        <figcaption class="tech"><span>Фрезерованный корпус</span><span>Иллюстрация &nbsp; / &nbsp; 01</span></figcaption>
        <div class="diagram">${blueprint()}</div>
        <div class="plan-controls"><span class="axis tech" aria-hidden="true">X &nbsp; Y &nbsp; Z</span>
          <button type="button" data-assemble>${icon('plus')} <span>Собрать узел</span></button>
        </div>
      </figure>
    </div>
  </section>`;
}

function precision(d) {
  return `<section class="machining" aria-label="Производство">
    <div class="wrap bench">
      <div class="intro">
        ${location(d)}
        <h1>Изготовление деталей<br>по вашим чертежам</h1>
        <p class="lead">Фрезерная и токарная обработка металлов и полимеров на станках с ЧПУ.</p>
        <div class="actions">${primary('Запросить расчёт')}<a class="inline-link" href="#portfolio">Примеры работ ${icon('down')}</a></div>
      </div>
      <figure class="process">
        ${image(d,'cutting','Обработка металлической заготовки фрезой','(max-width: 720px) 100vw, 560px','',true)}
        <figcaption>Фрезерная обработка</figcaption>
      </figure>
    </div>
  </section>
  <div class="wrap capabilities">${services(d,false,true)}${gallery(d,true)}</div>`;
}

export function homepage(d, variant) {
  const dark = variant === 'a';
  const { letter, concept } = proposals[variant];
  const hero = { a:darkHero, b:lightHero, c:studio, d:poster, e:plan, f:precision }[variant];
  const font = dark ? 'manrope' : 'inter';
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta name="referrer" content="no-referrer">
  <meta name="color-scheme" content="light">
  <title>${safe(d.headline)} — ${safe(d.brand)} · ${letter}</title>
  <link rel="icon" href="data:,">
  <link rel="preload" href="media/${font}.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="styles.css">
  <script src="ui.js" defer></script>
</head>
<body class="${concept ? 'concept '+concept : dark?'night':'day'}">
  ${header(d,dark,concept)}
  <main id="main" tabindex="-1">
    ${hero(d)}
    ${variant === 'd' ? gallery(d) : ''}
    ${variant === 'f' ? '' : services(d,dark || variant === 'e')}
    ${['a','c','e'].includes(variant) ? gallery(d) : ''}
    ${about(d,concept)}
  </main>
  ${footer(d,variant === 'f')}
  ${dialogs(d,variant === 'f')}
</body>
</html>
`;
}
