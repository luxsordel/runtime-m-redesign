import { blueprint } from '../blueprint.mjs';
import { logo, icon, lineArt, drawing } from './graphics.mjs';

export const designs = [
  ['Кобальт', 'Светлый фон, синий акцент и объёмная деталь с выбором ракурса.', '#154cd5'],
  ['Шпиндель', 'Тёмный цех и токарная обработка в 3D при прокрутке страницы.', '#c0ed49'],
  ['Картотека', 'Боковое меню и каталог из шести деталей на первом экране.', '#00796d'],
  ['Латунь', 'Тёплый металл, книжный шрифт и тонкие линии между услугами.', '#91431f'],
  ['Сборка', 'Синий чертёжный лист. Корпус можно собрать и разобрать.', '#1649b7'],
  ['Искра', 'Красный блок с запросом цены и панорама фрезерной обработки.', '#cf301e'],
  ['Рельеф', 'Ритм металлических рёбер, хвойный зелёный и крупный план фактуры.', '#005f50'],
  ['Зацепление', 'Трёхмерная шестерня слева, световые акценты на тёмном фоне.', '#9881ee'],
  ['Цех', 'Выбор операции по фотографии и три работы из цеха.', '#efac19'],
  ['Спецификация', 'Компоновка технического паспорта с переключением чертежа и модели.', '#df501c']
];
export const num = n=>String(n).padStart(2,'0');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const img = (file,alt='',cls='') => `<img class="${cls}" src="media/${file}.webp" alt="${esc(alt)}">`;
const request = (cls='cta', text='Запросить расчёт') =>
  `<button type="button" class="${cls}" data-request>${text} ${icon('up')}</button>`;
const jump = `<a class="jump" href="#portfolio">Примеры работ ${icon('down')}</a>`;
const phone = tel => `<a href="tel:${tel.replace(/[^+0-9]/g,'')}">${esc(tel)}</a>`;
const email = d => `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`;
const contact = d => `<div class="channels">${d.phones.map(phone).join('')}${email(d)}</div>`;

function header(d,n) {
  const links = [['services','Услуги'],['portfolio','Примеры работ'],['about','О компании'],['contacts','Контакты']];
  if(n===3) [links[0],links[1]]=[links[1],links[0]];
  return `<a class="skip" href="#main">К содержанию</a>
    <header id="top"><div class="bound bar">
      <a class="brand" href="#top" aria-label="${esc(d.brand)} — к началу">${logo(n)}<span>${esc(d.brand)}</span></a>
      <button class="menu" aria-label="Открыть меню" aria-expanded="false" aria-controls="sections">${icon('menu')}${icon('close')}</button>
      <nav id="sections" aria-label="Разделы">${links.map(([key,label])=>`<a href="#${key}">${label}${n===3?icon('arrow'):''}</a>`).join('')}</nav>
      <div class="phone">${phone(d.phones[0])}</div>
    </div></header>`;
}
const address = d => `<div class="kicker">${icon('pin')}${esc(d.city)} <i></i> ${esc(d.since)}</div>`;
const headline = 'Металлообработка <span>на станках с ЧПУ</span>';
const summary = 'Фрезерная и токарная обработка деталей по вашим чертежам.';
function intro(d, title=headline, body=summary, more=true) {
  return `<div class="intro">${address(d)}<h1>${title}</h1><p>${body}</p>
    <div class="actions">${request()}${more?jump:''}</div></div>`;
}
function turntable(gear=false) {
  const name = gear?'Шестерня':'Фланец';
  const labels = ['В перспективе','Вид сверху','Вид сбоку'];
  return `<figure class="turntable"><div class="renders">
    ${labels.map((label,i)=>`<div data-view="${i}" ${i?'hidden':''}>${img((gear?'gear-':'studio-')+i+(gear?'-1200':'-960'),name+'. '+label)}</div>`).join('')}
    </div><figcaption><span>${name} / 3D-модель</span>
      <span class="angles" role="group" aria-label="Ракурс">${labels.map((label,i)=>`<button aria-pressed="${!i}" aria-label="${label}" title="${label}" data-angle="${i}">${icon(['cube','top','side'][i])}</button>`).join('')}</span>
    </figcaption></figure>`;
}
const scene = (key,caption) => `<figure class="scene">${img('theme-'+key)}<figcaption>${caption} · Иллюстрация</figcaption></figure>`;

function services(d,n) {
  const names = ['Фрезерная и токарная обработка','Инжиниринг','Сварка и слесарные работы','Услуги партнёров'];
  const photos = ['milling-420','cad-420','workshop-unit','theme-laser'];
  return `<section id="services" aria-labelledby="service-title"><h2 id="service-title">Услуги</h2>
    <div class="operations">${d.services.map((s,i)=>`<article>
    <h3><button data-service="${i}" aria-controls="detail-${i}" aria-expanded="false">
      ${n===9?img(photos[i]):''}
      ${[1,3,5,7,8].includes(n)?lineArt(i):`<small>${num(i+1)}</small>`}
      <span>${names[i]}</span>${icon('plus')}
    </button></h3>
    <div class="detail" hidden id="detail-${i}"><p>${i===2?'Сварка металлических деталей. ':''}${esc(s.text)}</p>${request('action-link')}</div>
    </article>`).join('')}</div>
    </section>`;
}

function portfolio(d,n) {
  const group = [2,3,7,10].includes(n)?6:3;
  return `<section id="portfolio" aria-labelledby="work-title">
    <div class="cap"><h2 id="work-title">Примеры работ</h2>
      <div class="pager"><span aria-live="polite"></span>
        <button data-dir="-1" aria-label="Предыдущие примеры">${icon('back')}</button>
        <button data-dir="1" aria-label="Следующие примеры">${icon('arrow')}</button>
      </div>
    </div>
    <div class="works" data-size="${group}">${d.products.map((item,i)=>`<button class="work" data-zoom="${i}">
      ${img(item.photo+'-960',item.alt)}<span>${esc(item.label)}</span>${icon('zoom')}
    </button>`).join('')}</div>
    ${request('action-link after-works')}
    </section>`;
}

function archive(d) {
  return `<section class="bound archive" id="workshop">
    <div class="cap"><h2>Сварочные работы</h2><span>Фотографии из цеха</span></div>
    <div class="shots">${d.archive.map(([key,title,alt])=>`<button class="shot" data-shot>
      ${img('workshop-'+key,alt)}<span>${esc(title)}</span>${icon('zoom')}</button>`).join('')}</div>
  </section>`;
}

function turning() {
  return `<section class="bound machining" id="turning" aria-labelledby="turn-title">
    <div><h2 id="turn-title">Как точат деталь</h2>
      <p>Прокрутите страницу или передвиньте ползунок. Резец снимает металл с вращающейся заготовки, формируя ступени вала.</p>
      <p class="note">Условная 3D-схема токарной обработки</p>
      <label for="progress"><span id="phase">Заготовка</span><output for="progress" id="percent" aria-hidden="true">0 %</output></label>
      <input id="progress" type="range" min="0" max="40" step="1" value="0" aria-label="Ход токарной обработки">
      <button class="action-link" data-play>Показать обработку ${icon('arrow')}</button>
    </div>
    <figure class="frame-stack" role="img" aria-label="В патроне вращается цилиндрическая заготовка. Резец движется вдоль неё и снимает стружку. В результате получается ступенчатый вал.">
      ${Array.from({length:41},(_,i)=>img('stroke-'+num(i),'',i?'frame':'frame current')).join('')}
    </figure>
  </section>`;
}

function composition(d,n) {
  const service = services(d,n), work = portfolio(d,n);
  const combo = `<div class="bound combo">${service}${work}</div>`;
  const hero = content=>`<div class="hero"><div class="bound stage">${content}</div></div>`;
  const strip = (title,lead) => `<div class="bound strip"><div>${address(d)}<h1>${title}</h1></div>
    <p>${lead}</p><div class="strip-actions">${request()}${n!==3?jump:''}</div></div>`;
  switch(n) {
    case 1:
      return hero(intro(d)+turntable())+combo;
    case 2:
      return `<div class="hero">${scene('turn','Токарная обработка')}
        <div class="bound stage">${intro(d,'Обработка металла <span>на станках с ЧПУ</span>')}
          <a class="motion-link" href="#turning">Точение в 3D ${icon('down')}</a></div></div>`+combo+turning();
    case 3:
      return strip('Детали на заказ','Фрезерная и токарная обработка на станках с ЧПУ по вашим чертежам.')+
        `<div class="bound combo">${work}${service}</div>`;
    case 4:
      return hero(intro(d,'Детали из металла <span>по вашим чертежам</span>','Фрезерная и токарная обработка на станках с ЧПУ.')+
        scene('brass','Латунные втулки'))+combo;
    case 5:
      return hero(intro(d,'Изготовление деталей <span>по чертежам</span>','Металлообработка на станках с ЧПУ и разработка конструкторской документации.')+
        `<figure class="assembly-view">${blueprint()}<figcaption><span>Корпус / Схема</span><button data-assemble>Собрать корпус ${icon('down')}</button></figcaption></figure>`)+combo;
    case 6:
      return `<div class="bound spark">${intro(d,headline,'Фрезерные и токарные работы на заказ.')}
        <figure class="scene">${img('cutting-1600')}<figcaption>Фрезерная обработка · Иллюстрация</figcaption></figure></div>`+combo;
    case 7:
      return strip(headline,summary)+`<div class="bound relief">${scene('fins','Поверхность детали')}${service}</div>
        <div class="bound combo">${work}</div>`;
    case 8:
      return hero(turntable(true)+intro(d,'Изготовление деталей <span>на станках с ЧПУ</span>',summary))+combo;
    case 9:
      return strip(headline,'Изготавливаем детали на заказ по вашим чертежам.')+
        combo;
    case 10:
      return `<div class="bound spec">
        <div class="info">${intro(d,headline,summary)}${service}</div>
        <figure class="specimen"><div class="sheet-label">Фланец <span>01 / 02</span></div>
          <div class="diagram">${drawing()}${img('studio-0-960','Объёмная модель фланца','solid')}</div>
          <figcaption><span>Условная схема</span><div class="angles" role="group" aria-label="Отображение детали">
          <button data-plan="0" aria-pressed="true">Чертёж</button><button data-plan="1" aria-pressed="false">3D</button></div></figcaption>
        </figure></div><div class="bound combo">${work}</div>`;
  }
}
function end(d,n,includeArchive=true) {
  const close=`<button class="close" aria-label="Закрыть" data-close>${icon('close')}</button>`;
  return `${includeArchive?archive(d):''}<section class="bound story" id="about">
      <div><h2>О компании</h2><p>${esc(d.about)}</p></div>
      <div class="equipment"><h2>Оборудование</h2><dl>${d.machines.map(([task,model])=>
        `<div><dt>${esc(task)}</dt><dd>${esc(model)}</dd></div>`).join('')}</dl></div>
    </section></main>
    <footer id="contacts"><div class="bound">
      <div class="foot"><h2>Контакты</h2>${contact(d)}${request()}</div>
      <div class="last"><span>© ${esc(d.legal)} · ${esc(d.city)}</span><a href="#top">Наверх ↑</a></div>
    </div></footer>
    <dialog id="quote" aria-labelledby="quote-title">${close}<h2 id="quote-title">Как запросить расчёт</h2>
      <p>Прикрепите к письму чертёж в PDF и, если есть, 3D-модель. Укажите количество деталей и материал, если он не указан на чертеже. Если сомневаетесь в выборе технологии, опишите задачу в письме.</p>
      <p class="subject"></p>
      <div class="email">${email(d)}<button data-copy>Скопировать адрес</button></div>
      <a class="cta compose" href="mailto:${esc(d.email)}">Открыть почту ${icon('up')}</a>
      <p role="status" class="status"></p><p class="muted">Это макет. Письмо откроется в почтовой программе. Отправка останется за вами.</p>
    </dialog>
    <dialog id="zoom" aria-labelledby="zoom-title">${close}<h2 id="zoom-title" aria-live="polite" aria-atomic="true"></h2>
      <img alt=""><div class="zoom-actions"><button data-step="-1" aria-label="Предыдущая деталь">${icon('back')}</button>
        ${request()}<button data-step="1" aria-label="Следующая деталь">${icon('arrow')}</button></div>
    </dialog>`;
}

export function page(d,n) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(d.brand)} · ${designs[n-1][0]}</title><style>/* theme */</style></head>
    <body class="v${n}">${header(d,n)}<main id="main">${composition(d,n)}${end(d,n)}
    <script>/* events */</script></body></html>`;
}

export { esc, img, request, jump, header, address, services, portfolio, archive, end, turntable };
