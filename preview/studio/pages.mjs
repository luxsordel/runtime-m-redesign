import { esc, img, request, jump, header, address, services, portfolio, archive, end, turntable, num } from '../collection/pages.mjs';
import { icon, drawing, lineArt } from '../collection/graphics.mjs';
import { blueprint } from '../blueprint.mjs';

export const designs=[
  ['Сечение','Сдвиньте границу между чертежом и металлом. Под ней — каталог операций.'],
  ['Станок','Прокрутите страницу. Фреза пройдёт по контуру, а в заготовке появится паз.'],
  ['Фонд деталей','Выберите форму в каталоге и рассмотрите нужную деталь крупно.'],
  ['Материал','Полистайте развороты о металле и обработке, как в промышленном журнале.'],
  ['Конструктор','Разберите корпус на части и рассмотрите каждый элемент отдельно.'],
  ['Линия','Раздвигайте панели цеха и сравнивайте направления работ.'],
  ['С чего начать','Выберите, что у вас есть — чертёж, модель или задача для инженера.'],
  ['Механика','Поворачивайте шестерню и меняйте ракурс в тёмной студии.'],
  ['Из цеха','Листайте фотографии сварочных работ из архива компании.'],
  ['Маршрут','Откройте этапы работы с чертежом и соберите список для запроса.']
];
const txt=['Фрезерная и токарная обработка','Инжиниринг','Сварка и слесарные работы','Услуги партнёров'];
const desc=['Изготавливаем детали по чертежам на станках с ЧПУ.','Разрабатываем конструкторскую документацию и создаём 3D-модели.','Сварка, сверление, нарезание резьбы, подгонка и сборка.','Лазерная резка, шлифовка, термообработка и нанесение покрытий.'];
const link=(anchor,text)=>`<a class="jump" href="#${anchor}">${text} ${icon('down')}</a>`;
const tag=s=>`<div class="tag">${s}</div>`;
const title='Металлообработка на станках с ЧПУ';
const arrows=()=>`<div class="switch"><button data-shift="-1" aria-label="Назад">${icon('back')}</button><button data-shift="1" aria-label="Дальше">${icon('arrow')}</button></div>`;
const wraps=(s,cls='')=>`<div class="bound block ${cls}">${s}</div>`;
const action=()=>`<div class="actions">${request()}${jump}</div>`;
const group=(d,n)=>wraps(services(d,n)+portfolio(d,n),'duo');
const product=d=>wraps(portfolio(d,3),'stock');
const svc=(d,n)=>wraps(services(d,n),'list');
const processLink=link('cnc','Фрезерование в 3D');
function mill(n,d) {
  const opening=n===2;
  const labels=['Заготовка','Погружение','Контур','Готовый паз'];
  return `<section class="mill mill-${n}" id="cnc">
    <div class="mill-inner bound">
      <div class="control">
        ${opening?tag('Минск · С 2013 года')+'<h1>Фрезерная и токарная обработка на ЧПУ</h1>':tag('Интерактивная 3D-схема')+'<h2>Как фреза выбирает паз</h2>'}
        <p>Прокрутите страницу, чтобы провести фрезу по контуру. Заготовка закреплена на столе станка.</p>
        <div class="stops">${labels.map((l,i)=>`<button data-stop="${[0,4,30,56][i]}"><b>${num(i+1)}</b>${l}</button>`).join('')}</div>
        ${opening?action():link('contacts','Обсудить деталь')}
      </div>
      <div class="monitor">
        <div class="readout"><span>ЧПУ &nbsp; / &nbsp; 3D-схема</span><strong data-phase>Заготовка</strong><output>0 %</output></div>
        <div class="film">${Array.from({length:57},(_,i)=>img('mill-'+num(i),'',i?'still':'still live')).join('')}</div>
        <div class="scrub"><button data-run>Смотреть</button><input type="range" min="0" max="56" value="0" aria-label="Этап фрезерования"><button data-back aria-label="К началу обработки">↺</button></div>
      </div>
      ${opening?`<div class="examples"><a class="jump" href="#portfolio">Из портфолио ${icon('down')}</a>
        ${d.products.slice(0,3).map((part,i)=>`<button data-example="${i}">${img(part.photo+'-960')}<span>${esc(part.label)}</span>${icon('zoom')}</button>`).join('')}</div>`:''}
    </div>
  </section>`;
}
function wipe(d) {
  return `<section class="split bound">
    <div class="headline">${address(d)}<h1>От чертежа <br>до детали</h1><p>Фрезерная и токарная обработка на станках с ЧПУ по вашему заказу.</p>${action()}</div>
    <div class="wipe"><div class="blue">${drawing()}</div><div class="silver">${img('studio-1-960','Фланец, вид сверху')}</div>
    <div class="edge"><b>↔</b></div><input type="range" min="0" max="100" value="47" aria-label="Доля чертежа и 3D-модели">
    <span>Чертёж</span><span>3D-модель</span></div></section>`;
}
function catalog(d) {
  return wraps(`<div class="catalog-title"><div>${address(d)}<h1>Детали на заказ</h1></div><p>${title}. Выберите пример, близкий к вашей задаче.</p>${request()}</div>
    <div class="filters" role="group" aria-label="Форма детали">${['Все детали','Корпуса','Пластины','Комплекты'].map((l,i)=>`<button data-filter-part="${i}" aria-pressed="${i===0}">${l}</button>`).join('')}${processLink}</div>
    ${portfolio(d,3)}`,'catalog');
}
function editorial(d) {
  const slides=[['theme-brass','Латунные втулки','Токарная обработка'],['theme-fins','Фактура металла','Фрезерная обработка'],['theme-turn','Снятие стружки','Обработка на станке']];
  return wraps(`<div class="edition"><div>${address(d)}<h1>Детали из металла<br><em>по вашим чертежам</em></h1></div><div><p>Фрезерная и токарная обработка на станках с ЧПУ.</p>${action()}</div></div>
    <div class="magazine deck">${slides.map(([k,a,l],i)=>`<figure data-slide ${i?'hidden':''}>${img(k,a)}<figcaption><small>0${i+1} / 03</small><h2>${l}</h2><p>${a} · Иллюстрация</p></figcaption></figure>`).join('')}${arrows()}</div>`,'editorial');
}
function exploded(d) {
  return wraps(`<div class="draft"><div>${address(d)}<h1>Детали и узлы на заказ</h1><p>От 3D-модели до обработки на станках с ЧПУ.</p></div>${request()}</div>
    <div class="drawing-board"><aside>${tag('Состав узла')}${['Весь корпус','Крышка','Крепёж','Основание'].map((l,i)=>`<button data-layer="${i}" aria-pressed="${!i}">${num(i+1)} &nbsp; ${l}</button>`).join('')}</aside>
      <figure class="assembly-view">${blueprint()}<figcaption>Схема корпуса <button data-assemble>Собрать корпус ${icon('down')}</button></figcaption></figure>
      <div class="explain"><div>${lineArt(1)}<h2 data-piece>Сборочная схема</h2><p data-info>Выберите часть корпуса или соберите его целиком.</p></div>${processLink}${jump}</div>
    </div>`,'blueprint');
}
function shutters(d) {
  return wraps(`<div class="flex-title"><h1>${title}</h1>${address(d)}${action()}</div>
    <section id="services" class="shutters">${['cutting-1600','cad-420','workshop-unit','theme-laser'].map((key,i)=>`<article class="shutter ${!i?'open':''}">
      ${img(key)}<button data-shutter="${i}" aria-expanded="${!i}"><small>0${i+1}</small><span>${txt[i]}</span>${icon('plus')}</button>
      <div class="reveal"><p>${desc[i]}</p>${request('action-link','Обсудить задачу')}</div></article>`).join('')}</section>
      <div class="under">${processLink}<span>Изображения процессов иллюстративные</span></div>`,'panels');
}
function brief(d) {
  return wraps(`<div class="brief-grid"><div>${address(d)}<h1>Что нужно изготовить?</h1><p>${title}. Выберите, с чего начнём.</p>
    <div class="choices">${['У меня есть чертёж','Есть 3D-модель','Нужна разработка детали'].map((l,i)=>`<button data-brief="${i}" aria-pressed="${!i}">${lineArt([0,1,2][i])}${l}${icon('arrow')}</button>`).join('')}</div></div>
    <div class="response"><div class="answer-art">${drawing()}${img('studio-0-960','3D-модель фланца')}${blueprint()}</div>
    <h2 data-answer>Пришлите чертёж в PDF</h2><p data-help>Укажите количество деталей и материал. Приложите 3D-модель, если она есть.</p>${action()}</div></div>`,'brief');
}
function orbit(d) {
  return wraps(`<div class="orbit"><div class="orbit-intro">${address(d)}<h1>Механика<br>в деталях</h1><p>Фрезерная и токарная обработка на станках с ЧПУ.</p>${action()}</div>
    ${turntable(true)}
    <div class="dial"><div class="scale-ticks"></div>${tag('Поворот модели')}<output>0°</output><input aria-label="Поворот шестерни" type="range" min="-180" max="180" value="0"><button data-reset>Исходный вид ↺</button>${processLink}</div></div>`,'showcase');
}
function reportage(d) {
  return `<div class="report deck"><div class="report-copy">${address(d)}<h1>В цехе<br>«Рантайм»</h1><p>${title}. Сварка и сборка металлических деталей.</p>${action()}</div>
    ${d.archive.map(([key,label,alt],i)=>`<figure data-slide ${i?'hidden':''}>${img('workshop-'+key,alt)}<figcaption>0${i+1} / 03 &nbsp; · &nbsp; ${label}</figcaption></figure>`).join('')}
    <div class="rail">${d.archive.map(([key,label],i)=>`<button data-reel="${i}" aria-pressed="${!i}">${img('workshop-'+key)}${label}</button>`).join('')}${arrows()}</div></div>`;
}
function route(d) {
  return wraps(`<div class="route-title">${tag('Минск / С 2013 года')}<h1>Деталь по чертежу</h1><p>${title}</p></div>
    <div class="route-grid"><div class="steps">${['Чертёж','Материал','Количество','Запрос расчёта'].map((l,i)=>`<button data-point="${i}" aria-pressed="${!i}"><b>${num(i+1)}</b>${l}${icon('arrow')}</button>`).join('')}</div>
    <div class="sheet">${drawing()}<div class="sheet-foot"><span>Фланец / Схема</span>${processLink}</div></div>
    <div class="checklist"><h2 data-tip>Подготовьте PDF</h2><p data-hint>Если есть 3D-модель, добавьте её к чертежу.</p>
    <fieldset><legend>Для письма</legend>${['Чертёж','Материал','Количество'].map(l=>`<label><input type="checkbox">${l}</label>`).join('')}</fieldset>
    <output>Готово 0 из 3</output>${request()}</div></div>`,'route');
}

function layout(d,n) {
  const motion=mill(n,d), work=product(d), offer=svc(d,n), photos=archive(d);
  switch(n) {
    case 1:return wipe(d)+offer+motion+work+photos;
    case 2:return motion+group(d,n)+photos;
    case 3:return catalog(d)+offer+photos+motion;
    case 4:return editorial(d)+photos+offer+motion+work;
    case 5:return exploded(d)+motion+group(d,n)+photos;
    case 6:return shutters(d)+work+motion+photos;
    case 7:return brief(d)+group(d,n)+motion+photos;
    case 8:return orbit(d)+offer+work+motion+photos;
    case 9:return reportage(d)+offer+motion+work+photos;
    case 10:return route(d)+work+offer+photos+motion;
  }
}
export function page(d,n) {
  const link=`<a href="#cnc">ЧПУ в 3D</a>`;
  const head=header(d,n).replace('</nav>',link+'</nav>');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(d.brand)} · ${designs[n-1][0]}</title><style>/* theme */</style></head>
    <body class="n${n}">${head}<main id="main">${layout(d,n).replaceAll('<br>',' <br>')}${end(d,n,false)}
    <script>/* events */</script></body></html>`;
}
