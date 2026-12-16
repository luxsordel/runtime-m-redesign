(() => {
  const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const set=(s,v)=>q(s).textContent=v;
  const choose=(sel,fn)=>all(sel).forEach((el,i)=>el.onclick=()=>{
    all(sel).forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
    fn(i,el);
  });
  const scene=q('.mill'), panel=q('.mill-inner'), range=q('.scrub input'), play=q('[data-run]');
  const frames=all('.still'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let now=0,timer=0,manual=false,queued=false;
  function paint(value) {
    frames[now].classList.remove('live');
    now=Math.max(0,Math.min(56,Math.round(value)));
    frames[now].classList.add('live');
    const stage=now<4?0:now<6?1:now<53?2:3;
    const label=['Заготовка','Погружение','Фрезерование','Готовый паз'][stage];
    range.value=now;
    range.setAttribute('aria-valuetext',label+' '+Math.round(now/56*100)+' %');
    set('[data-phase]',label);
    set('.readout output',Math.round(now/56*100)+' %');
    all('[data-stop]').forEach((el,i)=>el.classList.toggle('selected',i===stage));
    if(!timer) play.textContent=now===56?'Повторить':'Смотреть';
  }
  function stop(){clearInterval(timer);timer=0;play.textContent=now===56?'Повторить':'Смотреть'}
  function position(){
    queued=false;
    const rect=scene.getBoundingClientRect();
    if(rect.top>innerHeight||rect.bottom<0){manual=false;stop()}
    if(reduce.matches||manual)return;
    const start=parseFloat(getComputedStyle(panel).top)||0;
    const length=Math.max(220,rect.height-panel.offsetHeight);
    paint((start-rect.top)/length*56);
  }
  function move(){if(!queued){queued=true;requestAnimationFrame(position)}}
  window.addEventListener('wheel',()=>{manual=false;stop()},{passive:true});
  window.addEventListener('touchmove',e=>{if(e.target!==range){manual=false;stop()}},{passive:true});
  addEventListener('scroll',move,{passive:true});addEventListener('resize',move);
  reduce.addEventListener('change',()=>{stop();position()});
  range.oninput=()=>{manual=true;stop();paint(+range.value)};
  all('[data-stop]').forEach(el=>el.onclick=()=>{manual=true;stop();paint(+el.dataset.stop)});
  q('[data-back]').onclick=()=>{manual=false;stop();paint(0)};
  play.onclick=()=>{
    manual=true;
    if(timer)return stop();
    if(now===56)paint(0);
    play.textContent='Пауза';
    timer=setInterval(()=>{paint(now+1);if(now===56)stop()},74);
  };
  all('a[href="#cnc"]').forEach(a=>a.onclick=e=>{
    e.preventDefault();
    q('.menu').setAttribute('aria-expanded','false');
    manual=false;stop();
    scene.scrollIntoView({block:'start'});
    play.focus({preventScroll:true});paint(0);
  });
  paint(0);position();
  all('[data-example]').forEach((el,i)=>el.onclick=()=>{
    const original=all('.work')[i];
    const y=scrollY;
    original.click();
    q('#zoom').addEventListener('close',()=>{
      scrollTo(0,y);el.focus({preventScroll:true});
    },{once:true});
  });
  if(q('.wipe'))q('.wipe input').oninput=e=>q('.wipe').style.setProperty('--pos',e.target.value+'%');
  if(q('.deck')){
    let slide=0;
    const show=i=>{
      slide=(i+3)%3;
      all('[data-slide]').forEach((el,j)=>el.hidden=j!==slide);
      all('[data-reel]').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===slide)));
    };
    all('[data-shift]').forEach(el=>el.onclick=()=>show(slide+Number(el.dataset.shift)));
    choose('[data-reel]',show);
  }
  choose('[data-layer]',i=>{
    const f=q('.assembly-view');
    f.classList.remove('assembled');q('[data-assemble]').firstChild.data='Собрать корпус ';
    f.dataset.layer=i;
    set('[data-piece]',['Сборочная схема','Крышка','Крепёж','Основание'][i]);
    set('[data-info]',['Выберите часть узла или соберите корпус целиком.','Верхняя часть корпуса с отверстиями и пазами.','Четыре винта соединяют крышку с основанием.','Внутри основания видны полость и посадочное место.'][i]);
  });
  if(q('[data-assemble]'))q('[data-assemble]').addEventListener('click',()=>{
    q('.assembly-view').dataset.layer=0;
    all('[data-layer]').forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)));
    set('[data-piece]','Сборочная схема');set('[data-info]','Переключайте вид корпуса и рассматривайте элементы по отдельности.');
  });
  all('[data-shutter]').forEach(el=>el.onclick=()=>{
    all('[data-shutter]').forEach(b=>{b.setAttribute('aria-expanded',String(b===el));b.closest('article').classList.toggle('open',b===el)});
  });
  choose('[data-brief]',i=>{
    q('.answer-art').dataset.show=i;
    set('[data-answer]',['Пришлите чертёж в PDF','Приложите 3D-модель','Опишите назначение детали'][i]);
    set('[data-help]',['Укажите количество деталей и материал. Приложите 3D-модель, если она есть.','Для расчёта приложите и чертёж в PDF. Если чертежа нет, обсудите его разработку с инженером.','Укажите, как деталь будет работать в узле. Обсудим конструкторскую документацию и 3D-модель.'][i]);
  });
  if(q('.dial')){
    const spin=value=>{
      q('.dial input').value=value;set('.dial output',value+'°');
      q('.renders').style.setProperty('--spin',value+'deg');
    };
    q('.dial input').oninput=e=>spin(+e.target.value);
    q('[data-reset]').onclick=()=>{spin(0);q('[data-angle="0"]').click()};
    const area=q('.renders');
    let start;
    area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);start=e.clientX-Number(q('.dial input').value)};
    area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))spin(Math.max(-180,Math.min(180,Math.round(e.clientX-start))))};
    all('[data-angle]').forEach(b=>b.addEventListener('click',()=>spin(0)));
  }
  choose('[data-point]',i=>{
    set('[data-tip]',['Подготовьте PDF','Материал детали','Объём заказа','Соберите письмо'][i]);
    set('[data-hint]',['Если есть 3D-модель, добавьте её к чертежу.','Укажите марку материала в письме, если её нет на чертеже.','Напишите, сколько экземпляров каждой детали нужно изготовить.','Приложите файлы и укажите нужные параметры. Перед отправкой проверьте письмо.'][i]);
    q('.sheet').dataset.step=i;
  });
  all('.checklist input').forEach(el=>el.onchange=()=>set('.checklist output','Готово '+all('.checklist input:checked').length+' из 3'));
  if(q('.catalog')){
    const refresh=()=>{
      const active=+q('[data-filter-part][aria-pressed="true"]').dataset.filterPart;
      all('.work').forEach((c,i)=>c.hidden=active!==0&&[1,1,2,3,1,3][i]!==active);
      q('.pager').hidden=true;
    };
    choose('[data-filter-part]',refresh);refresh();
    window.addEventListener('resize',refresh);q('#zoom').addEventListener('close',refresh);
  }
  if(q('.choices')){
    const help=q('#quote p'),original=help.textContent;
    q('.response [data-request]').addEventListener('click',()=>{
      const i=+q('[data-brief][aria-pressed=true]').dataset.brief;
      if(i){
        help.textContent=i===2?'Опишите назначение детали и условия работы. Если есть эскиз или модель, приложите их к письму.':'Приложите модель и чертёж в PDF. Если чертежа нет, укажите, что нужна его разработка.';
      }
    });
    q('#quote').addEventListener('close',()=>{help.textContent=original});
  }
})();
