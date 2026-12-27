/* Le Baobab, démo de restaurant et chambres (SIPA Tech Solutions). Données fictives. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nb = s => String(s).replace(/[   ]/g, ' ');
  const money = n => nb(Math.round(n).toLocaleString('fr-FR')) + ' FCFA';
  const moneyEn = n => Math.round(n).toLocaleString('en-US') + ' FCFA';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  /* ---------- Langue ---------- */
  let lang = store.get('baobab-lang', 'fr') === 'en' ? 'en' : 'fr';
  const L = (fr, en) => (lang === 'en' ? en : fr);
  const price = n => (lang === 'en' ? moneyEn(n) : money(n));

  /* Heure de Douala (UTC+1, sans heure d'été) */
  function doualaNow() {
    const n = new Date();
    return new Date(n.getTime() + (n.getTimezoneOffset() + 60) * 60000);
  }
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function hourLabel(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (lang === 'en') {
      const h12 = h % 12 || 12;
      return `${h12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
    }
    return `${h} h${m ? ' ' + pad(m) : ''}`;
  }
  const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const longDay = d => (lang === 'en' ? `${DAYS_EN[d.getDay()]} ${MONTHS_EN[d.getMonth()]} ${d.getDate()}` : `${DAYS_FR[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()]}`);

  /* ---------- Petits outils ---------- */
  function scrollToEl(el) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - ($('.top').offsetHeight + 8);
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    const host = $$('dialog[open]').pop() || document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3600);
  }
  const ic = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const phoneOk = v => /^(\+?237)?6\d{8}$/.test(v.replace(/[\s.-]/g, ''));

  /* ---------- Données ---------- */
  const DISHES = [
    { id: 'ndole', cat: 'plats', price: 6500, tag: ['Plat du jour', "Today's special"], fr: 'Ndolé crevettes et plantains', en: 'Ndolé with prawns and plantains',
      dfr: 'Feuilles de ndolé et arachides mijotées, crevettes sautées, plantains vapeur.', den: 'Bitterleaf and peanut stew, sautéed prawns, steamed plantains.' },
    { id: 'poulet', cat: 'plats', price: 5500, fr: 'Poulet braisé, riz sauté', en: 'Grilled chicken, fried rice',
      dfr: 'Cuisse marinée au gingembre et à l’ail, braisée au feu de bois.', den: 'Ginger and garlic marinated leg, grilled over a wood fire.' },
    { id: 'graine', cat: 'plats', price: 5000, fr: 'Sauce graine au bœuf', en: 'Palm nut soup with beef',
      dfr: 'Noix de palme mijotées, bœuf tendre et légumes, avec riz ou couscous de manioc.', den: 'Slow-cooked palm nut sauce, tender beef and greens, with rice or cassava fufu.' },
    { id: 'mijote', cat: 'plats', price: 5000, fr: 'Poulet mijoté du chef', en: 'Chef’s chicken stew',
      dfr: 'Poulet fermier, pommes de terre et herbes fraîches, mijoté trois heures.', den: 'Free-range chicken, potatoes and fresh herbs, simmered for three hours.' },
    { id: 'poisson', cat: 'grill', price: 8000, tag: ['À partager', 'To share'], fr: 'Bar braisé et brochettes', en: 'Grilled sea bass and skewers',
      dfr: 'Bar entier braisé, brochettes de poulet aux poivrons, riz à la tomate.', den: 'Whole grilled sea bass, chicken and pepper skewers, tomato rice.' },
    { id: 'soya', cat: 'grill', price: 2500, hot: true, fr: 'Soya', en: 'Soya beef skewers',
      dfr: 'Brochettes de bœuf au kankankan, oignon rouge et citron vert.', den: 'Beef skewers with kankankan spice, red onion and lime.' },
    { id: 'tilapia', cat: 'grill', price: 7000, hot: true, fr: 'Tilapia braisé entier', en: 'Whole grilled tilapia',
      dfr: 'Mariné aux épices, cuit sur la braise, avec bâtons de manioc ou plantains.', den: 'Spice-marinated, cooked over embers, with cassava sticks or plantains.' },
    { id: 'plantains', cat: 'acc', price: 1000, veg: true, fr: 'Plantains mûrs frits', en: 'Fried ripe plantains',
      dfr: 'La portion, dorée et fondante.', den: 'One portion, golden and soft.' },
    { id: 'manioc', cat: 'acc', price: 1500, veg: true, fr: 'Manioc, igname et plantain', en: 'Cassava, yam and plantain',
      dfr: 'L’assortiment vapeur pour accompagner les sauces.', den: 'A steamed selection to go with the stews.' },
    { id: 'riz', cat: 'acc', price: 2000, veg: true, fr: 'Riz jollof et plantains', en: 'Jollof rice and plantains',
      dfr: 'Riz à la tomate et aux épices, cubes de plantain frit.', den: 'Spiced tomato rice, fried plantain cubes.' },
    { id: 'beignets', cat: 'matin', price: 1500, fr: 'Beignets, bouillie et pain', en: 'Fritters, corn porridge and bread',
      dfr: 'Le petit-déjeuner de Douala, servi de 7 h à 11 h.', den: 'The Douala breakfast, served from 7 to 11 am.' },
    { id: 'folere', cat: 'matin', price: 1000, veg: true, fr: 'Jus de foléré maison', en: 'Homemade hibiscus juice',
      dfr: 'Fleurs d’hibiscus, gingembre et menthe, servi bien frais.', den: 'Hibiscus flowers, ginger and mint, served ice cold.' },
    { id: 'carafe', cat: 'matin', price: 3500, veg: true, fr: 'Foléré en carafe', en: 'Hibiscus juice carafe',
      dfr: 'Un litre, pour toute la table.', den: 'One litre, for the whole table.' },
  ];
  const byId = id => DISHES.find(d => d.id === id);
  const ZONES = [['Akwa', 500], ['Bonanjo', 1000], ['Bali', 1000], ['Deido', 1000], ['Bonapriso', 1500], ['Bonamoussadi', 2000], ['Makepe', 2000], ['Logpom', 2500], ['Kotto', 2500]];
  const ROOMS = [
    { id: 'standard', price: 25000, cap: 2, img: 'ch-standard', fr: 'Chambre Standard', en: 'Standard room',
      sfr: '2 lits simples ou 1 lit double, 18 m²', sen: '2 single beds or 1 double, 18 m²', amen: ['clim', 'wifi', 'tv', 'pdj'] },
    { id: 'confort', price: 35000, cap: 3, img: 'ch-confort', fr: 'Chambre Confort', en: 'Comfort room',
      sfr: '1 grand lit et un bureau, 24 m²', sen: '1 king bed and a desk, 24 m²', amen: ['clim', 'wifi', 'tv', 'pdj'] },
    { id: 'suite', price: 55000, cap: 4, img: 'ch-suite', fr: 'Suite Baobab', en: 'Baobab suite',
      sfr: 'Chambre et salon sur la cour, 40 m²', sen: 'Bedroom and lounge on the courtyard, 40 m²', amen: ['clim', 'wifi', 'tv', 'pdj', 'parking'] },
  ];
  const AMEN = { clim: ['i-snow', 'Climatisation', 'Air conditioning'], wifi: ['i-wifi', 'Wi-Fi', 'Wi-Fi'], tv: ['i-tv', 'TV', 'TV'],
    pdj: ['i-coffee', 'Petit-déjeuner', 'Breakfast'], parking: ['i-car', 'Parking', 'Parking'] };
  const GALLERY = [
    { img: 'gal-bar', r: [3, 4], fr: 'Le bar, à la tombée de la nuit', en: 'The bar at dusk' },
    { img: 'gal-groupe', r: [3, 4], fr: 'Un déjeuner entre amis', en: 'Lunch with friends' },
    { img: 'gal-grill', r: [4, 3], fr: 'Le tilapia sur la braise', en: 'Tilapia over the embers' },
    { img: 'gal-buffet', r: [4, 3], fr: 'Le buffet du dimanche', en: 'The Sunday buffet' },
    { img: 'gal-diner', r: [3, 4], fr: 'Un dîner en terrasse', en: 'Dinner on the terrace' },
    { img: 'gal-sourire', r: [3, 4], fr: 'Le plateau à partager', en: 'A platter to share' },
  ];
  /* jour de la semaine (0 = dimanche) -> [ouverture, fermeture] en minutes ; la fermeture peut passer minuit */
  const OPEN = { 0: [720, 1320], 1: [660, 1380], 2: [660, 1380], 3: [660, 1380], 4: [660, 1380], 5: [660, 1500], 6: [660, 1500] };

  /* ---------- Ouvert maintenant ? ---------- */
  function renderStatus() {
    const now = doualaNow();
    const day = now.getDay();
    const min = now.getHours() * 60 + now.getMinutes();
    const [o, c] = OPEN[day];
    const [, yc] = OPEN[(day + 6) % 7];
    let open = false, text;
    if (yc > 1440 && min < yc - 1440) { open = true; text = L(`Ouvert jusqu'à ${hourLabel(yc - 1440)}`, `Open until ${hourLabel(yc - 1440)}`); }
    else if (min >= o && min < c) { open = true; text = L(`Ouvert jusqu'à ${hourLabel(c)}`, `Open until ${hourLabel(c)}`); }
    else if (min < o) text = L(`Fermé, ouvre à ${hourLabel(o)}`, `Closed, opens at ${hourLabel(o)}`);
    else text = L(`Fermé, ouvre demain à ${hourLabel(OPEN[(day + 1) % 7][0])}`, `Closed, opens tomorrow at ${hourLabel(OPEN[(day + 1) % 7][0])}`);
    const s = $('#status');
    s.classList.toggle('is-closed', !open);
    s.querySelector('span').textContent = text;
  }

  function renderHours() {
    const rows = [
      [[1, 2, 3, 4], ['Lundi – jeudi', 'Monday – Thursday'], 1],
      [[5, 6], ['Vendredi – samedi', 'Friday – Saturday'], 5],
      [[0], ['Dimanche', 'Sunday'], 0],
    ];
    const today = doualaNow().getDay();
    $('#hours').innerHTML = rows.map(([days, label, k]) => {
      const [o, c] = OPEN[k];
      const isToday = days.includes(today);
      return `<tr${isToday ? ` class="is-today"` : ''}><th scope="row"${isToday ? ` data-label="${L("Aujourd'hui", 'Today')}"` : ''}>${L(label[0], label[1])}</th><td>${hourLabel(o)} – ${hourLabel(c)}</td></tr>`;
    }).join('');
  }

  /* ---------- Menu et commande ---------- */
  const cart = new Map();
  let cat = 'tout';

  function footHtml(d) {
    const q = cart.get(d.id) || 0;
    const ctl = q
      ? `<span class="qty"><button type="button" data-q="-1" aria-label="${L('Retirer un', 'Remove one')}">${ic('i-minus')}</button><output>${q}</output><button type="button" data-q="1" aria-label="${L('Ajouter un', 'Add one')}">${ic('i-plus')}</button></span>`
      : `<button class="add" type="button" data-q="1">${ic('i-plus')}${L('Ajouter', 'Add')}</button>`;
    return `<span class="price">${price(d.price)}</span>${ctl}`;
  }
  function dishHtml(d, i) {
    const meta = [d.hot ? `<span class="m-hot">${ic('i-flame')}${L('Épicé', 'Spicy')}</span>` : '', d.veg ? `<span class="m-veg">${ic('i-leaf')}${L('Végétarien', 'Vegetarian')}</span>` : ''].join('');
    return `<article class="dish${reduce ? '' : ' is-in'}" data-id="${d.id}" style="animation-delay:${Math.min(i, 8) * 45}ms">
      <div class="dish-img"><img src="img/${d.id}-360.webp" srcset="img/${d.id}-360.webp 360w, img/${d.id}-600.webp 600w" sizes="(max-width: 640px) 116px, 320px" width="360" height="270" alt="" loading="lazy" /></div>
      ${d.tag ? `<span class="dish-tag">${L(d.tag[0], d.tag[1])}</span>` : ''}
      <div class="dish-body"><h3>${L(d.fr, d.en)}</h3><p class="dish-desc">${L(d.dfr, d.den)}</p>${meta ? `<p class="dish-meta">${meta}</p>` : ''}
      <div class="dish-foot">${footHtml(d)}</div></div></article>`;
  }
  function renderDishes() {
    const list = DISHES.filter(d => cat === 'tout' || d.cat === cat);
    $('#dishes').innerHTML = list.map(dishHtml).join('');
  }
  function refreshDish(id) {
    const card = $(`.dish[data-id="${id}"]`);
    if (card) card.querySelector('.dish-foot').innerHTML = footHtml(byId(id));
  }
  function setQty(id, q) {
    if (q <= 0) cart.delete(id); else cart.set(id, Math.min(q, 30));
    refreshDish(id);
    renderCart();
  }
  const count = () => [...cart.values()].reduce((a, b) => a + b, 0);
  const subtotal = () => [...cart].reduce((s, [id, q]) => s + byId(id).price * q, 0);
  function renderCart(bump) {
    const n = count();
    const bar = $('#cartbar');
    bar.hidden = n === 0;
    $('#cartCount').textContent = L(`${n} article${n > 1 ? 's' : ''}`, `${n} item${n > 1 ? 's' : ''}`);
    $('#cartSum').textContent = price(subtotal());
    if (bump && !reduce) { bar.classList.remove('is-bump'); void bar.offsetWidth; bar.classList.add('is-bump'); }
    if ($('#cartDlg').open) renderLines();
  }

  $('#cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    selectCat(b);
  });
  $('#cats').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const tabs = $$('#cats [data-cat]');
    let i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[i].focus();
    selectCat(tabs[i]);
  });
  function selectCat(b) {
    $$('#cats [data-cat]').forEach(t => { const on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    cat = b.dataset.cat;
    renderDishes();
  }
  $('#dishes').addEventListener('click', e => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    const id = b.closest('.dish').dataset.id;
    const step = +b.dataset.q;
    const before = cart.get(id) || 0;
    setQty(id, before + step);
    if (step > 0) renderCart(true);
    if (before === 0 && step > 0) {
      const q = $(`.dish[data-id="${id}"] .qty [data-q="1"]`);
      if (q) q.focus();
    } else if (before === 1 && step < 0) {
      const a = $(`.dish[data-id="${id}"] .add`);
      if (a) a.focus();
    }
  });
  $('[data-add]').addEventListener('click', e => {
    const id = e.currentTarget.dataset.add;
    setQty(id, (cart.get(id) || 0) + 1);
    renderCart(true);
    toast(L(`Ajouté : ${byId(id).fr}.`, `Added: ${byId(id).en}.`));
  });

  /* Panneau de commande */
  const dlg = $('#cartDlg');
  $('#oZone').innerHTML = ZONES.map(([z, f]) => `<option value="${z}">${z} (${money(f)})</option>`).join('');
  const mode = () => $('input[name="mode"]:checked', dlg).value;
  const fee = () => (mode() === 'livraison' ? ZONES.find(z => z[0] === $('#oZone').value)[1] : 0);
  function renderLines() {
    $('#lines').innerHTML = [...cart].map(([id, q]) => {
      const d = byId(id);
      return `<li class="line" data-id="${id}"><img src="img/${id}-360.webp" alt="" width="54" height="54" /><p><b>${L(d.fr, d.en)}</b><small>${price(d.price * q)}</small></p>
        <span class="qty"><button type="button" data-q="-1" aria-label="${L('Retirer un', 'Remove one')}">${ic('i-minus')}</button><output>${q}</output><button type="button" data-q="1" aria-label="${L('Ajouter un', 'Add one')}">${ic('i-plus')}</button></span></li>`;
    }).join('') || `<li class="line-empty">${L('Votre commande est vide.', 'Your order is empty.')}</li>`;
    const f = fee();
    $('#deliv').hidden = mode() !== 'livraison';
    $('#oFeeRow').hidden = !f;
    $('#oSub').textContent = price(subtotal());
    $('#oFee').textContent = price(f);
    $('#oTotal').textContent = price(subtotal() + f);
  }
  $('#cartOpen').addEventListener('click', () => {
    $('#orderSent').hidden = true;
    $('#orderSend').hidden = false;
    renderLines();
    dlg.showModal();
  });
  $('#lines').addEventListener('click', e => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    const id = b.closest('.line').dataset.id;
    setQty(id, (cart.get(id) || 0) + +b.dataset.q);
  });
  dlg.addEventListener('change', e => { if (e.target.name === 'mode' || e.target.id === 'oZone') renderLines(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  dlg.addEventListener('close', () => {
    if (!$('#orderSent').hidden) { cart.clear(); renderDishes(); renderCart(); }
  });
  function markField(input, bad) { input.closest('.field').classList.toggle('is-bad', bad); return bad; }
  $('#orderForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!count()) return;
    const name = $('#oName'), phone = $('#oPhone'), mark = $('#oLandmark');
    const bad = [
      markField(name, name.value.trim().length < 2) && name,
      markField(phone, !phoneOk(phone.value)) && phone,
      mode() === 'livraison' && markField(mark, mark.value.trim().length < 3) && mark,
    ].filter(Boolean);
    if (mode() !== 'livraison') markField(mark, false);
    if (bad.length) { bad[0].focus(); return; }
    const lines = [...cart].map(([id, q]) => `• ${q} × ${L(byId(id).fr, byId(id).en)} (${price(byId(id).price * q)})`).join('\n');
    const how = mode() === 'livraison'
      ? L(`Livraison à ${$('#oZone').value}, repère : ${mark.value.trim()}.`, `Delivery to ${$('#oZone').value}, landmark: ${mark.value.trim()}.`)
      : L('À emporter.', 'Pickup.');
    const msg = L(`Bonjour Le Baobab, je voudrais commander :\n${lines}\n${how}\nTotal : ${price(subtotal() + fee())}\nNom : ${name.value.trim()}, tél. ${phone.value.trim()}`,
      `Hello Le Baobab, I'd like to order:\n${lines}\n${how}\nTotal: ${price(subtotal() + fee())}\nName: ${name.value.trim()}, phone ${phone.value.trim()}`);
    const b = $('#orderMsg');
    b.textContent = msg;
    b.dataset.time = clock(doualaNow());
    b.classList.add('is-sent');
    $('#orderSent').hidden = false;
    $('#orderSend').hidden = true;
    $('#orderSent').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    toast(L('Démo : sur un vrai site, la commande part sur le WhatsApp du restaurant.', "Demo: on a real site, the order goes to the restaurant's WhatsApp."));
  });

  /* ---------- Réservation de table ---------- */
  const SLOTS = [['Midi', 'Lunch', [720, 750, 780, 810]], ['Soir', 'Dinner', [1140, 1170, 1200, 1230, 1260, 1290]]];
  let guests = 2;
  let dayIdx = 0;
  let slotMin = 1200;
  const resaDays = () => { const t = doualaNow(); return Array.from({ length: 7 }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)); };
  /* quelques créneaux « complets », toujours les mêmes pour un jour donné */
  const isFull = (d, m) => { let h = 7; for (const c of ymd(d) + m) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 6 === 0; };
  function slotDisabled(d, m) {
    const [o, c] = OPEN[d.getDay()];
    if (m < o || m > c - 60) return true;
    if (dayIdx === 0) { const n = doualaNow(); if (m < n.getHours() * 60 + n.getMinutes() + 30) return true; }
    return isFull(d, m);
  }
  function renderDays() {
    const days = resaDays();
    $('#days').innerHTML = days.map((d, i) => `<label><input type="radio" name="day" value="${i}"${i === dayIdx ? ' checked' : ''} /><span><small>${i === 0 ? L('Auj.', 'Today') : L(DAYS_FR[d.getDay()].slice(0, 3) + '.', DAYS_EN[d.getDay()].slice(0, 3))}</small><b>${d.getDate()}</b></span></label>`).join('');
  }
  function renderSlots() {
    const d = resaDays()[dayIdx];
    let firstFree = null, keep = false;
    const html = SLOTS.map(([fr, en, mins]) => `<div class="slot-group"><p>${L(fr, en)}</p><div class="slot-list">${mins.map(m => {
      const off = slotDisabled(d, m);
      if (!off && firstFree === null) firstFree = m;
      if (!off && m === slotMin) keep = true;
      return `<label><input type="radio" name="slot" value="${m}"${off ? ' disabled' : ''} /><span title="${off ? L('Complet ou passé', 'Full or past') : ''}">${pad(Math.floor(m / 60))}:${pad(m % 60)}</span></label>`;
    }).join('')}</div></div>`).join('');
    $('#slots').innerHTML = html;
    if (!keep) slotMin = firstFree;
    const sel = slotMin !== null && $(`#slots input[value="${slotMin}"]`);
    if (sel) sel.checked = true;
    renderResaMsg();
  }
  const ZONE_TXT = { salle: ['en salle', 'indoors'], terrasse: ['en terrasse', 'on the terrace'], salon: ['dans le salon privé', 'in the private room'] };
  const OCC_TXT = { anniv: [' C’est pour un anniversaire.', ' It’s for a birthday.'], affaires: [' C’est un repas d’affaires.', ' It’s a business lunch.'], famille: [' C’est un repas en famille.', ' It’s a family meal.'] };
  function resaText() {
    const d = resaDays()[dayIdx];
    const when = dayIdx === 0 ? L("aujourd'hui", 'today') : dayIdx === 1 ? L('demain', 'tomorrow') : (lang === 'en' ? 'on ' : '') + longDay(d);
    const time = slotMin === null ? '…' : `${pad(Math.floor(slotMin / 60))}:${pad(slotMin % 60)}`;
    const zone = ZONE_TXT[$('input[name="zone"]:checked').value];
    const occ = OCC_TXT[$('#rOcc').value];
    const name = $('#rName').value.trim() || '…';
    const phone = $('#rPhone').value.trim() || '…';
    return L(`Bonjour Le Baobab, je souhaite réserver une table pour ${guests} personne${guests > 1 ? 's' : ''} ${zone[0]} ${when} à ${time}.${occ ? occ[0] : ''}\nNom : ${name}\nTél. : ${phone}`,
      `Hello Le Baobab, I'd like to book a table for ${guests} ${guests > 1 ? 'people' : 'person'} ${zone[1]} ${when} at ${time}.${occ ? occ[1] : ''}\nName: ${name}\nPhone: ${phone}`);
  }
  function renderResaMsg() {
    const b = $('#resaMsg');
    b.textContent = resaText();
    b.dataset.time = clock(doualaNow());
    b.classList.remove('is-sent');
    b.classList.add('is-typing');
    $('#resaReply').hidden = true;
  }
  $('#days').addEventListener('change', e => { dayIdx = +e.target.value; renderSlots(); });
  $('#slots').addEventListener('change', e => { slotMin = +e.target.value; renderResaMsg(); });
  $('#resaForm').addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    guests = Math.max(1, Math.min(40, guests + +b.dataset.step));
    $('#guests').value = guests;
    $('#bigGroup').hidden = guests < 11;
    if (guests >= 11) $('input[name="zone"][value="salon"]').checked = true;
    renderResaMsg();
  });
  $('#resaForm').addEventListener('input', e => {
    if (e.target.closest('.field')) e.target.closest('.field').classList.remove('is-bad');
    renderResaMsg();
  });
  $('#resaForm').addEventListener('change', e => { if (e.target.name === 'zone' || e.target.id === 'rOcc') renderResaMsg(); });
  $('#resaForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#rName'), phone = $('#rPhone');
    const bad = [markField(name, name.value.trim().length < 2) && name, markField(phone, !phoneOk(phone.value)) && phone].filter(Boolean);
    if (slotMin === null) { toast(L('Ce jour-là est complet : choisissez un autre jour.', 'That day is fully booked: pick another day.')); return; }
    if (bad.length) { bad[0].focus(); return; }
    const b = $('#resaMsg');
    b.textContent = resaText();
    b.dataset.time = clock(doualaNow());
    b.classList.remove('is-typing');
    b.classList.add('is-sent');
    const first = name.value.trim().split(/\s+/)[0];
    const d = resaDays()[dayIdx];
    const when = dayIdx === 0 ? L("aujourd'hui", 'today') : dayIdx === 1 ? L('demain', 'tomorrow') : longDay(d);
    const time = `${pad(Math.floor(slotMin / 60))}:${pad(slotMin % 60)}`;
    const hello = doualaNow().getHours() >= 17 ? L('Bonsoir', 'Good evening') : L('Bonjour', 'Hello');
    const r = $('#resaReply');
    r.hidden = true;
    setTimeout(() => {
      r.textContent = L(`${hello} ${first}, c'est noté : une table pour ${guests}, ${when} à ${time}. À très vite au Baobab.`,
        `${hello} ${first}, you're booked: a table for ${guests}, ${when} at ${time}. See you soon at Le Baobab.`);
      r.dataset.time = clock(doualaNow());
      r.hidden = false;
    }, reduce ? 0 : 1300);
    toast(L('Démo : sur un vrai site, la demande part sur le WhatsApp du restaurant.', "Demo: on a real site, the request goes to the restaurant's WhatsApp."));
  });

  /* ---------- Chambres ---------- */
  let picked = 'confort';
  function renderRooms() {
    $('#rooms').innerHTML = ROOMS.map(r => `<article class="room${r.id === picked ? ' is-picked' : ''}" data-id="${r.id}">
      <img src="img/${r.img}-480.webp" srcset="img/${r.img}-480.webp 480w, img/${r.img}-800.webp 800w" sizes="(max-width: 980px) 92vw, 32vw" width="480" height="320" alt="" loading="lazy" />
      <div class="room-body"><h3>${L(r.fr, r.en)}</h3><p class="room-size">${L(r.sfr, r.sen)}</p>
      <ul class="amen">${r.amen.map(a => `<li>${ic(AMEN[a][0])}${L(AMEN[a][1], AMEN[a][2])}</li>`).join('')}</ul>
      <div class="room-foot"><p class="room-price"><b>${price(r.price)}</b><small>${L('la nuit, petit-déjeuner compris', 'per night, breakfast included')}</small></p>
      <button class="btn btn-line btn-sm" type="button" data-room="${r.id}">${L('Choisir', 'Choose')}</button></div></div></article>`).join('');
    $('#sRoom').innerHTML = ROOMS.map(r => `<option value="${r.id}"${r.id === picked ? ' selected' : ''}>${L(r.fr, r.en)}</option>`).join('');
    renderStay();
  }
  const sIn = $('#sIn'), sOut = $('#sOut');
  (() => {
    const t = doualaNow();
    const d0 = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    sIn.min = sOut.min = ymd(d0);
    sIn.value = ymd(d0);
    sOut.value = ymd(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 2));
  })();
  const dateOf = v => new Date(v + 'T12:00');
  const nights = () => Math.round((dateOf(sOut.value) - dateOf(sIn.value)) / 86400000);
  function renderStay() {
    const n = nights();
    const r = ROOMS.find(x => x.id === $('#sRoom').value) || ROOMS[0];
    const ok = n > 0 && !isNaN(n);
    $('#sNights').textContent = ok ? L(`${n} nuit${n > 1 ? 's' : ''}`, `${n} night${n > 1 ? 's' : ''}`) : L('Dates à vérifier', 'Check the dates');
    $('#sTotal').textContent = ok ? price(n * r.price) : '—';
  }
  $('#rooms').addEventListener('click', e => {
    const b = e.target.closest('[data-room]');
    if (!b) return;
    picked = b.dataset.room;
    $$('.room').forEach(c => c.classList.toggle('is-picked', c.dataset.id === picked));
    $('#sRoom').value = picked;
    renderStay();
    scrollToEl($('#stayForm'));
    setTimeout(() => sIn.focus({ preventScroll: true }), reduce ? 0 : 500);
  });
  $('#stayForm').addEventListener('change', e => {
    if (e.target === sIn && sOut.value <= sIn.value) {
      const a = dateOf(sIn.value);
      sOut.value = ymd(new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1));
    }
    if (e.target.id === 'sRoom') { picked = e.target.value; $$('.room').forEach(c => c.classList.toggle('is-picked', c.dataset.id === picked)); }
    $('#stayMsg').hidden = true;
    renderStay();
  });
  $('#stayForm').addEventListener('submit', e => {
    e.preventDefault();
    const m = $('#stayMsg');
    const r = ROOMS.find(x => x.id === $('#sRoom').value);
    const g = +$('#sGuests').value;
    const n = nights();
    m.classList.remove('is-bad');
    if (!(n > 0)) { m.textContent = L('La date de départ doit suivre la date d’arrivée.', 'The check-out date must come after check-in.'); m.classList.add('is-bad'); m.hidden = false; return; }
    if (g > r.cap) { m.textContent = L(`La ${r.fr} accueille ${r.cap} personnes au plus : choisissez une chambre plus grande.`, `The ${r.en} sleeps ${r.cap} at most: pick a larger room.`); m.classList.add('is-bad'); m.hidden = false; return; }
    const a = dateOf(sIn.value), b = dateOf(sOut.value);
    m.textContent = L(`Demande prête : ${r.fr}, du ${longDay(a)} au ${longDay(b)}, ${n} nuit${n > 1 ? 's' : ''}, ${price(n * r.price)}. Démo : sur un vrai site, l'hôtel vous répond sur WhatsApp.`,
      `Request ready: ${r.en}, ${longDay(a)} to ${longDay(b)}, ${n} night${n > 1 ? 's' : ''}, ${price(n * r.price)}. Demo: on a real site, the hotel replies on WhatsApp.`);
    m.hidden = false;
  });

  /* ---------- Ambiance ---------- */
  let lbIdx = 0;
  function renderGallery() {
    $('#gallery').innerHTML = GALLERY.map((g, i) => `<button type="button" data-g="${i}"${g.r[0] > g.r[1] ? ' class="is-wide"' : ''} aria-label="${esc(L(g.fr, g.en))}"><img src="img/${g.img}-480.webp" srcset="img/${g.img}-480.webp 480w, img/${g.img}-1000.webp 1000w" sizes="${g.r[0] > g.r[1] ? '(max-width: 640px) 100vw, 600px' : '(max-width: 640px) 50vw, 300px'}" width="${g.r[0] * 160}" height="${g.r[1] * 160}" alt="" loading="lazy" /></button>`).join('');
  }
  const lb = $('#lightbox');
  function showLb(i) {
    lbIdx = (i + GALLERY.length) % GALLERY.length;
    const g = GALLERY[lbIdx];
    $('#lbImg').src = `img/${g.img}-1000.webp`;
    $('#lbImg').alt = L(g.fr, g.en);
    $('#lbCap').textContent = `${L(g.fr, g.en)} (${lbIdx + 1}/${GALLERY.length})`;
  }
  $('#gallery').addEventListener('click', e => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    showLb(+b.dataset.g);
    lb.showModal();
  });
  lb.addEventListener('click', e => {
    const s = e.target.closest('[data-lb]');
    if (s) showLb(lbIdx + +s.dataset.lb);
    else if (e.target === lb || e.target.closest('[data-close]')) lb.close();
  });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showLb(lbIdx + 1); if (e.key === 'ArrowLeft') showLb(lbIdx - 1); });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) showLb(lbIdx + (dx < 0 ? 1 : -1)); tx = null; });

  /* ---------- Navigation ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => {
    const demo = e.target.closest('[data-demo]');
    if (demo) {
      e.preventDefault();
      const k = demo.dataset.demo;
      toast(k === 'call' ? L('Démo : sur un vrai site, ce bouton appelle directement le restaurant.', 'Demo: on a real site, this button calls the restaurant.')
        : k === 'traiteur' ? L('Démo : sur un vrai site, ce bouton ouvre WhatsApp avec le service traiteur.', 'Demo: on a real site, this button opens WhatsApp with the catering team.')
          : L('Démo : sur un vrai site, ce bouton ouvre WhatsApp avec le restaurant.', 'Demo: on a real site, this button opens WhatsApp with the restaurant.'));
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(target.id === 'accueil' ? document.body : target);
  });

  /* ---------- Bascule FR / EN ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-en]').forEach(el => {
      if (el.dataset.fr === undefined) el.dataset.fr = el.innerHTML;
      el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.fr;
    });
    [['data-en-aria', 'aria-label'], ['data-en-placeholder', 'placeholder'], ['data-en-alt', 'alt']].forEach(([src, attr]) => {
      $$(`[${src}]`).forEach(el => {
        if (!el.hasAttribute('data-fr-' + attr)) el.setAttribute('data-fr-' + attr, el.getAttribute(attr) || '');
        el.setAttribute(attr, lang === 'en' ? el.getAttribute(src) : el.getAttribute('data-fr-' + attr));
      });
    });
    const spans = $$('#langBtn span');
    spans[0].classList.toggle('lang-on', lang === 'fr');
    spans[1].classList.toggle('lang-on', lang === 'en');
    $('#cats').setAttribute('aria-label', L('Catégories du menu', 'Menu categories'));
    renderStatus();
    renderHours();
    renderDishes();
    renderDays();
    renderSlots();
    renderRooms();
    renderGallery();
    renderCart();
  }
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'fr' : 'en';
    store.set('baobab-lang', lang);
    applyLang();
    toast(L('Le site est en français.', 'This site is now in English.'));
  });

  /* ---------- Bandeau démo ---------- */
  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* ---------- Démarrage ---------- */
  applyLang();
  setInterval(renderStatus, 60000);
})();
