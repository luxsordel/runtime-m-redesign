(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const menu = one('.menu');
  function toggleMenu(state) {
    menu.setAttribute('aria-expanded',String(state));
    menu.setAttribute('aria-label',state?'Закрыть меню':'Открыть меню');
  }
  menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click',e => { if (!e.target.closest('.menu')) toggleMenu(false); });
  one('header').onfocusout = e => {
    if(e.relatedTarget && !one('header').contains(e.relatedTarget)) toggleMenu(false);
  };
  all('nav a,.jump,.last a,.brand,.skip,.motion-link').forEach(a=>a.onclick = e=>{
    e.preventDefault();
    toggleMenu(false);
    const section = one(a.hash);
    section.tabIndex = -1;
    section.focus({preventScroll:true});
    section.scrollIntoView({block:a.hash==='#turning'?'center':'start'});
  });
  all('[data-service]').forEach(button=>button.onclick = ()=>{
    const target = document.getElementById(button.getAttribute('aria-controls'));
    button.setAttribute('aria-expanded',String(target.hidden));
    target.hidden = !target.hidden;
  });
  all('[data-angle]').forEach(button=>button.onclick = ()=>{
    all('[data-view]').forEach(el=>el.hidden = el.dataset.view !== button.dataset.angle);
    all('[data-angle]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
  });
  const assemble = one('[data-assemble]');
  if(assemble) assemble.onclick = () => {
    const active = one('.assembly-view').classList.toggle('assembled');
    assemble.firstChild.data = active?'Разобрать корпус ':'Собрать корпус ';
  };
  all('[data-plan]').forEach(button=>button.onclick = ()=>{
    const solid = button.dataset.plan === '1';
    one('.specimen').classList.toggle('model',solid);
    one('.sheet-label span').textContent = solid?'02 / 02':'01 / 02';
    one('figcaption>span').textContent = solid?'3D-модель':'Условная схема';
    all('[data-plan]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
  });

  const cards = all('.work'), shots = all('[data-shot]');
  let gallery = cards;
  const zoom = one('#zoom');
  const quote = one('#quote');
  let first = 0, index = 0, count = 0;
  function showCards(at) {
    count = innerWidth <= 560 ? 1 : innerWidth <= 880 ? 2 : Number(one('.works').dataset.size);
    first = Math.floor(at / count) * count;
    cards.forEach((card,i)=>card.hidden = i < first || i >= first + count);
    one('.pager').hidden = count === cards.length;
    one('.pager span').textContent = (first+1) + (count>1 ? '–'+(first+count) : '') + ' / ' + cards.length;
  }
  function showDetail(i) {
    index = (i+gallery.length)%gallery.length;
    const source = gallery[index].querySelector('img');
    one('#zoom img').src = source.src;
    one('#zoom img').alt = source.alt;
    one('#zoom-title').textContent = gallery[index].querySelector('span').textContent;
    zoom.classList.toggle('real',gallery===shots);
  }
  showCards(0);
  window.addEventListener('resize',()=>{
    const card = document.activeElement?.closest('.work');
    showCards(card ? cards.indexOf(card) : (zoom.open && gallery===cards ? index : first));
    if(getComputedStyle(menu).display==='none') toggleMenu(false);
  });
  all('[data-dir]').forEach(button=>button.onclick = ()=>{
    showCards((first + count * Number(button.dataset.dir) + cards.length) % cards.length);
  });
  let origin;
  [cards,shots].forEach(group=>group.forEach((card,i)=>card.onclick = ()=>{
    gallery = group;
    origin = i;
    showDetail(i);
    zoom.showModal();
  }));
  zoom.onclose = ()=>{
    if(gallery===cards) showCards(origin);
    gallery[origin].focus({preventScroll:true});
    gallery[origin].scrollIntoView({block:'nearest'});
  };
  all('[data-step]').forEach(button=>button.onclick = ()=>showDetail(index+Number(button.dataset.step)));
  zoom.onkeydown = e=>{
    if(!quote.open && ['ArrowRight','ArrowLeft'].includes(e.key)) showDetail(index+(e.key==='ArrowRight'?1:-1));
  };
  all('[data-request]').forEach(button=>button.onclick = ()=>{
    one('.status').textContent='';
    const detail=button.closest('article')?.querySelector('[data-service] span')?.textContent;
    const context=zoom.open ? one('#zoom-title').textContent : detail;
    const subject='Запрос расчёта'+(context?' — '+context:'');
    one('.subject').textContent=context?'Тема письма — '+subject:'';
    const link=one('.email a');
    one('.compose').href=link.href='mailto:'+link.textContent+'?subject='+encodeURIComponent(subject);
    quote.showModal();
  });
  all('[data-close]').forEach(button=>button.onclick = ()=>button.closest('dialog').close());
  all('dialog').forEach(el=>el.onclick = e=>{
    const r=el.getBoundingClientRect();
    if(e.target===el && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) el.close();
  });
  one('[data-copy]').onclick = async ()=>{
    const link=one('.email a');
    try {
      await navigator.clipboard.writeText(link.textContent);
      one('.status').textContent='Адрес скопирован';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(link);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      one('.status').textContent='Адрес выделен. Выберите «Копировать».';
    }
  };

  // Match keyboard order to each grid without moving focus on resize.
  function reorder(media, move) {
    const apply=()=>{
      const focused=document.activeElement;
      move(media.matches);
      if(focused!==document.body && document.activeElement!==focused) focused.focus({preventScroll:true});
    };
    apply();
    media.addEventListener('change',apply);
  }
  if(one('.v8 .stage')) reorder(matchMedia('(max-width:720px)'),narrow=>{
    const stage=one('.stage'), dial=one('.turntable');
    if(narrow) stage.append(dial); else stage.prepend(dial);
  });
  reorder(matchMedia('(min-width:721px) and (max-width:960px)'),tablet=>{
    const bar=one('.bar'), phone=one('.phone');
    if(tablet) bar.insertBefore(phone,menu); else bar.append(phone);
  });
  reorder(matchMedia('(max-width:380px)'),narrow=>{
    const buttons=one('.zoom-actions'), request=one('#zoom [data-request]');
    if(narrow) buttons.append(request); else buttons.insertBefore(request,one('[data-step="1"]'));
  });

  if(one('#turning')) {
    const frames=all('.frame'), range=one('#progress'), button=one('[data-play]');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let active=0, timer=0, manual=false;
    function render(value) {
      frames[active].classList.remove('current');
      active=Math.min(40,Math.max(0,Math.round(value)));
      frames[active].classList.add('current');
      range.value=active;
      const label=active<4?'Заготовка':active<15?'Первая ступень':active<34?'Обточка профиля':active<39?'Отвод резца':'Ступенчатый вал';
      one('#phase').textContent=label;
      one('#percent').textContent=Math.round(active*2.5)+' %';
      range.setAttribute('aria-valuetext',label+', '+one('#percent').textContent);
    }
    function pause() {
      clearInterval(timer);
      timer=0;
      button.firstChild.data=active===40?'Сначала ':'Показать обработку ';
    }
    function scrub() {
      const box=one('.frame-stack').getBoundingClientRect();
      if(box.bottom<0 || box.top>innerHeight) { manual=false; pause(); }
      if(!manual && !reduced.matches) render((innerHeight*.86-box.top-box.height*.5)/(innerHeight*.64)*40);
    }
    range.oninput=()=>{ manual=true; render(Number(range.value)); pause(); };
    button.onclick=()=>{
      manual=true;
      if(timer) return pause();
      if(active===40) render(0);
      button.firstChild.data='Пауза ';
      timer=setInterval(()=>{ render(active+1); if(active===40) pause(); },85);
    };
    reduced.addEventListener('change',()=>{ pause(); scrub(); });
    window.addEventListener('scroll',scrub,{passive:true});
    window.addEventListener('resize',scrub);
    render(0);
    scrub();
  }
})();
