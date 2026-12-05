/* Nimbus, démo de tableau de bord e-commerce (SIPA Tech Solutions).
   Boutique, clients et commandes fictifs, générés dans le navigateur à partir d'une graine fixe. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } },
  };

  /* ---------- Formats ---------- */
  const sp = s => String(s).replace(/[  ]/g, ' ');
  const NF = new Intl.NumberFormat('fr-FR');
  const NFC = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
  const num = n => sp(NF.format(Math.round(n)));
  const fcfa = n => `${num(n)} FCFA`;
  const compact = n => sp(NFC.format(n));
  const dec = (x, d = 1) => sp(x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const pct = (ratio, d = 1) => `${dec(ratio * 100, d)} %`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const sum = a => a.reduce((s, v) => s + v, 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const initials = name => name.split(' ').map(w => w.charAt(0)).slice(0, 2).join('').toUpperCase();
  const tipAttr = (t, rows) => ` data-tip="${esc(JSON.stringify({ t, r: rows }))}"`;

  const DAY = 864e5;
  const dn = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  const mn = d => d.getFullYear() * 12 + d.getMonth();
  const fromDn = n => { const u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
  const fromMn = m => new Date(Math.floor(m / 12), m % 12, 1);
  const fDay = (d, o) => sp(d.toLocaleDateString('fr-FR', o));
  const fTime = d => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const shortDate = d => fDay(d, { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  const dateTime = d => `${shortDate(d)}, ${fTime(d)}`;
  function ago(d) {
    const now = new Date();
    const m = Math.round((now - d) / 6e4);
    if (m < 1) return 'à l’instant';
    if (m < 60) return `il y a ${m} min`;
    if (dn(d) === dn(now)) return `il y a ${Math.floor(m / 60)} h`;
    if (dn(now) - dn(d) === 1) return `hier, ${fTime(d)}`;
    return dateTime(d);
  }
  function relDay(d) {
    const k = dn(new Date()) - dn(d);
    if (k <= 0) return 'Aujourd’hui';
    if (k === 1) return 'Hier';
    if (k < 7) return `Il y a ${k} jours`;
    return shortDate(d);
  }

  /* ---------- Données de démonstration ---------- */
  function mulberry32(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const R = mulberry32(51237);
  function wIndex(ws, rand = R) {
    let t = 0;
    for (const w of ws) t += w;
    let r = rand() * t;
    for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; }
    return ws.length - 1;
  }

  const CATS = {
    mode: { label: 'Mode', icon: 'i-shirt' },
    beaute: { label: 'Beauté', icon: 'i-drop' },
    acc: { label: 'Accessoires', icon: 'i-gem' },
  };
  const PRODUCTS = [
    { id: 'ROB-01', name: 'Robe wax « Sawa »', cat: 'mode', price: 24500, stock: 18, w: 10 },
    { id: 'ENS-02', name: 'Ensemble wax deux pièces', cat: 'mode', price: 32000, stock: 9, w: 6 },
    { id: 'TOG-03', name: 'Chemise Toghu brodée', cat: 'mode', price: 27500, stock: 4, w: 6 },
    { id: 'PAG-04', name: 'Pagne wax, 6 yards', cat: 'mode', price: 16000, stock: 14, w: 7 },
    { id: 'RAF-05', name: 'Sac en raphia tressé', cat: 'acc', price: 18000, stock: 22, w: 8 },
    { id: 'SAN-06', name: 'Sandales en cuir', cat: 'acc', price: 15000, stock: 31, w: 7 },
    { id: 'BOU-07', name: 'Boucles d’oreilles en perles', cat: 'acc', price: 6500, stock: 46, w: 9 },
    { id: 'FOU-08', name: 'Foulard en pagne', cat: 'acc', price: 7000, stock: 3, w: 6 },
    { id: 'COL-09', name: 'Collier de perles', cat: 'acc', price: 9500, stock: 12, w: 5 },
    { id: 'KAR-10', name: 'Beurre de karité pur, 250 g', cat: 'beaute', price: 4500, stock: 64, w: 12 },
    { id: 'SAV-11', name: 'Savon noir artisanal', cat: 'beaute', price: 2500, stock: 0, w: 11 },
    { id: 'COC-12', name: 'Huile de coco vierge, 500 ml', cat: 'beaute', price: 5500, stock: 27, w: 8 },
  ];
  const PBY = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const P_W = PRODUCTS.map(p => p.w);
  const STOCK_SAVED = store.get('nimbus-stock', {});
  PRODUCTS.forEach(p => { if (Number.isFinite(STOCK_SAVED[p.id])) p.stock = STOCK_SAVED[p.id]; });

  const FIRST = ['Aïcha', 'Awa', 'Brenda', 'Carine', 'Danielle', 'Estelle', 'Flore', 'Grâce', 'Hortense', 'Inès', 'Joëlle', 'Laure', 'Mireille', 'Nadège', 'Odile', 'Prisca', 'Rose', 'Sandrine', 'Sylvie', 'Vanessa', 'Christelle', 'Patricia', 'Murielle', 'Larissa', 'Ornella', 'Diane', 'Josiane', 'Arnaud', 'Boris', 'Cédric', 'Didier', 'Éric', 'Franck', 'Gaël', 'Hervé', 'Ivan', 'Junior', 'Kevin', 'Landry', 'Marcel', 'Nathan', 'Olivier', 'Paul', 'Rodrigue', 'Serge', 'Thierry', 'Ulrich', 'Willy', 'Yannick', 'Brice'];
  const LAST = ['Mbarga', 'Nkoulou', 'Ndjock', 'Essomba', 'Fotso', 'Kamga', 'Tchoupo', 'Ngono', 'Abena', 'Atangana', 'Etoundi', 'Mballa', 'Nana', 'Ngassa', 'Tagne', 'Wamba', 'Djoumessi', 'Kenfack', 'Moukoko', 'Ekwalla', 'Ebongue', 'Dikoume', 'Njoh', 'Sone', 'Ndi', 'Manga', 'Owona', 'Eyenga', 'Ngu', 'Tabi', 'Bekolo', 'Mvogo', 'Tchinda', 'Youmbi', 'Kotto', 'Ewane', 'Nguidjol', 'Simo', 'Talla', 'Zambo'];
  const CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Limbé', 'Buea', 'Kribi', 'Garoua', 'Bamenda'];
  const CITY_W = [38, 27, 8, 6, 6, 5, 5, 5];
  const PAYS = ['MTN MoMo', 'Orange Money', 'À la livraison', 'Carte'];
  const PAY_W = [38, 32, 18, 12];

  const CUSTOMERS = [];
  const CUM = [];
  let cumTotal = 0;
  function newCustomer(rand) {
    const name = `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`;
    const two = () => String(10 + Math.floor(rand() * 90));
    const c = { i: CUSTOMERS.length, name, city: CITIES[wIndex(CITY_W, rand)], phone: `+237 6 •• •• ${two()} ${two()}`, w: .15 + Math.pow(rand(), 3) * 3, orders: 0, spent: 0, first: null, last: null };
    CUSTOMERS.push(c);
    cumTotal += c.w;
    CUM.push(cumTotal);
    return c;
  }
  function pickCustomer(rand) {
    if (!CUSTOMERS.length || rand() < .36) return newCustomer(rand);
    const r = rand() * cumTotal;
    let lo = 0, hi = CUM.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (CUM[mid] < r) lo = mid + 1; else hi = mid; }
    return CUSTOMERS[lo];
  }

  const NOW = new Date();
  const TODAY = dn(NOW);
  function statusFor(at, rand) {
    const h = (NOW - at) / 36e5;
    const r = rand();
    if (h > 4 && r < .028) return 'annulee';
    if (h < 3) return r < .55 ? 'attente' : 'payee';
    if (h < 24) return r < .15 ? 'attente' : r < .62 ? 'payee' : 'expediee';
    if (h < 72) return r < .1 ? 'payee' : r < .68 ? 'expediee' : 'livree';
    return 'livree';
  }
  function makeOrder(at, c, rand, live) {
    // En direct, seuls les produits en stock peuvent être commandés.
    const ws = live ? PRODUCTS.map(p => p.stock > 0 ? p.w : 0) : P_W;
    const r = rand();
    const n = Math.min(r < .62 ? 1 : r < .9 ? 2 : 3, ws.filter(w => w > 0).length);
    const lines = [];
    while (lines.length < n) {
      const p = PRODUCTS[wIndex(ws, rand)];
      if (lines.some(l => l[0] === p.id)) continue;
      const q = p.cat === 'beaute' ? 1 + Math.floor(rand() * rand() * 3) : (rand() < .06 ? 2 : 1);
      lines.push([p.id, live ? Math.min(q, p.stock) : q]);
    }
    const sub = lines.reduce((s, [id, q]) => s + PBY[id].price * q, 0);
    const ship = sub >= 50000 ? 0 : c.city === 'Douala' ? 1000 : 2500;
    return { id: '', at, c: c.i, city: c.city, pay: PAYS[wIndex(PAY_W, rand)], lines, sub, ship, total: sub + ship, status: 'attente', dn: dn(at), mn: mn(at) };
  }

  const MONTH_F = [.78, .8, .9, .95, 1.08, .92, .88, .95, 1.06, 1, 1.12, 1.48];
  const DOW_F = [.86, .84, .9, .95, 1, 1.16, 1.3];
  const HOUR_W = [.15, .08, .04, .03, .04, .1, .3, .6, .9, 1, 1.1, 1.3, 1.6, 1.5, 1.2, 1, 1, 1.1, 1.4, 1.8, 2, 1.7, 1.1, .5];
  const DAYS = 730;
  const ORDERS = [];
  const VISITS = {};
  const CARTS = {};
  for (let k = DAYS - 1; k >= 0; k--) {
    const dnum = TODAY - k;
    const day = fromDn(dnum);
    const trend = .72 + .38 * (1 - k / DAYS);
    const n = Math.round(8 * trend * MONTH_F[day.getMonth()] * DOW_F[day.getDay()] * (.72 + R() * .56));
    VISITS[dnum] = Math.round(Math.max(n, 3) / (.019 + R() * .009));
    CARTS[dnum] = Math.round(VISITS[dnum] * (.07 + R() * .025));
    const ats = [];
    for (let j = 0; j < n; j++) {
      const at = new Date(day);
      at.setHours(wIndex(HOUR_W), Math.floor(R() * 60), Math.floor(R() * 60));
      ats.push(at);
    }
    ats.sort((a, b) => a - b).forEach(at => {
      const c = pickCustomer(R);
      const o = makeOrder(at, c, R);
      o.status = statusFor(at, R);
      if (k > 0 || at <= NOW) ORDERS.push(o);
    });
  }
  const dayShare = clamp((NOW - fromDn(TODAY)) / DAY, .04, 1);
  VISITS[TODAY] = Math.round(VISITS[TODAY] * dayShare);
  CARTS[TODAY] = Math.round(CARTS[TODAY] * dayShare);
  ORDERS.forEach((o, i) => { o.id = `ME-${21400 + i}`; });

  /* Les changements de statut faits dans la démo valent pour la journée. */
  const statusSaved = store.get('nimbus-status', null);
  const STATUS_MAP = statusSaved && statusSaved.day === TODAY ? statusSaved.map : {};
  ORDERS.forEach(o => { if (STATUS_MAP[o.id]) o.status = STATUS_MAP[o.id]; });

  function computeCustomers() {
    CUSTOMERS.forEach(c => { c.orders = 0; c.spent = 0; c.first = null; c.last = null; });
    for (const o of ORDERS) {
      const c = CUSTOMERS[o.c];
      if (!c.first) c.first = o.at;
      c.last = o.at;
      if (o.status !== 'annulee') { c.orders++; c.spent += o.total; }
    }
  }
  computeCustomers();
  function segment(c) {
    if (c.spent >= 300000) return 'vip';
    if (c.first && dn(new Date()) - dn(c.first) <= 30) return 'nouveau';
    if (c.orders >= 3) return 'fidele';
    return 'occasionnel';
  }

  /* ---------- Réglages ---------- */
  const SET = Object.assign({ name: 'Maison Ébène', city: 'Douala · Mode et beauté', phone: '+237 690 00 00 00', low: 5, live: true, digest: true }, store.get('nimbus-settings', {}));
  const stockState = p => p.stock <= 0 ? 'out' : p.stock <= SET.low ? 'low' : 'ok';

  /* ---------- Libellés ---------- */
  const STATUS = {
    attente: { label: 'En attente', icon: 'i-clock' },
    payee: { label: 'Payée', icon: 'i-wallet' },
    expediee: { label: 'Expédiée', icon: 'i-truck' },
    livree: { label: 'Livrée', icon: 'i-check' },
    annulee: { label: 'Annulée', icon: 'i-xc' },
  };
  const SEGS = {
    vip: { label: 'VIP', icon: 'i-star' },
    fidele: { label: 'Fidèle', icon: 'i-heart' },
    nouveau: { label: 'Nouveau', icon: 'i-sparkle' },
    occasionnel: { label: 'Occasionnel', icon: '' },
  };
  const icon = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const badge = s => `<span class="st st-${s}">${icon(STATUS[s].icon)}${STATUS[s].label}</span>`;
  const segBadge = s => `<span class="st st-${s === 'vip' ? 'vip' : 'seg'}">${SEGS[s].icon ? icon(SEGS[s].icon) : ''}${SEGS[s].label}</span>`;
  const stockBadge = p => ({
    ok: `<span class="st st-ok">${icon('i-check')}En stock</span>`,
    low: `<span class="st st-low">${icon('i-alert')}Stock faible</span>`,
    out: `<span class="st st-out">${icon('i-xc')}Rupture</span>`,
  }[stockState(p)]);
  const thumb = p => `<span class="thumb" aria-hidden="true">${icon(CATS[p.cat].icon)}</span>`;

  /* ---------- Notification flottante ---------- */
  let toastTimer;
  function toast(msg, action) {
    const t = $('#toast');
    const host = $$('dialog[open]').pop() || document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.replaceChildren();
    const s = document.createElement('span');
    s.textContent = msg;
    t.append(s);
    t.classList.toggle('has-act', !!action);
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-act';
      b.textContent = action.label;
      b.addEventListener('click', () => { t.classList.remove('show', 'has-act'); action.fn(); });
      t.append(b);
    }
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show', 'has-act'), action ? 6500 : 3600);
  }

  /* ---------- Info-bulle des graphiques (barres, segments, cellules) ---------- */
  const ftip = document.createElement('div');
  ftip.className = 'tip';
  ftip.style.position = 'fixed';
  ftip.style.zIndex = '400';
  ftip.hidden = true;
  document.body.append(ftip);
  let tipEl = null;
  function showTip(el, x, y) {
    let data;
    try { data = JSON.parse(el.dataset.tip); } catch (e) { return; }
    tipEl = el;
    ftip.replaceChildren();
    const t = document.createElement('div');
    t.className = 'tip-t';
    t.textContent = data.t;
    ftip.append(t);
    for (const [key, val, lab] of data.r) {
      const row = document.createElement('div');
      row.className = 'tip-r';
      const k = document.createElement('i');
      if (key) { k.className = 'key-line'; k.style.background = `var(--${key})`; }
      const b = document.createElement('b');
      b.textContent = val;
      const s = document.createElement('span');
      s.textContent = lab;
      row.append(k, b, s);
      ftip.append(row);
    }
    ftip.hidden = false;
    placeTip(x, y);
  }
  function placeTip(x, y) {
    const w = ftip.offsetWidth, h = ftip.offsetHeight;
    let left = x + 14, top = y - h - 12;
    if (left + w > innerWidth - 8) left = x - w - 14;
    if (top < 8) top = y + 18;
    ftip.style.left = `${Math.max(8, left)}px`;
    ftip.style.top = `${Math.min(innerHeight - h - 8, top)}px`;
  }
  function hideTip() { ftip.hidden = true; tipEl = null; dimCols(-1); }
  document.addEventListener('pointerover', e => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el && el !== tipEl) { showTip(el, e.clientX, e.clientY); if (el.dataset.col) dimCols(+el.dataset.col); }
  });
  document.addEventListener('pointermove', e => { if (tipEl && e.pointerType !== 'touch') placeTip(e.clientX, e.clientY); });
  document.addEventListener('pointerout', e => {
    if (e.pointerType === 'touch' || !tipEl) return;
    const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-tip]');
    if (!to) hideTip();
  });
  document.addEventListener('focusin', e => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); if (el.dataset.col) dimCols(+el.dataset.col); }
  });
  document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
  addEventListener('scroll', () => { if (tipEl) hideTip(); }, { passive: true });
  function dimCols(i) { $$('#monthChart .col').forEach((c, k) => c.classList.toggle('is-dim', i >= 0 && k !== i)); }

  /* ---------- Thème ---------- */
  const root = document.documentElement;
  const mqDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && mqDark.matches);
  function syncThemeUI() {
    const dark = isDark();
    const b = $('#themeBtn');
    b.dataset.mode = dark ? 'dark' : 'light';
    b.setAttribute('aria-label', dark ? 'Activer le mode clair' : 'Activer le mode sombre');
    const pref = root.dataset.theme || 'system';
    $$('[data-theme-set]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.themeSet === pref)));
  }
  function setTheme(t) {
    if (t === 'system') { delete root.dataset.theme; try { localStorage.removeItem('nimbus-theme'); } catch (e) { /* rien */ } }
    else { root.dataset.theme = t; try { localStorage.setItem('nimbus-theme', t); } catch (e) { /* rien */ } }
    syncThemeUI();
  }
  mqDark.addEventListener('change', syncThemeUI);

  /* ---------- Échelles ---------- */
  function niceScale(maxV, ticks = 4) {
    const raw = Math.max(maxV, 1) / ticks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / mag;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    return { step, max: step * Math.ceil(Math.max(maxV, 1) / step) };
  }

  /* ---------- Périodes et agrégats ---------- */
  const S = { view: 'vue-ensemble', period: '30j', A: null, P: null, tables: {} };
  function period(p) {
    const now = new Date();
    if (p === '12m') {
      const m = mn(now);
      const cut = dn(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
      return { p, kind: 'month', len: 12, from: m - 11, to: m, pfrom: m - 23, pto: m - 12, cut, vs: 'vs 12 mois précédents', vsShort: 'vs 12 mois avant' };
    }
    const len = p === '7j' ? 7 : 30;
    const t = dn(now);
    const mins = now.getHours() * 60 + now.getMinutes();
    return { p, kind: 'day', len, from: t - len + 1, to: t, pfrom: t - 2 * len + 1, pto: t - len, mins, share: clamp(mins / 1440, .04, 1), vs: `vs ${len} jours précédents`, vsShort: `vs ${len} jours avant` };
  }
  function aggregate(P) {
    const z = () => new Array(P.len).fill(0);
    const A = { rev: z(), cnt: z(), visits: z(), newc: z(), prev: { rev: z(), cnt: z(), visits: z(), newc: z() }, prod: {}, pay: [0, 0, 0, 0], payRev: [0, 0, 0, 0] };
    const key = P.kind === 'day' ? 'dn' : 'mn';
    // Aujourd'hui n'est pas fini : le dernier jour de la période précédente est coupé à la même heure.
    const minOf = at => at.getHours() * 60 + at.getMinutes();
    const inPrev = (k, d, at) => k >= P.pfrom && k <= P.pto && (P.kind === 'day' ? (k < P.pto || !at || minOf(at) <= P.mins) : d <= P.cut);
    for (const o of ORDERS) {
      if (o.status === 'annulee') continue;
      const k = o[key];
      if (k >= P.from && k <= P.to) {
        const i = k - P.from;
        A.rev[i] += o.total;
        A.cnt[i]++;
        const pi = PAYS.indexOf(o.pay);
        A.pay[pi]++;
        A.payRev[pi] += o.total;
        for (const [id, q] of o.lines) {
          const e = A.prod[id] || (A.prod[id] = { rev: 0, units: 0 });
          e.rev += PBY[id].price * q;
          e.units += q;
        }
      } else if (inPrev(k, o.dn, o.at)) {
        const i = k - P.pfrom;
        A.prev.rev[i] += o.total;
        A.prev.cnt[i]++;
      }
    }
    for (let d = TODAY - DAYS + 1; d <= TODAY; d++) {
      const v = VISITS[d] || 0;
      const k = P.kind === 'day' ? d : mn(fromDn(d));
      if (k >= P.from && k <= P.to) A.visits[k - P.from] += v;
      else if (inPrev(k, d)) A.prev.visits[k - P.pfrom] += P.kind === 'day' && k === P.pto ? Math.round(v * P.share) : v;
    }
    for (const c of CUSTOMERS) {
      if (!c.first) continue;
      const k = P.kind === 'day' ? dn(c.first) : mn(c.first);
      if (k >= P.from && k <= P.to) A.newc[k - P.from]++;
      else if (inPrev(k, dn(c.first), c.first)) A.prev.newc[k - P.pfrom]++;
    }
    return A;
  }
  const bucketDate = (P, i, prev) => P.kind === 'day' ? fromDn((prev ? P.pfrom : P.from) + i) : fromMn((prev ? P.pfrom : P.from) + i);
  const xLabel = (P, i) => P.kind === 'day' ? fDay(bucketDate(P, i), { day: 'numeric', month: 'short' }) : fDay(bucketDate(P, i), { month: 'short' });
  function bucketTitle(P, i, prev) {
    const d = bucketDate(P, i, prev);
    if (P.kind === 'day') return prev ? fDay(d, { weekday: 'short', day: 'numeric', month: 'short' }) : cap(fDay(d, { weekday: 'long', day: 'numeric', month: 'long' }));
    return prev ? fDay(d, { month: 'long', year: 'numeric' }) : cap(fDay(d, { month: 'long', year: 'numeric' }));
  }
  function periodNote(P) {
    if (P.kind === 'month') return `De ${fDay(fromMn(P.from), { month: 'long', year: 'numeric' })} à aujourd’hui, comparé aux 12 mois précédents`;
    return `Du ${fDay(fromDn(P.from), { day: 'numeric', month: 'long' })} au ${fDay(fromDn(P.to), { day: 'numeric', month: 'long', year: 'numeric' })}, comparé aux ${P.len} jours précédents`;
  }
  function delta(v, pv, mode, P, short) {
    const vs = short ? P.vsShort : P.vs;
    if (!pv) return { cls: '', html: `<small>${vs} : pas de comparaison</small>`, text: '' };
    const d = Math.round((mode === 'pt' ? (v - pv) * 100 : (v - pv) / pv * 100) * 10) / 10;
    if (d === 0) return { cls: '', text: 'stable', html: `${icon('i-arrow')}stable<small>${vs}</small>` };
    const up = d > 0;
    const text = `${up ? '+' : '−'}${dec(Math.abs(d))}${mode === 'pt' ? ' pt' : ' %'}`;
    return { cls: up ? 'good' : 'bad', up, text, html: `${icon(up ? 'i-up' : 'i-down')}${text}<small>${vs}</small>` };
  }

  /* ---------- Vue d'ensemble ---------- */
  const KPIS = [
    { label: 'Commandes', val: A => sum(A.cnt), pv: A => sum(A.prev.cnt), fmt: v => num(v), series: A => A.cnt },
    { label: 'Panier moyen', unit: 'FCFA', val: A => sum(A.rev) / Math.max(1, sum(A.cnt)), pv: A => sum(A.prev.rev) / Math.max(1, sum(A.prev.cnt)), fmt: v => num(v), series: A => A.rev.map((r, i) => A.cnt[i] ? r / A.cnt[i] : null) },
    { label: 'Taux de conversion', mode: 'pt', val: A => sum(A.cnt) / Math.max(1, sum(A.visits)), pv: A => sum(A.prev.cnt) / Math.max(1, sum(A.prev.visits)), fmt: v => pct(v), series: A => A.cnt.map((c, i) => A.visits[i] ? c / A.visits[i] : null) },
    { label: 'Nouveaux clients', val: A => sum(A.newc), pv: A => sum(A.prev.newc), fmt: v => num(v), series: A => A.newc },
  ];
  function renderOverview(newId) {
    const P = S.P = period(S.period);
    const A = S.A = aggregate(P);
    const rev = sum(A.rev), prevRev = sum(A.prev.rev);
    $('#heroFig').innerHTML = `${num(rev)}<span>FCFA</span>`;
    const d = delta(rev, prevRev, '', P);
    const hd = $('#heroDelta');
    hd.className = `delta ${d.cls}`;
    hd.innerHTML = d.html;
    $('#periodNote').textContent = periodNote(P);
    $$('[data-period]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.period === S.period)));
    $('#kpis').innerHTML = KPIS.map((k, i) => {
      const kd = delta(k.val(A), k.pv(A), k.mode, P, true);
      return `<article class="card kpi"><h3 class="kpi-label">${k.label}</h3><p class="kpi-value">${k.fmt(k.val(A))}${k.unit ? `<small>${k.unit}</small>` : ''}</p><p class="delta ${kd.cls}">${kd.html}</p><svg class="spark" data-k="${i}" aria-hidden="true"></svg></article>`;
    }).join('');
    drawSparks();
    renderSalesChart();
    renderTop(A);
    renderPay(A);
    renderFeed(newId);
    if (S.tables.sales) renderTable('sales');
    if (S.tables.pay) renderTable('pay');
  }
  function drawSparks() {
    if (!S.A) return;
    $$('#kpis .spark').forEach(svg => {
      const s = KPIS[+svg.dataset.k].series(S.A);
      const W = Math.max(60, Math.round(svg.getBoundingClientRect().width)), H = 32, pad = 5;
      const vals = s.filter(v => v != null);
      if (!vals.length) { svg.innerHTML = ''; return; }
      const min = Math.min(...vals), max = Math.max(...vals);
      const x = i => pad + i * (W - 2 * pad) / Math.max(1, s.length - 1);
      const y = v => max === min ? H / 2 : pad + (H - 2 * pad) * (1 - (v - min) / (max - min));
      let path = '', pen = false, last = -1;
      s.forEach((v, i) => { if (v == null) { pen = false; return; } path += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; last = i; });
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = `<path class="sp-line" d="${path}"/><circle class="sp-dot" cx="${x(last).toFixed(1)}" cy="${y(s[last]).toFixed(1)}" r="4"/>`;
    });
  }

  function renderSalesChart() {
    const el = $('#salesChart');
    const W = Math.round(el.getBoundingClientRect().width);
    if (!W || !S.A) return;
    const A = S.A, P = S.P;
    const cur = A.rev, prev = A.prev.rev, n = cur.length;
    const narrow = W < 560;
    const H = narrow ? 220 : 252;
    const padL = 44, padR = narrow ? 8 : 104, padT = 10, padB = 28;
    const pw = W - padL - padR, ph = H - padT - padB;
    const { max, step } = niceScale(Math.max(...cur, ...prev));
    const x = i => padL + (n === 1 ? pw / 2 : i * pw / (n - 1));
    const y = v => padT + ph - v / max * ph;
    let s = '';
    for (let v = 0; v <= max + step / 2; v += step) {
      const yy = Math.round(y(v)) + .5;
      s += `<line class="${v === 0 ? 'g-base' : 'g-line'}" x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}"/><text class="tick" x="${padL - 8}" y="${yy + 4}" text-anchor="end">${v === 0 ? '0' : compact(v)}</text>`;
    }
    const every = Math.ceil(n / Math.max(2, Math.floor(pw / (P.kind === 'month' ? 46 : 62))));
    for (let i = n - 1; i >= 0; i -= every) {
      const anchor = i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle';
      s += `<text class="tick" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${esc(xLabel(P, i))}</text>`;
    }
    const line = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const lc = line(cur);
    s += `<path class="a-cur" d="${lc}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z"/>`;
    // Le dernier point (aujourd'hui, ou le mois en cours) n'est pas terminé : segment en pointillés.
    const head = arr => line(arr.slice(0, Math.max(1, n - 1)));
    const tail = arr => n > 1 ? `M${x(n - 2).toFixed(1)},${y(arr[n - 2]).toFixed(1)}L${x(n - 1).toFixed(1)},${y(arr[n - 1]).toFixed(1)}` : '';
    s += `<path class="l-prev" d="${head(prev)}"/><path class="l-prev l-part" d="${tail(prev)}"/><path class="l-cur" d="${head(cur)}"/><path class="l-cur l-part" d="${tail(cur)}"/>`;
    s += `<circle class="dot dot-cur" cx="${x(n - 1).toFixed(1)}" cy="${y(cur[n - 1]).toFixed(1)}" r="4"/>`;
    if (!narrow) {
      const yc = y(cur[n - 1]), yp = y(prev[n - 1]);
      if (Math.abs(yc - yp) >= 16) s += `<text class="end-label" x="${x(n - 1) + 10}" y="${yc + 4}">Cette période</text><text class="end-label" x="${x(n - 1) + 10}" y="${yp + 4}">Précédente</text>`;
    }
    s += `<g class="hov" visibility="hidden"><line class="xhair" y1="${padT}" y2="${padT + ph}"/><circle class="dot dot-prev" r="4"/><circle class="dot dot-cur" r="4"/></g>`;
    s += `<rect class="hit" x="${padL - 12}" y="0" width="${pw + 24}" height="${H}"/>`;
    const d = delta(sum(cur), sum(prev), '', P);
    const label = `Chiffre d’affaires ${P.kind === 'day' ? 'par jour' : 'par mois'} : ${fcfa(sum(cur))} au total${d.text ? `, ${d.text} ${P.vs}` : ''}. Flèches gauche et droite pour lire chaque point.`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" tabindex="0" aria-label="${esc(label)}">${s}</svg><div class="tip" hidden></div>`;

    const svg = $('svg', el), tip = $('.tip', el), g = $('.hov', svg);
    const [xh, dPrev, dCur] = g.children;
    let idx = -1;
    const partial = i => i === n - 1 ? ' (en cours)' : '';
    const show = i => {
      idx = i;
      const X = x(i).toFixed(1);
      xh.setAttribute('x1', X);
      xh.setAttribute('x2', X);
      dCur.setAttribute('cx', X);
      dCur.setAttribute('cy', y(cur[i]).toFixed(1));
      dPrev.setAttribute('cx', X);
      dPrev.setAttribute('cy', y(prev[i]).toFixed(1));
      g.setAttribute('visibility', 'visible');
      tip.replaceChildren();
      const t = document.createElement('div');
      t.className = 'tip-t';
      t.textContent = bucketTitle(P, i) + partial(i);
      tip.append(t);
      [[cur[i], 's1', `cette période, ${num(A.cnt[i])} commande${A.cnt[i] > 1 ? 's' : ''}`], [prev[i], 'deemph', bucketTitle(P, i, true)]].forEach(([v, key, lab]) => {
        const r = document.createElement('div');
        r.className = 'tip-r';
        const k = document.createElement('i');
        k.className = 'key-line';
        k.style.background = `var(--${key})`;
        const b = document.createElement('b');
        b.textContent = fcfa(v);
        const sl = document.createElement('span');
        sl.textContent = lab;
        r.append(k, b, sl);
        tip.append(r);
      });
      tip.hidden = false;
      const scale = el.clientWidth / W;
      let left = x(i) * scale + 14;
      if (left + tip.offsetWidth > el.clientWidth) left = x(i) * scale - 14 - tip.offsetWidth;
      tip.style.left = `${Math.max(0, left)}px`;
      tip.style.top = '0px';
    };
    const hide = () => { idx = -1; g.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    const fromPointer = e => {
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      show(clamp(Math.round((px - padL) / (pw / Math.max(1, n - 1))), 0, n - 1));
    };
    svg.addEventListener('pointermove', fromPointer);
    svg.addEventListener('pointerdown', fromPointer);
    svg.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
    svg.addEventListener('focus', () => show(idx < 0 ? n - 1 : idx));
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(clamp((idx < 0 ? n - 1 : idx) + (e.key === 'ArrowRight' ? 1 : -1), 0, n - 1)); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(e.key === 'Home' ? 0 : n - 1); }
    });
    S.hideSalesTip = hide;
  }

  function barRows(rows, fmtTip) {
    const max = Math.max(...rows.map(r => r.v), 1);
    return rows.map(r => `<div class="bar-row" tabindex="0" role="img" aria-label="${esc(`${r.name} : ${fcfa(r.v)}`)}"${fmtTip(r)}><div class="bar-name"><span>${esc(r.name)}</span></div><div class="bar-line"><i class="bar-fill" style="--w:${(r.v / max).toFixed(4)}"></i><b>${compact(r.v)}</b></div></div>`).join('');
  }
  function renderTop(A) {
    const rows = Object.entries(A.prod).map(([id, e]) => ({ name: PBY[id].name, v: e.rev, units: e.units })).sort((a, b) => b.v - a.v).slice(0, 6);
    $('#topProducts').innerHTML = rows.length
      ? barRows(rows, r => tipAttr(r.name, [['s1', fcfa(r.v), 'chiffre d’affaires'], ['', num(r.units), r.units > 1 ? 'articles vendus' : 'article vendu']]))
      : '<p class="card-sub">Aucune vente sur la période.</p>';
  }
  function renderPay(A) {
    const tot = sum(A.pay) || 1;
    const parts = PAYS.map((name, i) => ({ name, i, n: A.pay[i], rev: A.payRev[i], share: A.pay[i] / tot }));
    $('#paySeg').innerHTML = parts.filter(p => p.n > 0).map(p => `<span class="seg-part${p.i === 3 ? ' on-light' : ''}" style="flex: ${p.share.toFixed(4)} 1 0; background: var(--s${p.i + 1})" tabindex="0" role="img" aria-label="${esc(`${p.name} : ${pct(p.share, 0)} des commandes, ${fcfa(p.rev)}`)}"${tipAttr(p.name, [[`s${p.i + 1}`, pct(p.share, 0), 'des commandes'], ['', num(p.n), 'commandes'], ['', fcfa(p.rev), 'encaissés']])}><b>${pct(p.share, 0)}</b></span>`).join('');
    $('#payLegend').innerHTML = parts.map(p => `<li><i class="key-rect" style="background: var(--s${p.i + 1})"></i><span>${p.name}</span><b>${num(p.n)}</b></li>`).join('');
    fitPayLabels();
    const mobile = (A.pay[0] + A.pay[1]) / tot;
    let note = $('#payNote');
    if (!note) { note = document.createElement('p'); note.id = 'payNote'; note.className = 'card-sub'; note.style.marginTop = '14px'; $('#payChart').append(note); }
    note.textContent = `Le Mobile Money représente ${pct(mobile, 0)} des commandes : gardez MTN MoMo et Orange Money en tête de la page de paiement.`;
  }
  function fitPayLabels() {
    $$('#paySeg .seg-part').forEach(el => { const b = el.firstElementChild; b.hidden = false; if (b.offsetWidth + 12 > el.clientWidth) b.hidden = true; });
  }
  function feedItem(o, isNew) {
    const c = CUSTOMERS[o.c];
    return `<li${isNew ? ' class="is-new"' : ''}><button class="feed-btn" type="button" data-order="${o.id}"><span class="av" aria-hidden="true">${esc(initials(c.name))}</span><span><span class="who">${esc(c.name)}</span><span class="meta">#${o.id} · ${esc(o.city)} · ${ago(o.at)}</span></span><span class="amt">${fcfa(o.total)}${badge(o.status)}</span></button></li>`;
  }
  function renderFeed(newId) {
    $('#feed').innerHTML = ORDERS.slice(-6).reverse().map(o => feedItem(o, o.id === newId)).join('');
  }

  /* ---------- Vues tableau des graphiques ---------- */
  function table(head, rows, numCols) {
    return `<table class="mini"><thead><tr>${head.map((h, i) => `<th scope="col"${numCols.includes(i) ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${numCols.includes(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function renderTable(kind) {
    if (kind === 'sales') {
      const { A, P } = S;
      $('#salesTable').innerHTML = table([P.kind === 'day' ? 'Jour' : 'Mois', 'Cette période', 'Période précédente', 'Commandes'], A.rev.map((v, i) => [bucketTitle(P, i), fcfa(v), fcfa(A.prev.rev[i]), num(A.cnt[i])]).reverse(), [1, 2, 3]);
    } else if (kind === 'pay') {
      const A = S.A, tot = sum(A.pay) || 1;
      $('#payTable').innerHTML = table(['Moyen', 'Commandes', 'Part', 'Montant'], PAYS.map((p, i) => [p, num(A.pay[i]), pct(A.pay[i] / tot, 0), fcfa(A.payRev[i])]), [1, 2, 3]);
    } else if (kind === 'month') {
      const M = monthly();
      $('#monthTable').innerHTML = table(['Mois', 'Chiffre d’affaires', 'Commandes', 'Panier moyen'], M.rev.map((v, i) => [cap(fDay(fromMn(M.m0 + i), { month: 'long', year: 'numeric' })), fcfa(v), num(M.cnt[i]), fcfa(v / Math.max(1, M.cnt[i]))]).reverse(), [1, 2, 3]);
    } else if (kind === 'heat') {
      const H = heatData();
      $('#heatTable').innerHTML = table(['Jour', 'Commandes', 'Heure la plus active', 'Commandes à cette heure'], H.m.map((row, d) => { const top = row.indexOf(Math.max(...row)); return [DOW[d], num(sum(row)), `${top} h – ${top + 1} h`, num(row[top])]; }), [1, 3]);
    }
  }
  const TABLE_PAIRS = { sales: ['#salesChart', '#salesTable', '#salesLegend'], pay: ['#payChart', '#payTable'], month: ['#monthChart', '#monthTable'], heat: ['#heatChart', '#heatTable'] };

  /* ---------- Commandes ---------- */
  const OV = { q: '', st: 'all', sort: 'date', dir: -1, page: 0 };
  const matchOrder = (o, q) => !q || norm(o.id).includes(q) || norm(CUSTOMERS[o.c].name).includes(q) || norm(o.city).includes(q);
  function ordersList() {
    const q = norm(OV.q.trim().replace(/^#/, ''));
    const base = ORDERS.filter(o => matchOrder(o, q));
    const list = base.filter(o => OV.st === 'all' || o.status === OV.st);
    const key = { id: o => o.at, date: o => o.at, client: o => norm(CUSTOMERS[o.c].name), total: o => o.total }[OV.sort];
    list.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * OV.dir; });
    return { base, list };
  }
  function renderOrders() {
    const { base, list } = ordersList();
    const counts = { all: base.length };
    for (const o of base) counts[o.status] = (counts[o.status] || 0) + 1;
    $('#oChips').innerHTML = [['all', 'Toutes'], ['attente', 'En attente'], ['payee', 'Payées'], ['expediee', 'Expédiées'], ['livree', 'Livrées'], ['annulee', 'Annulées']]
      .map(([k, l]) => `<button class="chip" type="button" data-ost="${k}" aria-pressed="${OV.st === k}">${l}<small>${num(counts[k] || 0)}</small></button>`).join('');
    const pages = Math.max(1, Math.ceil(list.length / 10));
    OV.page = clamp(OV.page, 0, pages - 1);
    const rows = list.slice(OV.page * 10, OV.page * 10 + 10);
    $('#oBody').innerHTML = rows.map(o => {
      const c = CUSTOMERS[o.c];
      const items = o.lines.reduce((s, l) => s + l[1], 0);
      return `<tr class="is-click" data-order="${o.id}"><td><span class="cell-2"><button class="row-btn" type="button" data-order="${o.id}">#${o.id}</button><small class="m-only">${esc(c.name)}</small></span></td><td class="muted hide-m">${dateTime(o.at)}</td><td class="hide-m"><span class="cell-2"><span>${esc(c.name)}</span><small>${esc(o.city)}</small></span></td><td class="hide-m">${items} article${items > 1 ? 's' : ''}</td><td class="hide-m">${o.pay}</td><td>${badge(o.status)}</td><td class="num"><span class="cell-2"><span>${fcfa(o.total)}</span><small class="m-only">${shortDate(o.at)}</small></span></td></tr>`;
    }).join('');
    $('#oEmpty').hidden = list.length > 0;
    $('#oTable').hidden = list.length === 0;
    $('#oRange').textContent = list.length ? `${num(OV.page * 10 + 1)}–${num(OV.page * 10 + rows.length)} sur ${num(list.length)}` : '0 commande';
    $('#oPrev').disabled = OV.page === 0;
    $('#oNext').disabled = OV.page >= pages - 1;
    $$('#oTable th[data-sort]').forEach(th => { if (th.dataset.sort === OV.sort) th.setAttribute('aria-sort', OV.dir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
  }
  function exportOrders(list) {
    if (!list.length) { toast('Aucune commande à exporter : modifiez la recherche ou le filtre de statut.'); return; }
    const rows = [['Commande', 'Date', 'Heure', 'Client', 'Ville', 'Articles', 'Paiement', 'Statut', 'Total (FCFA)']]
      .concat(list.map(o => [o.id, fDay(o.at, { day: '2-digit', month: '2-digit', year: 'numeric' }), fTime(o.at), CUSTOMERS[o.c].name, o.city, o.lines.map(([id, q]) => `${q} x ${PBY[id].name}`).join(' + '), o.pay, STATUS[o.status].label, o.total]));
    download(`commandes-${norm(SET.name).replace(/[^a-z0-9]+/g, '-')}.csv`, rows);
    toast(`${num(list.length)} commande${list.length > 1 ? 's' : ''} exportée${list.length > 1 ? 's' : ''} en CSV.`);
  }
  function download(name, rows) {
    const csv = '﻿' + rows.map(r => r.map(c => { const s = String(c == null ? '' : c); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------- Fiche commande / client ---------- */
  const drawer = $('#drawer');
  const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  function steps(o) {
    const h = hash(o.id);
    // Horaires plausibles et jamais dans le futur : ils se resserrent pour une commande récente.
    const age = Math.max(0, Date.now() - o.at);
    const after = ms => new Date(+o.at + ms);
    const shipMs = Math.min(age * .55, (14 + h % 9) * 36e5 + (h % 50) * 6e4);
    const paid = after(Math.min(age * .25, (8 + h % 35) * 6e4));
    const ship = after(shipMs);
    const done = after(Math.min(age * .9, shipMs + (o.city === 'Douala' ? 5 : 27) * 36e5 + (h % 90) * 6e4));
    const cod = o.pay === 'À la livraison';
    const rank = { attente: 0, payee: 1, expediee: 2, livree: 3, annulee: 0 }[o.status];
    const list = [['Commande reçue', o.at], [cod ? 'Commande confirmée' : `Paiement reçu (${o.pay})`, paid], ['Remise au livreur', ship], [cod ? 'Livrée et encaissée' : 'Livrée', done]];
    if (o.status === 'annulee') return `<li class="is-done"><span class="tl-dot">${icon('i-check')}</span><span><b>${list[0][0]}</b><small>${dateTime(o.at)}</small></span></li><li class="is-now"><span class="tl-dot">${icon('i-x')}</span><span><b>Commande annulée</b><small>Le client a été prévenu par SMS</small></span></li>`;
    return list.map(([label, at], i) => {
      const cls = i <= rank ? 'is-done' : i === rank + 1 ? 'is-now' : 'is-todo';
      const when = i <= rank ? dateTime(at) : i === rank + 1 ? (i === 1 ? (cod ? 'À confirmer par téléphone' : 'En attente de l’opérateur') : i === 2 ? 'À préparer' : 'En cours de livraison') : 'À venir';
      return `<li class="${cls}"><span class="tl-dot">${i <= rank ? icon('i-check') : ''}</span><span><b>${label}</b><small>${when}</small></span></li>`;
    }).join('');
  }
  function openOrder(id) {
    const o = ORDERS.find(x => x.id === id);
    if (!o) return;
    const c = CUSTOMERS[o.c];
    const close = `<button class="icon-btn" type="button" data-close aria-label="Fermer">${icon('i-x')}</button>`;
    $('#drBody').innerHTML = `
      <div class="dr-head"><div><p class="dr-kicker">Commande</p><h2 id="drTitle">#${o.id}</h2><p>${cap(fDay(o.at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} à ${fTime(o.at)}</p></div>${close}</div>
      <div>${badge(o.status)}</div>
      <section class="dr-sec"><h3>Client</h3><button class="dr-box dr-client" type="button" data-client="${c.i}" style="width:100%;border:0;text-align:left;cursor:pointer"><span class="av" aria-hidden="true">${esc(initials(c.name))}</span><span style="flex:1;min-width:0"><b>${esc(c.name)}</b><small>${esc(c.city)} · ${c.phone}</small><small>${num(c.orders)} commande${c.orders > 1 ? 's' : ''} · ${fcfa(c.spent)} au total</small></span>${segBadge(segment(c))}</button></section>
      <section class="dr-sec"><h3>Articles</h3><ul class="items">${o.lines.map(([pid, q]) => { const p = PBY[pid]; return `<li>${thumb(p)}<span><b>${esc(p.name)}</b><small>${q} × ${fcfa(p.price)}</small></span><span class="num">${fcfa(p.price * q)}</span></li>`; }).join('')}</ul>
        <dl class="totals"><div><dt>Sous-total</dt><dd>${fcfa(o.sub)}</dd></div><div><dt>Livraison à ${esc(o.city)}</dt><dd>${o.ship ? fcfa(o.ship) : 'Offerte'}</dd></div><div class="tot"><dt>Total</dt><dd>${fcfa(o.total)}</dd></div></dl></section>
      <section class="dr-sec"><h3>Suivi</h3><ol class="timeline">${steps(o)}</ol></section>
      <section class="dr-sec"><h3>Changer le statut</h3><form class="status-form" data-status-form="${o.id}"><select aria-label="Nouveau statut">${Object.entries(STATUS).map(([k, s]) => `<option value="${k}"${k === o.status ? ' selected' : ''}>${s.label}</option>`).join('')}</select><button class="btn btn-primary" type="submit">Mettre à jour</button></form></section>
      <div class="dr-actions"><button class="btn btn-ghost" type="button" data-wa-client="${c.i}">${icon('i-msg')}Écrire au client sur WhatsApp</button></div>`;
    showDrawer();
  }
  function openClient(i) {
    const c = CUSTOMERS[i];
    if (!c) return;
    const list = ORDERS.filter(o => o.c === i).slice(-6).reverse();
    const close = `<button class="icon-btn" type="button" data-close aria-label="Fermer">${icon('i-x')}</button>`;
    $('#drBody').innerHTML = `
      <div class="dr-head"><div><p class="dr-kicker">Client</p><h2 id="drTitle">${esc(c.name)}</h2><p>${esc(c.city)} · ${c.phone}</p></div>${close}</div>
      <div>${segBadge(segment(c))}</div>
      <dl class="totals dr-box"><div><dt>Commandes</dt><dd>${num(c.orders)}</dd></div><div><dt>Total dépensé</dt><dd>${fcfa(c.spent)}</dd></div><div><dt>Panier moyen</dt><dd>${fcfa(c.spent / Math.max(1, c.orders))}</dd></div><div><dt>Premier achat</dt><dd>${fDay(c.first, { month: 'long', year: 'numeric' })}</dd></div></dl>
      <section class="dr-sec"><h3>Dernières commandes</h3><ul class="feed mini-orders">${list.map(o => feedItem(o)).join('')}</ul></section>
      <div class="dr-actions"><button class="btn btn-ghost" type="button" data-wa-client="${c.i}">${icon('i-msg')}Écrire sur WhatsApp</button></div>`;
    showDrawer();
  }
  function showDrawer() {
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop = 0;
    $('[data-close]', drawer).focus({ preventScroll: true });
  }

  /* ---------- Produits ---------- */
  const PV = { q: '', cat: 'all', low: false };
  function renderProducts(focusSel) {
    const from = dn(new Date()) - 29;
    const sold = {};
    for (const o of ORDERS) {
      if (o.dn < from || o.status === 'annulee') continue;
      for (const [id, q] of o.lines) sold[id] = (sold[id] || 0) + q;
    }
    const counts = { all: PRODUCTS.length };
    PRODUCTS.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
    $('#pChips').innerHTML = [['all', 'Tous'], ...Object.entries(CATS).map(([k, v]) => [k, v.label])]
      .map(([k, l]) => `<button class="chip" type="button" data-pcat="${k}" aria-pressed="${PV.cat === k}">${l}<small>${counts[k] || 0}</small></button>`).join('');
    const lowN = PRODUCTS.filter(p => stockState(p) !== 'ok').length;
    $('#pLow').setAttribute('aria-pressed', String(PV.low));
    $('#pLow').innerHTML = `${icon('i-alert')}À réapprovisionner<small>${lowN}</small>`;
    const q = norm(PV.q.trim());
    const list = PRODUCTS.filter(p => (PV.cat === 'all' || p.cat === PV.cat) && (!PV.low || stockState(p) !== 'ok') && (!q || norm(p.name).includes(q) || norm(p.id).includes(q)));
    $('#pBody').innerHTML = list.map(p => `<tr><td><div class="prod">${thumb(p)}<span class="cell-2"><span>${esc(p.name)}</span><small>${p.id}<span class="m-only"> · ${{ ok: 'En stock', low: 'Stock faible', out: 'Rupture' }[stockState(p)]}</span></small></span></div></td><td class="hide-m">${CATS[p.cat].label}</td><td class="num">${fcfa(p.price)}</td><td class="num hide-m">${num(sold[p.id] || 0)}</td><td class="num"><span class="stepper"><button type="button" data-stock="${p.id}" data-d="-1" aria-label="Retirer un article : ${esc(p.name)}"${p.stock <= 0 ? ' disabled' : ''}>${icon('i-minus')}</button><output aria-label="Stock : ${esc(p.name)}">${p.stock}</output><button type="button" data-stock="${p.id}" data-d="1" aria-label="Ajouter un article : ${esc(p.name)}">${icon('i-plus')}</button></span></td><td class="hide-m">${stockBadge(p)}</td></tr>`).join('');
    $('#pEmpty').hidden = list.length > 0;
    if (focusSel) { const b = $(focusSel); if (b && !b.disabled) b.focus({ preventScroll: true }); else { const other = b && b.closest('.stepper').querySelector('button:not([disabled])'); if (other) other.focus({ preventScroll: true }); } }
  }
  let stockToast;
  function changeStock(id, d) {
    const p = PBY[id];
    const before = stockState(p);
    p.stock = Math.max(0, p.stock + d);
    STOCK_SAVED[id] = p.stock;
    store.set('nimbus-stock', STOCK_SAVED);
    renderProducts(`[data-stock="${id}"][data-d="${d}"]`);
    if (stockState(p) !== before) { refreshStockNotifs(); updateCounts(); }
    clearTimeout(stockToast);
    stockToast = setTimeout(() => toast(`Stock enregistré : ${p.name}, ${p.stock} en stock.`), 650);
  }

  /* ---------- Clients ---------- */
  const CV = { q: '', seg: 'all', sort: 'spent', dir: -1, page: 0 };
  function renderClients() {
    const q = norm(CV.q.trim());
    const base = CUSTOMERS.filter(c => c.first && (!q || norm(c.name).includes(q) || norm(c.city).includes(q)));
    const counts = { all: base.length };
    base.forEach(c => { const s = segment(c); counts[s] = (counts[s] || 0) + 1; });
    $('#cChips').innerHTML = [['all', 'Tous'], ['vip', 'VIP'], ['fidele', 'Fidèles'], ['nouveau', 'Nouveaux'], ['occasionnel', 'Occasionnels']]
      .map(([k, l]) => `<button class="chip" type="button" data-cseg="${k}" aria-pressed="${CV.seg === k}">${l}<small>${num(counts[k] || 0)}</small></button>`).join('');
    const list = base.filter(c => CV.seg === 'all' || segment(c) === CV.seg);
    const key = { name: c => norm(c.name), orders: c => c.orders, spent: c => c.spent, last: c => c.last }[CV.sort];
    list.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * CV.dir; });
    const pages = Math.max(1, Math.ceil(list.length / 10));
    CV.page = clamp(CV.page, 0, pages - 1);
    const rows = list.slice(CV.page * 10, CV.page * 10 + 10);
    $('#cBody').innerHTML = rows.map(c => `<tr class="is-click" data-client="${c.i}"><td><div class="who-cell"><span class="av" aria-hidden="true">${esc(initials(c.name))}</span><span class="cell-2"><button class="row-btn" type="button" data-client="${c.i}">${esc(c.name)}</button><small><span class="hide-m">${c.phone}</span><span class="m-only">${esc(c.city)}</span></small></span></div></td><td class="hide-m">${esc(c.city)}</td><td class="num hide-m">${num(c.orders)}</td><td class="num"><span class="cell-2"><span>${fcfa(c.spent)}</span><small class="m-only">${SEGS[segment(c)].label}</small></span></td><td class="hide-m muted">${relDay(c.last)}</td><td class="hide-m">${segBadge(segment(c))}</td></tr>`).join('');
    $('#cEmpty').hidden = list.length > 0;
    $('#cRange').textContent = list.length ? `${num(CV.page * 10 + 1)}–${num(CV.page * 10 + rows.length)} sur ${num(list.length)}` : '0 client';
    $('#cPrev').disabled = CV.page === 0;
    $('#cNext').disabled = CV.page >= pages - 1;
    $$('#v-clients th[data-sort]').forEach(th => { if (th.dataset.sort === CV.sort) th.setAttribute('aria-sort', CV.dir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
  }

  /* ---------- Analyses ---------- */
  const DOW = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  function monthly() {
    const m1 = mn(new Date()), m0 = m1 - 11;
    const rev = new Array(12).fill(0), cnt = new Array(12).fill(0);
    for (const o of ORDERS) { if (o.status === 'annulee' || o.mn < m0 || o.mn > m1) continue; rev[o.mn - m0] += o.total; cnt[o.mn - m0]++; }
    return { m0, rev, cnt };
  }
  function heatData() {
    const from = dn(new Date()) - 89;
    const m = Array.from({ length: 7 }, () => new Array(24).fill(0));
    for (const o of ORDERS) { if (o.dn < from || o.status === 'annulee') continue; m[(o.at.getDay() + 6) % 7][o.at.getHours()]++; }
    return { m, max: Math.max(...m.flat()) };
  }
  function renderAnalyses() {
    renderMonthChart();
    // Villes
    const m0 = mn(new Date()) - 11;
    const city = {}, cityN = {};
    let tot = 0;
    for (const o of ORDERS) { if (o.status === 'annulee' || o.mn < m0) continue; city[o.city] = (city[o.city] || 0) + o.total; cityN[o.city] = (cityN[o.city] || 0) + 1; tot += o.total; }
    const rows = Object.keys(city).map(k => ({ name: k, v: city[k], n: cityN[k] })).sort((a, b) => b.v - a.v);
    $('#cityBars').innerHTML = barRows(rows, r => tipAttr(r.name, [['s1', fcfa(r.v), 'chiffre d’affaires'], ['', pct(r.v / tot), 'du total'], ['', num(r.n), 'commandes']]));
    // Entonnoir
    const t = dn(new Date());
    let visits = 0, carts = 0, orders = 0, delivered = 0;
    for (let d = t - 29; d <= t; d++) { visits += VISITS[d] || 0; carts += CARTS[d] || 0; }
    for (const o of ORDERS) { if (o.dn < t - 29 || o.status === 'annulee') continue; orders++; if (o.status === 'livree') delivered++; }
    const stages = [['Visites de la boutique', visits, ''], ['Ajouts au panier', carts, `${pct(carts / visits)} des visites`], ['Commandes passées', orders, `${pct(orders / carts)} des paniers`], ['Commandes livrées', delivered, `${pct(delivered / orders)} des commandes`]];
    $('#funnel').innerHTML = stages.map(([name, v, note], i) => `<div class="fn-row" tabindex="0" role="img" aria-label="${esc(`${name} : ${num(v)}${note ? `, ${note}` : ''}`)}"><div class="fn-top"><span>${name}</span><small>${note}</small></div><div class="fn-line"><i class="fn-bar" style="--w:${(v / visits).toFixed(4)}; background: var(--o${i + 1})"></i><b>${num(v)}</b></div></div>`).join('');
    // Carte de chaleur
    const H = heatData();
    let html = '<span></span>';
    for (let h = 0; h < 24; h++) html += `<span class="hd">${h % 6 === 0 ? `${h} h` : ''}</span>`;
    H.m.forEach((row, d) => {
      html += `<span class="rl">${DOW[d].slice(0, 3)}.</span>`;
      row.forEach((v, h) => {
        const q = v === 0 ? 1 : clamp(Math.ceil(v / H.max * 7), 1, 7);
        html += `<span class="cell q${q}"${tipAttr(`${DOW[d]}, ${h} h – ${h + 1} h`, [['', num(v), v > 1 ? 'commandes' : 'commande']])}></span>`;
      });
    });
    $('#heat').innerHTML = html;
    $('#heat').setAttribute('role', 'img');
    const peak = H.m.flat().indexOf(H.max);
    $('#heat').setAttribute('aria-label', `Commandes par jour et par heure. Pic le ${DOW[Math.floor(peak / 24)].toLowerCase()} entre ${peak % 24} h et ${peak % 24 + 1} h. Le détail est disponible dans la vue tableau.`);
    $('#heatScale').innerHTML = `<span>Moins</span><span class="scale-bar">${[1, 2, 3, 4, 5, 6, 7].map(k => `<i class="q${k}"></i>`).join('')}</span><span>Plus</span>`;
    if (S.tables.month) renderTable('month');
    if (S.tables.heat) renderTable('heat');
  }
  function renderMonthChart() {
    const el = $('#monthChart');
    const W = Math.round(el.getBoundingClientRect().width);
    if (!W) return;
    const { m0, rev, cnt } = monthly();
    const H = W > 560 ? 300 : 240, padL = 44, padR = 6, padT = 24, padB = 28;
    const pw = W - padL - padR, ph = H - padT - padB;
    const { max, step } = niceScale(Math.max(...rev));
    const y = v => padT + ph - v / max * ph;
    const band = pw / 12, bw = Math.min(24, band * .56);
    let s = '';
    for (let v = 0; v <= max + step / 2; v += step) {
      const yy = Math.round(y(v)) + .5;
      s += `<line class="${v === 0 ? 'g-base' : 'g-line'}" x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}"/><text class="tick" x="${padL - 8}" y="${yy + 4}" text-anchor="end">${v === 0 ? '0' : compact(v)}</text>`;
    }
    const top = rev.indexOf(Math.max(...rev));
    rev.forEach((v, i) => {
      const x0 = padL + band * i + (band - bw) / 2;
      const h = v / max * ph, y0 = padT + ph - h, r = Math.min(4, h, bw / 2);
      if (h > 0) s += `<path class="col${i === 11 ? ' is-part' : ''}" d="M${x0.toFixed(1)},${(y0 + h).toFixed(1)}V${(y0 + r).toFixed(1)}Q${x0.toFixed(1)},${y0.toFixed(1)} ${(x0 + r).toFixed(1)},${y0.toFixed(1)}H${(x0 + bw - r).toFixed(1)}Q${(x0 + bw).toFixed(1)},${y0.toFixed(1)} ${(x0 + bw).toFixed(1)},${(y0 + r).toFixed(1)}V${(y0 + h).toFixed(1)}Z"/>`;
      if (i === top) s += `<text class="col-val" x="${(x0 + bw / 2).toFixed(1)}" y="${(y0 - 7).toFixed(1)}" text-anchor="middle">${compact(v)}</text>`;
      if (band >= 34 || i % 2 === 1) s += `<text class="tick" x="${(x0 + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(fDay(fromMn(m0 + i), { month: 'short' }))}</text>`;
    });
    rev.forEach((v, i) => {
      const title = cap(fDay(fromMn(m0 + i), { month: 'long', year: 'numeric' })) + (i === 11 ? ' (en cours)' : '');
      s += `<rect class="hit" x="${(padL + band * i).toFixed(1)}" y="${padT}" width="${band.toFixed(1)}" height="${ph}" tabindex="0" role="img" aria-label="${esc(`${title} : ${fcfa(v)}, ${num(cnt[i])} commandes`)}" data-col="${i}"${tipAttr(title, [['s1', fcfa(v), 'chiffre d’affaires'], ['', num(cnt[i]), 'commandes']])}/>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-label="Chiffre d’affaires mensuel sur 12 mois">${s}</svg>`;
    $('#monthSub').textContent = `12 derniers mois, en FCFA. ${cap(fDay(fromMn(m0 + 11), { month: 'long' }))} est en cours.`;
  }

  /* ---------- Notifications ---------- */
  let NOTIFS = [];
  let notifSeq = 0;
  function pushNotif(n) { NOTIFS.unshift(Object.assign({ id: ++notifSeq, unread: true, at: new Date() }, n)); NOTIFS = NOTIFS.slice(0, 30); }
  function refreshStockNotifs() {
    NOTIFS = NOTIFS.filter(n => n.kind !== 'stock');
    PRODUCTS.filter(p => stockState(p) !== 'ok').forEach(p => {
      const out = stockState(p) === 'out';
      NOTIFS.push({ id: ++notifSeq, kind: 'stock', tone: out ? 'crit' : 'warn', ic: out ? 'i-xc' : 'i-alert', title: out ? 'Rupture de stock' : 'Stock faible', text: out ? `${p.name} : plus aucun article` : `${p.name} : ${p.stock} article${p.stock > 1 ? 's' : ''} restant${p.stock > 1 ? 's' : ''}`, at: new Date(Date.now() - 2 * 36e5), unread: true, product: p.id });
    });
    renderNotifs();
  }
  function renderNotifs() {
    const unread = NOTIFS.filter(n => n.unread).length;
    const bc = $('#bellCount');
    bc.hidden = !unread;
    bc.textContent = unread > 9 ? '9+' : unread;
    $('#bellBtn').setAttribute('aria-label', unread ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}` : 'Notifications');
    $('#notifList').innerHTML = NOTIFS.length
      ? NOTIFS.map(n => `<li><button class="np-item${n.unread ? ' is-unread' : ''}" type="button" data-notif="${n.id}"><span class="np-ic${n.tone ? ` is-${n.tone}` : ''}">${icon(n.ic)}</span><span><b>${esc(n.title)}</b><span>${esc(n.text)}</span><time>${ago(n.at)}</time></span><i class="np-dot"></i></button></li>`).join('')
      : '<li class="np-empty">Aucune notification.</li>';
  }
  function setNotifOpen(open) {
    $('#notifPanel').hidden = !open;
    $('#bellBtn').setAttribute('aria-expanded', String(open));
    if (open) renderNotifs();
  }

  /* ---------- Compteurs du menu ---------- */
  function updateCounts() {
    const pending = ORDERS.filter(o => o.status === 'attente' || o.status === 'payee').length;
    $('#navPending').textContent = pending || '';
    const low = PRODUCTS.filter(p => stockState(p) !== 'ok').length;
    $('#navLow').textContent = low || '';
  }

  /* ---------- Navigation ---------- */
  const TITLES = { 'vue-ensemble': 'Vue d’ensemble', commandes: 'Commandes', produits: 'Produits', clients: 'Clients', analyses: 'Analyses', parametres: 'Paramètres' };
  function go(view) {
    if (!TITLES[view]) view = 'vue-ensemble';
    S.view = view;
    $$('.view').forEach(v => { v.hidden = v.id !== `v-${view}`; });
    $$('.nav a').forEach(a => { if (a.dataset.view === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#pageTitle').textContent = TITLES[view];
    document.title = `${TITLES[view]} · Nimbus (démo)`;
    try { history.replaceState(null, '', `#${view}`); } catch (e) { /* rien */ }
    closeSide();
    hideTip();
    window.scrollTo(0, 0);
    renderView();
  }
  function renderView() {
    const v = S.view;
    if (v === 'vue-ensemble') renderOverview();
    else if (v === 'commandes') renderOrders();
    else if (v === 'produits') { $('#pSearch').value = PV.q; renderProducts(); }
    else if (v === 'clients') renderClients();
    else if (v === 'analyses') renderAnalyses();
    else if (v === 'parametres') fillSettings();
  }

  /* Menu latéral sur mobile */
  const side = $('#side');
  function openSide() { side.classList.add('open'); $('#scrim').hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); const a = $('.nav a[aria-current]') || $('.nav a'); a.focus({ preventScroll: true }); }
  function closeSide() { if (!side.classList.contains('open')) return; side.classList.remove('open'); $('#scrim').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); }

  /* ---------- Paramètres ---------- */
  function applySettings() {
    $('#storeName').textContent = SET.name;
    $('#storeCity').textContent = SET.city;
    $('.store-mono').textContent = initials(SET.name) || 'MÉ';
    $('#liveState').classList.toggle('is-off', !SET.live);
    $('#liveTxt').textContent = SET.live ? 'Commandes en direct activées' : 'Commandes en direct en pause';
    $('#livePill').classList.toggle('is-off', !SET.live);
    $('#livePill').lastChild.textContent = SET.live ? 'En direct' : 'En pause';
  }
  function fillSettings() {
    $('#setName').value = SET.name;
    $('#setCity').value = SET.city;
    $('#setPhone').value = SET.phone;
    $('#setLow').value = SET.low;
    $('#setLive').checked = SET.live;
    $('#setDigest').checked = SET.digest;
    $('#setErr').hidden = true;
    $('#setLow').closest('.field').classList.remove('has-err');
    syncThemeUI();
  }
  $('#settingsForm').addEventListener('submit', e => {
    e.preventDefault();
    const low = Number($('#setLow').value);
    const bad = !Number.isInteger(low) || low < 1 || low > 50;
    $('#setLow').closest('.field').classList.toggle('has-err', bad);
    const err = $('#setErr');
    err.hidden = !bad;
    if (bad) { err.textContent = 'Indiquez un nombre entier entre 1 et 50.'; $('#setLow').focus({ preventScroll: true }); return; }
    const name = $('#setName').value.trim() || 'Maison Ébène';
    Object.assign(SET, { name, city: $('#setCity').value.trim(), phone: $('#setPhone').value.trim(), low, live: $('#setLive').checked, digest: $('#setDigest').checked });
    store.set('nimbus-settings', SET);
    applySettings();
    refreshStockNotifs();
    updateCounts();
    scheduleLive();
    toast('Paramètres enregistrés.');
  });
  $('#settingsForm').addEventListener('input', e => { if (e.target.id === 'setLow') { $('#setLow').closest('.field').classList.remove('has-err'); $('#setErr').hidden = true; } });
  let resetArmed;
  $('#resetDemo').addEventListener('click', e => {
    const b = e.currentTarget;
    if (!b.classList.contains('is-armed')) {
      b.classList.add('is-armed');
      b.lastElementChild.textContent = 'Cliquez encore pour confirmer';
      resetArmed = setTimeout(() => { b.classList.remove('is-armed'); b.lastElementChild.textContent = 'Réinitialiser la démo'; }, 4000);
      return;
    }
    clearTimeout(resetArmed);
    ['nimbus-stock', 'nimbus-status', 'nimbus-settings', 'nimbus-tip', 'nimbus-theme'].forEach(k => store.del(k));
    location.reload();
  });

  /* ---------- Recherche rapide (Ctrl + K) ---------- */
  const pal = $('#palette');
  const palInput = $('#palInput');
  let palOpts = [];
  let palSel = 0;
  const PAGES = [['vue-ensemble', 'Vue d’ensemble', 'i-home'], ['commandes', 'Commandes', 'i-bag'], ['produits', 'Produits', 'i-box'], ['clients', 'Clients', 'i-users'], ['analyses', 'Analyses', 'i-chart'], ['parametres', 'Paramètres', 'i-sliders']];
  function palGroups(raw) {
    const q = norm(raw.trim().replace(/^#/, ''));
    const groups = [];
    const pages = PAGES.filter(p => !q || norm(p[1]).includes(q)).map(p => ({ ic: p[2], t: p[1], s: 'Ouvrir la page', run: () => go(p[0]) }));
    const actions = [
      { ic: isDark() ? 'i-sun' : 'i-moon', t: isDark() ? 'Passer en mode clair' : 'Passer en mode sombre', s: 'Apparence', run: () => setTheme(isDark() ? 'light' : 'dark') },
      { ic: 'i-download', t: 'Exporter toutes les commandes', s: 'Fichier CSV pour Excel', run: () => exportOrders(ORDERS.slice().reverse()) },
      { ic: 'i-alert', t: 'Produits à réapprovisionner', s: 'Stock faible ou en rupture', run: () => { PV.low = true; PV.cat = 'all'; PV.q = ''; go('produits'); } },
    ].filter(a => !q || norm(a.t).includes(q));
    if (pages.length) groups.push(['Pages', pages]);
    if (q) {
      const orders = [];
      for (let i = ORDERS.length - 1; i >= 0 && orders.length < 5; i--) { const o = ORDERS[i]; if (norm(o.id).includes(q) || norm(CUSTOMERS[o.c].name).includes(q)) orders.push(o); }
      if (orders.length) groups.push(['Commandes', orders.map(o => ({ ic: 'i-bag', t: `#${o.id} · ${CUSTOMERS[o.c].name}`, s: `${dateTime(o.at)} · ${fcfa(o.total)} · ${STATUS[o.status].label}`, run: () => { go('commandes'); openOrder(o.id); } }))]);
      const prods = PRODUCTS.filter(p => norm(p.name).includes(q) || norm(p.id).includes(q)).slice(0, 5);
      if (prods.length) groups.push(['Produits', prods.map(p => ({ ic: CATS[p.cat].icon, t: p.name, s: `${fcfa(p.price)} · ${p.stock} en stock`, run: () => { PV.q = p.name; PV.cat = 'all'; PV.low = false; go('produits'); } }))]);
      const clients = CUSTOMERS.filter(c => c.first && norm(c.name).includes(q)).sort((a, b) => b.spent - a.spent).slice(0, 5);
      if (clients.length) groups.push(['Clients', clients.map(c => ({ ic: 'i-users', t: c.name, s: `${c.city} · ${num(c.orders)} commande${c.orders > 1 ? 's' : ''} · ${fcfa(c.spent)}`, run: () => { go('clients'); openClient(c.i); } }))]);
    }
    if (actions.length) groups.push(['Actions', actions]);
    return groups;
  }
  function renderPal() {
    const groups = palGroups(palInput.value);
    palOpts = [];
    let html = '';
    groups.forEach(([label, opts]) => {
      html += `<li class="pal-group" role="presentation">${label}</li>`;
      opts.forEach(o => {
        const i = palOpts.push(o) - 1;
        html += `<li class="pal-opt" role="option" id="po-${i}" data-po="${i}" aria-selected="false">${icon(o.ic)}<span><b>${esc(o.t)}</b><small>${esc(o.s)}</small></span><svg class="ic pal-enter" aria-hidden="true"><use href="#i-enter"/></svg></li>`;
      });
    });
    $('#palList').innerHTML = html || `<li class="pal-none">Aucun résultat pour « ${esc(palInput.value.trim())} ». Essayez un numéro de commande, un nom de client ou de produit.</li>`;
    palSel = 0;
    markPal();
  }
  function markPal() {
    $$('.pal-opt').forEach(li => li.setAttribute('aria-selected', String(+li.dataset.po === palSel)));
    const cur = $(`#po-${palSel}`);
    if (cur) { palInput.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
    else palInput.removeAttribute('aria-activedescendant');
  }
  function runPal(i) { const o = palOpts[i]; if (!o) return; pal.close(); o.run(); }
  function openPal() {
    closeSide();
    setNotifOpen(false);
    if (pal.open) return;
    if (drawer.open) drawer.close();
    palInput.value = '';
    renderPal();
    pal.showModal();
    palInput.focus({ preventScroll: true });
  }
  palInput.addEventListener('input', renderPal);
  palInput.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (palOpts.length) { palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palOpts.length) % palOpts.length; markPal(); } }
    else if (e.key === 'Enter') { e.preventDefault(); runPal(palSel); }
  });
  $('#palList').addEventListener('pointermove', e => { const li = e.target.closest('[data-po]'); if (li && +li.dataset.po !== palSel) { palSel = +li.dataset.po; markPal(); } });
  $('#palList').addEventListener('click', e => { const li = e.target.closest('[data-po]'); if (li) runPal(+li.dataset.po); });

  /* Un rendu ne doit pas faire perdre sa place à qui navigue au clavier. */
  const FOCUSABLE = 'a[href], button, input, select, [tabindex]';
  function keepFocus(fn) {
    const root = $('#content');
    const a = document.activeElement;
    const idx = a && root.contains(a) ? $$(FOCUSABLE, root).indexOf(a) : -1;
    fn();
    if (idx >= 0 && !document.contains(a)) { const b = $$(FOCUSABLE, root)[idx]; if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- Commandes en direct ---------- */
  let liveTimer;
  const LR = Math.random;
  function scheduleLive() {
    clearTimeout(liveTimer);
    if (!SET.live) return;
    liveTimer = setTimeout(() => { if (!document.hidden) liveOrder(); scheduleLive(); }, 12000 + LR() * 7000);
  }
  function liveOrder() {
    const now = new Date();
    if (!PRODUCTS.some(p => p.stock > 0)) return;
    const c = pickCustomer(LR);
    const o = makeOrder(now, c, LR, true);
    o.status = LR() < .5 ? 'attente' : 'payee';
    o.id = `ME-${21400 + ORDERS.length}`;
    ORDERS.push(o);
    const td = dn(now);
    VISITS[td] = (VISITS[td] || 0) + Math.round(30 + LR() * 25);
    CARTS[td] = (CARTS[td] || 0) + Math.round(3 + LR() * 3);
    o.lines.forEach(([id, q]) => {
      const p = PBY[id];
      const before = stockState(p);
      p.stock = Math.max(0, p.stock - q);
      if (stockState(p) !== before) refreshStockNotifs();
    });
    computeCustomers();
    pushNotif({ kind: 'order', tone: 'good', ic: 'i-bag', title: 'Nouvelle commande', text: `#${o.id} · ${c.name}, ${c.city} · ${fcfa(o.total)}`, order: o.id });
    renderNotifs();
    updateCounts();
    keepFocus(() => {
      if (S.view === 'vue-ensemble') renderOverview(o.id);
      else if (S.view === 'commandes') renderOrders();
      else if (S.view === 'clients') renderClients();
      else if (S.view === 'produits') renderProducts();
      else if (S.view === 'analyses') renderAnalyses();
    });
    if (tipEl && !document.contains(tipEl)) hideTip();
    if (!$$('dialog[open]').length) toast(`Nouvelle commande #${o.id} · ${c.name}, ${c.city} · ${fcfa(o.total)}`, { label: 'Voir', fn: () => openOrder(o.id) });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleLive(); });

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const nav = t.closest('[data-view]');
    if (nav) { e.preventDefault(); go(nav.dataset.view); return; }
    const per = t.closest('[data-period]');
    if (per) { S.period = per.dataset.period; if (S.hideSalesTip) S.hideSalesTip(); renderOverview(); return; }
    const tb = t.closest('[data-table]');
    if (tb) {
      const k = tb.dataset.table;
      S.tables[k] = !S.tables[k];
      tb.setAttribute('aria-pressed', String(S.tables[k]));
      const [chart, tbl, extra] = TABLE_PAIRS[k];
      $(chart).hidden = S.tables[k];
      $(tbl).hidden = !S.tables[k];
      if (extra) $(extra).hidden = S.tables[k];
      if (S.tables[k]) renderTable(k);
      else if (k === 'sales') renderSalesChart();
      else if (k === 'pay') fitPayLabels();
      else if (k === 'month') renderMonthChart();
      return;
    }
    const ord = t.closest('[data-order]');
    if (ord) { openOrder(ord.dataset.order); return; }
    const cli = t.closest('[data-client]');
    if (cli) { openClient(+cli.dataset.client); return; }
    const ost = t.closest('[data-ost]');
    if (ost) { OV.st = ost.dataset.ost; OV.page = 0; renderOrders(); return; }
    const ths = t.closest('th[data-sort] .sort');
    if (ths) {
      const th = ths.closest('th');
      const k = th.dataset.sort;
      const V = th.closest('#v-clients') ? CV : OV;
      if (V.sort === k) V.dir *= -1; else { V.sort = k; V.dir = k === 'client' || k === 'name' ? 1 : -1; }
      V.page = 0;
      if (V === CV) renderClients(); else renderOrders();
      return;
    }
    if (t.closest('#oPrev')) { OV.page--; renderOrders(); return; }
    if (t.closest('#oNext')) { OV.page++; renderOrders(); return; }
    if (t.closest('#cPrev')) { CV.page--; renderClients(); return; }
    if (t.closest('#cNext')) { CV.page++; renderClients(); return; }
    if (t.closest('#oExport')) { exportOrders(ordersList().list); return; }
    if (t.closest('#oClear')) { OV.q = ''; OV.st = 'all'; $('#oSearch').value = ''; renderOrders(); return; }
    const pc = t.closest('[data-pcat]');
    if (pc) { PV.cat = pc.dataset.pcat; renderProducts(); return; }
    if (t.closest('#pLow')) { PV.low = !PV.low; renderProducts(); return; }
    const stk = t.closest('[data-stock]');
    if (stk) { changeStock(stk.dataset.stock, +stk.dataset.d); return; }
    const cs = t.closest('[data-cseg]');
    if (cs) { CV.seg = cs.dataset.cseg; CV.page = 0; renderClients(); return; }
    const ts = t.closest('[data-theme-set]');
    if (ts) { setTheme(ts.dataset.themeSet); return; }
    if (t.closest('#themeBtn')) { setTheme(isDark() ? 'light' : 'dark'); return; }
    if (t.closest('#searchBtn')) { openPal(); return; }
    if (t.closest('#bellBtn')) { setNotifOpen($('#notifPanel').hidden); return; }
    if (t.closest('#readAll')) { NOTIFS.forEach(n => { n.unread = false; }); renderNotifs(); return; }
    const nt = t.closest('[data-notif]');
    if (nt) {
      const n = NOTIFS.find(x => x.id === +nt.dataset.notif);
      if (!n) return;
      n.unread = false;
      setNotifOpen(false);
      renderNotifs();
      if (n.order) openOrder(n.order);
      else if (n.product) { PV.low = true; PV.cat = 'all'; PV.q = ''; go('produits'); }
      return;
    }
    if (t.closest('#menuBtn')) { openSide(); return; }
    if (t.closest('#sideClose') || t.closest('#scrim')) { closeSide(); $('#menuBtn').focus({ preventScroll: true }); return; }
    if (t.closest('#storeBtn')) { toast('Démo : une seule boutique est reliée à ce compte.'); return; }
    if (t.closest('#meBtn')) { toast('Connectée en tant qu’Aïcha Nkoulou, gérante de la boutique.'); return; }
    if (t.closest('#tipClose')) { $('#tipBanner').hidden = true; store.set('nimbus-tip', 1); return; }
    if (t.closest('#exportSummary')) {
      const { A, P } = S;
      download(`synthese-${P.p}.csv`, [[P.kind === 'day' ? 'Jour' : 'Mois', 'Chiffre d’affaires (FCFA)', 'Commandes', 'Visites', 'Période précédente (FCFA)']].concat(A.rev.map((v, i) => [bucketTitle(P, i), v, A.cnt[i], A.visits[i], A.prev.rev[i]])));
      toast('Synthèse de la période exportée en CSV.');
      return;
    }
    const wa = t.closest('[data-wa-client]');
    if (wa) { toast(`Démo : WhatsApp s’ouvrirait avec un message prêt pour ${CUSTOMERS[+wa.dataset.waClient].name}.`); return; }
    if (t.closest('[data-close]')) { const d = t.closest('dialog'); if (d) d.close(); return; }
    if (!$('#notifPanel').hidden && !t.closest('.notif-wrap')) setNotifOpen(false);
  });

  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-status-form]');
    if (!f) return;
    e.preventDefault();
    const o = ORDERS.find(x => x.id === f.dataset.statusForm);
    const v = $('select', f).value;
    if (!o || v === o.status) { toast('Ce statut est déjà enregistré.'); return; }
    o.status = v;
    STATUS_MAP[o.id] = v;
    store.set('nimbus-status', { day: TODAY, map: STATUS_MAP });
    computeCustomers();
    updateCounts();
    renderView();
    openOrder(o.id);
    toast(`Commande #${o.id} : ${STATUS[v].label.toLowerCase()}.`);
  });

  /* Recherche dans les listes */
  let searchT;
  const debounced = fn => { clearTimeout(searchT); searchT = setTimeout(fn, 120); };
  $('#oSearch').addEventListener('input', e => { OV.q = e.target.value; OV.page = 0; debounced(renderOrders); });
  $('#pSearch').addEventListener('input', e => { PV.q = e.target.value; debounced(renderProducts); });
  $('#cSearch').addEventListener('input', e => { CV.q = e.target.value; CV.page = 0; debounced(renderClients); });

  /* Fenêtres : fond cliquable seulement si l'appui a commencé sur le fond. */
  $$('dialog').forEach(d => {
    let downOnBackdrop = false;
    d.addEventListener('pointerdown', e => { downOnBackdrop = e.target === d; });
    d.addEventListener('click', e => { if (e.target === d && downOnBackdrop) d.close(); });
  });

  /* Clavier */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (pal.open) pal.close(); else openPal(); return; }
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    if (e.key === '/' && !typing && !$$('dialog[open]').length) { e.preventDefault(); openPal(); return; }
    if (e.key === 'Escape') {
      if (!$('#notifPanel').hidden) { setNotifOpen(false); $('#bellBtn').focus({ preventScroll: true }); }
      if (side.classList.contains('open')) { closeSide(); $('#menuBtn').focus({ preventScroll: true }); }
      if (tipEl) hideTip();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (tipEl && !(e.target.closest && e.target.closest('[data-tip]'))) hideTip();
    if (S.hideSalesTip && !(e.target.closest && e.target.closest('#salesChart'))) S.hideSalesTip();
  });

  /* Redessin des graphiques quand la largeur change */
  let lastW = 0, rz;
  new ResizeObserver(entries => {
    const w = Math.round(entries[0].contentRect.width);
    if (w === lastW) return;
    lastW = w;
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => {
      if (S.view === 'vue-ensemble') { renderSalesChart(); drawSparks(); fitPayLabels(); }
      else if (S.view === 'analyses') renderMonthChart();
    });
  }).observe($('#content'));

  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) $('.search-btn kbd').textContent = '⌘ K';

  /* ---------- Démarrage ---------- */
  applySettings();
  syncThemeUI();
  refreshStockNotifs();
  const lastPaid = ORDERS.filter(o => o.status === 'payee').pop();
  if (lastPaid) pushNotif({ kind: 'pay', tone: 'good', ic: 'i-wallet', title: 'Paiement reçu', text: `#${lastPaid.id} · ${CUSTOMERS[lastPaid.c].name} · ${fcfa(lastPaid.total)} par ${lastPaid.pay}`, at: new Date(+lastPaid.at + 15 * 6e4), order: lastPaid.id });
  renderNotifs();
  updateCounts();
  $('#tipBanner').hidden = !!store.get('nimbus-tip', 0);
  go(location.hash.slice(1) || 'vue-ensemble');
  scheduleLive();
})();
