(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const menu = one('.menu');
  const nav = one('#sections');
  const request = one('.request');
  const box = one('.lightbox');
  const samples = all('figure', one('#product-images').content);
  const drawing = one('.drawing');
  const cards = all('.work');
  const mobile = matchMedia('(max-width: 720px)');
  const narrow = matchMedia('(max-width: 620px)');
  const wrap = n => (n + samples.length) % samples.length;
  const count = index => [index + 1, samples.length].map(n => String(n).padStart(2, '0')).join(' / ');
  let index = 0;
  let page = 0;
  let galleryOrigin = null;
  let startX;

  for (const key of ['angle', 'shot']) {
    const buttons = all('[data-' + key + ']');
    const views = all('[data-' + key + '-view]');
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      buttons.forEach((other, j) => other.setAttribute('aria-pressed', String(i === j)));
      views.forEach((view, j) => { view.hidden = i !== j; });
    }));
  }
  one('[data-assemble]')?.addEventListener('click', event => {
    const assembled = one('.blueprint').classList.toggle('assembled');
    one('span', event.currentTarget).textContent = assembled ? 'Разобрать узел' : 'Собрать узел';
  });

  function setMenu(expanded) {
    menu.setAttribute('aria-expanded', String(expanded));
    menu.setAttribute('aria-label', expanded ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('open', expanded);
  }

  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });

  all('[data-service]').forEach(button => {
    button.addEventListener('click', () => {
      const wasOpen = button.getAttribute('aria-expanded') === 'true';
      all('[data-service]').forEach(other => {
        const open = other === button && !wasOpen;
        other.setAttribute('aria-expanded', String(open));
        document.getElementById(other.getAttribute('aria-controls')).hidden = !open;
      });
      if (button.getBoundingClientRect().top < 0) button.scrollIntoView({block: 'center'});
    });
  });

  all('[data-request]').forEach(button => {
    button.addEventListener('click', () => {
      one('.copy-status').textContent = '';
      request.showModal();
    });
  });
  one('[data-copy]').addEventListener('click', async event => {
    const email = event.currentTarget.dataset.copy;
    try {
      await navigator.clipboard.writeText(email);
      one('.copy-status').textContent = 'Адрес скопирован';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(one('.request a[href^="mailto:"]'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      one('.copy-status').textContent = 'Адрес выделен. Выберите «Копировать».';
    }
  });
  all('dialog').forEach(dialog => {
    one('[data-close]', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
  });

  function select(n) {
    index = wrap(n);
    const sample = samples[index];
    const label = one('figcaption', sample).textContent;
    const picture = () => {
      const img = one('img', sample).cloneNode();
      img.loading = 'eager';
      return img;
    };
    if (drawing) {
      const button = one('[data-zoom]', drawing);
      const img = picture();
      img.className = 'specimen';
      img.sizes = '(max-width: 720px) 90vw, 46vw';
      one('img', button).replaceWith(img);
      button.dataset.zoom = String(index);
      one('.plate-name').textContent = label;
      one('[data-count]', drawing).textContent = count(index);
      all('[data-select]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    }
    if (box.open) {
      one('.picture', box).replaceChildren(picture());
      one('#picture-title').textContent = label;
      one('[data-count]', box).textContent = count(index);
    }
  }

  all('[data-select]').forEach(el => el.addEventListener('click', () => select(Number(el.dataset.select))));
  all('[data-zoom]').forEach(el => el.addEventListener('click', () => {
    galleryOrigin = el.classList.contains('work') ? el : null;
    box.showModal();
    select(Number(el.dataset.zoom));
  }));
  all('[data-step]').forEach(el => el.addEventListener('click', () => select(index + Number(el.dataset.step))));
  for (const root of [box, drawing].filter(Boolean)) {
    root.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      select(index + (event.key === 'ArrowLeft' ? -1 : 1));
      if (event.target.hasAttribute('data-select')) all('[data-select]')[index].focus();
    });
    root.addEventListener('touchstart', event => {
      startX = event.touches.length === 1 ? event.touches[0].clientX : null;
    }, {passive: true});
    root.addEventListener('touchend', event => {
      if (startX == null) return;
      const delta = event.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 60) select(index + (delta < 0 ? 1 : -1));
      startX = null;
    });
  }

  function showCards(step) {
    if (!cards.length) return;
    const size = narrow.matches ? 1 : 3;
    page = (page + step + Math.ceil(cards.length / size)) % Math.ceil(cards.length / size);
    cards.forEach((card, i) => { card.hidden = Math.floor(i / size) !== page; });
  }
  all('[data-gallery]').forEach(el => el.addEventListener('click', () => showCards(Number(el.dataset.gallery))));
  narrow.addEventListener('change', () => {
    if (!cards.length) return;
    const anchor = box.open && galleryOrigin ? galleryOrigin :
      cards.includes(document.activeElement) ? document.activeElement : cards.find(card => !card.hidden);
    page = Math.floor(Math.max(0, cards.indexOf(anchor)) / (narrow.matches ? 1 : 3));
    showCards(0);
  });
  showCards(0);
})();
