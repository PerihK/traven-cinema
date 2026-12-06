// Каталог питомника: фильтры, розница/опт, «живые» остатки, заявка и выгрузка прайса.
import { gsap } from 'gsap';
import { plants, catLabels } from './data.js';

const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');
const zoneName = (z) => `зона ${z}`;

const PH = {
  conifer: '<path d="M50 14 L70 70 H30Z M50 30 L64 78 H36Z" /><path d="M50 78 V90" />',
  tree: '<circle cx="50" cy="38" r="22" /><path d="M50 60 V90 M50 72 L40 64 M50 68 L60 60" />',
  shrub: '<path d="M22 78 C18 58 34 44 50 50 C62 36 84 48 80 66 C88 72 82 82 74 80 H26 C20 82 18 80 22 78Z" /><path d="M50 80 V90" />',
  perennial: '<path d="M50 90 C48 66 40 46 26 30 M50 90 C52 64 58 42 74 26 M50 90 C50 62 50 40 50 18 M50 90 C44 72 34 62 20 58 M50 90 C56 72 66 62 80 58" />',
};
export function initCatalog({ toast, openLead, placeholders = [] }) {
  const root = document.querySelector('.shop');
  const chips = root.querySelector('.chips');
  const grid = root.querySelector('.grid');
  const modeBtns = [...root.querySelectorAll('.mode__b')];
  const pill = root.querySelector('.mode__pill');
  const syncAgo = root.querySelector('.sync-ago');
  const cartbar = document.querySelector('.cartbar');
  const nursery = document.querySelector('.nursery');

  let cat = 'all';
  let mode = 'retail';
  const cart = new Map();

  // chips
  Object.entries(catLabels).forEach(([id, label]) => {
    const n = id === 'all' ? plants.length : plants.filter((p) => p.cats.includes(id)).length;
    const b = document.createElement('button');
    b.className = 'chip' + (id === cat ? ' is-active' : '');
    b.type = 'button';
    b.dataset.cat = id;
    b.innerHTML = `${label}<sup>${n}</sup>`;
    b.addEventListener('click', () => {
      if (cat === id) return;
      cat = id;
      chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === b));
      render(true);
    });
    chips.appendChild(b);
  });

  const priceHTML = (p) => mode === 'opt'
    ? `${fmt(p.opt)} ₽<small>от ${p.min} шт</small>`
    : `${fmt(p.retail)} ₽`;
  const stockHTML = (p) => `<i></i>${p.stock < 80 ? 'осталось' : 'в наличии'} ${fmt(p.stock)} шт`;

  const card = (p) => `
    <article class="card" data-id="${p.id}">
      <div class="card__img">
        ${placeholders.includes(`plants/${p.id}`)
          ? `<div class="card__ph" role="img" aria-label="${p.name}"><svg viewBox="0 0 100 100" fill="none">${PH[p.cats.includes('tree') && !p.cats.includes('conifer') ? 'tree' : p.cats[0]]}<path d="M38 90 H62 L59 98 H41Z" class="pot" /></svg><span>фото обновляется</span></div>`
          : `<img src="img/plants/${p.id}-600.webp" srcset="img/plants/${p.id}-300.webp 300w, img/plants/${p.id}-600.webp 600w" sizes="(min-width:1200px) 25vw, (min-width:720px) 33vw, 50vw" alt="${p.name} в контейнере ${p.pot}" loading="lazy" />`}
        <span class="card__zone">${zoneName(p.zone).toUpperCase()}</span>
        <button class="card__add ${cart.has(p.id) ? 'is-in' : ''}" type="button" aria-label="Добавить в заявку: ${p.name}">${cart.has(p.id) ? '✓' : '+'}</button>
      </div>
      <div class="card__body">
        <h3 class="card__name">${p.name}</h3>
        <span class="card__lat">${p.latin}</span>
        <span class="card__spec">${p.size} · ${p.pot} · ${p.light}</span>
        <div class="card__row">
          <span class="card__price">${priceHTML(p)}</span>
          <span class="card__stock ${p.stock < 80 ? 'low' : ''}">${stockHTML(p)}</span>
        </div>
      </div>
    </article>`;

  const render = (animate) => {
    const list = plants.filter((p) => cat === 'all' || p.cats.includes(cat));
    const doRender = () => {
      grid.innerHTML = list.map(card).join('');
      if (animate) gsap.from(grid.children, { opacity: 0, y: 30, duration: 0.7, stagger: 0.05, ease: 'power3.out' });
    };
    if (animate && grid.children.length) gsap.to(grid.children, { opacity: 0, y: -10, duration: 0.25, stagger: 0.02, onComplete: doRender });
    else doRender();
  };
  render(false);

  // mode toggle
  const placePill = () => {
    const a = modeBtns.find((b) => b.dataset.mode === mode);
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = `translateX(${a.offsetLeft - 4}px)`;
  };
  modeBtns.forEach((b) => b.addEventListener('click', () => {
    if (mode === b.dataset.mode) return;
    mode = b.dataset.mode;
    modeBtns.forEach((x) => x.classList.toggle('is-active', x === b));
    placePill();
    grid.querySelectorAll('.card').forEach((el) => {
      const p = plants.find((x) => x.id === el.dataset.id);
      const price = el.querySelector('.card__price');
      const o = { v: mode === 'opt' ? p.retail : p.opt };
      gsap.to(o, { v: mode === 'opt' ? p.opt : p.retail, duration: 0.8, ease: 'power3.out', onUpdate: () => {
        price.innerHTML = mode === 'opt' ? `${fmt(o.v)} ₽<small>от ${p.min} шт</small>` : `${fmt(o.v)} ₽`;
      } });
    });
    updateCart();
    toast(mode === 'opt' ? '<b>Оптовый режим:</b> цены для ландшафтных компаний и минимальные партии' : '<b>Розница:</b> цены для частных клиентов');
  }));
  requestAnimationFrame(placePill);
  window.addEventListener('resize', placePill);
  document.fonts?.ready.then(placePill);

  // cart
  const qtyFor = (p) => (mode === 'opt' ? p.min : 1);
  const updateCart = () => {
    let sum = 0, n = 0;
    cart.forEach((_, id) => { const p = plants.find((x) => x.id === id); n++; sum += (mode === 'opt' ? p.opt : p.retail) * qtyFor(p); });
    cartbar.querySelector('.cartbar__count').textContent = `${n} ${n === 1 ? 'позиция' : n < 5 ? 'позиции' : 'позиций'} · ${mode === 'opt' ? 'опт' : 'розница'}`;
    cartbar.querySelector('.cartbar__sum').textContent = `${fmt(sum)} ₽`;
    cartbar.classList.toggle('on', n > 0 && cartVisible);
  };
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.card__add');
    if (!btn) return;
    const id = btn.closest('.card').dataset.id;
    const p = plants.find((x) => x.id === id);
    if (cart.has(id)) { cart.delete(id); btn.classList.remove('is-in'); btn.textContent = '+'; }
    else {
      cart.set(id, 1); btn.classList.add('is-in'); btn.textContent = '✓';
      gsap.fromTo(btn, { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
      toast(`Добавлено: <b>${p.name}</b>${mode === 'opt' ? ` × ${p.min} шт` : ''}`);
    }
    updateCart();
  });
  let cartVisible = false;
  new IntersectionObserver(([e]) => { cartVisible = e.isIntersecting; updateCart(); }, { rootMargin: '-20% 0px -20% 0px' }).observe(nursery);

  cartbar.querySelector('.cartbar__go').addEventListener('click', () => {
    const lines = [...cart.keys()].map((id) => {
      const p = plants.find((x) => x.id === id);
      const q = qtyFor(p);
      return `• ${p.name}, ${p.size} — ${q} шт × ${fmt(mode === 'opt' ? p.opt : p.retail)} ₽`;
    });
    const sum = cartbar.querySelector('.cartbar__sum').textContent;
    openLead(`📦 Заявка из каталога (${mode === 'opt' ? 'ОПТ' : 'розница'})\n\n${lines.join('\n')}\n\nИтого: ${sum}\nНаличие: зарезервировано на 48 ч\nКлиент: ${mode === 'opt' ? 'ООО «Сад-Урал», ИНН 66••••••12' : 'частное лицо'}\nИсточник: сайт → каталог`);
  });

  // «живые» остатки
  let lastSync = Date.now();
  setInterval(() => {
    const s = Math.round((Date.now() - lastSync) / 1000);
    syncAgo.textContent = s < 5 ? 'только что' : `${s} сек назад`;
  }, 1000);
  const buyers = [
    { opt: true, label: 'опт · «Сад-Урал»' },
    { opt: false, label: 'розница · Берёзовский' },
    { opt: true, label: 'опт · «Зелёный квартал»' },
    { opt: false, label: 'розница · Екатеринбург' },
    { opt: true, label: 'опт · «ЛандшафтПро»' },
  ];
  const sell = () => {
    const visibleCards = [...grid.querySelectorAll('.card')];
    if (!visibleCards.length) return;
    const el = visibleCards[Math.floor(Math.random() * visibleCards.length)];
    const p = plants.find((x) => x.id === el.dataset.id);
    const buyer = buyers[Math.floor(Math.random() * buyers.length)];
    const q = buyer.opt ? p.min : Math.ceil(Math.random() * 3);
    p.stock = Math.max(3, p.stock - q);
    const st = el.querySelector('.card__stock');
    st.className = `card__stock ${p.stock < 80 ? 'low' : ''}`;
    st.innerHTML = stockHTML(p);
    void st.offsetWidth; st.classList.add('flash');
    lastSync = Date.now();
    if (nurseryInView) toast(`Только что: <b>${p.name.split(' «')[0]}</b> −${q} шт · ${buyer.label}`);
  };
  let nurseryInView = false;
  new IntersectionObserver(([e]) => (nurseryInView = e.isIntersecting), { rootMargin: '-30% 0px -30% 0px' }).observe(root);
  const loop = () => { setTimeout(() => { if (nurseryInView) sell(); loop(); }, 5000 + Math.random() * 5000); };
  loop();

  // выгрузка прайса
  root.querySelector('.price-dl').addEventListener('click', () => {
    const head = ['Наименование', 'Латинское название', 'Размер', 'Контейнер', 'Зона зимостойкости', 'Остаток, шт', 'Розница, ₽', 'Опт, ₽', 'Мин. партия опт, шт'];
    const rows = plants.map((p) => [p.name, p.latin, p.size, p.pot, p.zone, p.stock, p.retail, p.opt, p.min]);
    const csv = '\uFEFF' + [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `traven-price-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    toast('<b>Прайс собран</b> из текущих остатков — открывается в Excel');
  });
}
