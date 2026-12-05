/* Meridian, démo d'agence immobilière (SIPA Tech Solutions). Données fictives. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nbsp = s => s.replace(/[   ]/g, ' ');
  const fmt = n => nbsp(Math.round(n).toLocaleString('fr-FR'));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  /* Défilement sans historique (la démo vit aussi dans une fenêtre du site principal) */
  function scrollToEl(el) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - ($('.top').offsetHeight + 12);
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
    toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }

  /* ---------- Données ---------- */
  const QUARTIERS = {
    Bonapriso: [4.0335, 9.6935], Bonanjo: [4.0440, 9.6880], Akwa: [4.0490, 9.7000], Bali: [4.0400, 9.7010],
    Deido: [4.0610, 9.7120], Bonamoussadi: [4.0890, 9.7410], Makepe: [4.0770, 9.7470], Kotto: [4.0730, 9.7600],
    Logpom: [4.0900, 9.7650], 'Bonabéri': [4.0700, 9.6600],
  };
  const AGENTS = {
    serge: { name: 'Serge Ekwalla', role: "Directeur de l'agence", img: 'img/agent-1.webp' },
    ange: { name: 'Ange Nkoulou', role: 'Conseillère location', img: 'img/agent-2.webp' },
    mireille: { name: 'Mireille Tchami', role: 'Gestion locative', img: 'img/agent-3.webp' },
  };
  const AMEN = {
    clim: ['i-snow', 'Climatisation'], groupe: ['i-zap', 'Groupe électrogène'], forage: ['i-drop', 'Forage'],
    gardien: ['i-shield', 'Gardiennage 24 h/24'], parking: ['i-car', 'Parking'], piscine: ['i-waves', 'Piscine'],
    meuble: ['i-sofa', 'Entièrement meublé'], fibre: ['i-wifi', 'Internet fibre'],
  };
  const BIENS = [
    {
      id: 1, deal: 'louer', type: 'Villa', title: 'Villa contemporaine avec piscine', q: 'Bonapriso', ll: [4.0318, 9.6952],
      price: 1500000, rooms: 5, baths: 4, area: 420, furnished: true, isNew: true, photos: [1, 2, 3, 4], agent: 'ange',
      desc: "Dans une rue calme de Bonapriso, à quelques minutes des écoles internationales, une villa récente ouverte sur sa terrasse et sa piscine. Grand séjour traversant, cuisine équipée, suite parentale avec dressing et quatre chambres climatisées. Livrée meublée, prête à vivre.",
      amen: ['piscine', 'clim', 'groupe', 'forage', 'gardien', 'parking', 'meuble', 'fibre'],
      terms: [['Caution', '2 mois'], ['Loyers d’avance', '6 mois'], ['Disponible', 'le 15 janvier 2027'], ['Charges', 'gardiennage inclus']],
    },
    {
      id: 2, deal: 'acheter', type: 'Villa', title: "Maison d'architecte avec piscine", q: 'Bonamoussadi', ll: [4.0905, 9.7392],
      price: 185000000, rooms: 4, baths: 3, area: 280, furnished: false, isNew: false, photos: [1, 2, 3, 4], agent: 'serge',
      desc: "Grandes baies vitrées, toit-terrasse et piscine au milieu d'un jardin engazonné : une maison de 2021 bâtie sur un terrain titré de 600 m², dans la partie résidentielle de Bonamoussadi. Séjour ouvert sur l'extérieur, quatre chambres dont une suite. Titre foncier vérifié par notre notaire partenaire.",
      amen: ['piscine', 'clim', 'groupe', 'forage', 'parking'],
      terms: [['Terrain', '600 m², titré'], ['Construction', '2021'], ['Titre foncier', 'vérifié chez le notaire'], ['Disponible', 'à la signature']],
    },
    {
      id: 3, deal: 'louer', type: 'Villa', title: 'Villa familiale avec piscine', q: 'Makepe', ll: [4.0782, 9.7488],
      price: 950000, rooms: 4, baths: 3, area: 300, furnished: false, isNew: false, photos: [1, 2, 3, 4], agent: 'ange',
      desc: "Une villa pensée pour la vie de famille : salon et salle à manger ouverts sur la terrasse, piscine, quatre chambres climatisées et une cuisine moderne. Cour fermée pour trois voitures. Quartier calme, proche des commerces de Makepe et de la route de l'aéroport.",
      amen: ['piscine', 'clim', 'groupe', 'forage', 'gardien', 'parking'],
      terms: [['Caution', '2 mois'], ['Loyers d’avance', '6 mois'], ['Disponible', 'immédiatement'], ['Charges', 'eau et gardiennage en sus']],
    },
    {
      id: 4, deal: 'louer', type: 'Appartement', title: 'Appartement lumineux, 3 pièces', q: 'Akwa', ll: [4.0482, 9.7016],
      price: 450000, rooms: 2, baths: 2, area: 110, furnished: true, isNew: true, photos: [2, 3, 4, 1], agent: 'mireille',
      desc: "Au 4e étage d'une résidence neuve avec ascenseur, un appartement baigné de lumière à deux pas du boulevard de la Liberté. Séjour avec balcon, cuisine équipée, deux chambres avec salle d'eau. Groupe électrogène et forage pour tout l'immeuble.",
      amen: ['clim', 'groupe', 'forage', 'gardien', 'meuble', 'fibre'],
      terms: [['Caution', '2 mois'], ['Loyers d’avance', '3 mois'], ['Disponible', 'le 1er janvier 2027'], ['Étage', '4e avec ascenseur']],
    },
    {
      id: 5, deal: 'acheter', type: 'Appartement', title: 'Penthouse avec grande terrasse', q: 'Bonanjo', ll: [4.0452, 9.6866],
      price: 120000000, rooms: 3, baths: 2, area: 160, furnished: false, isNew: false, photos: [2, 4, 3, 1], agent: 'serge',
      desc: "Le dernier étage d'un petit immeuble du quartier administratif, avec une terrasse de 60 m² sur le toit. Trois chambres, un séjour double et une cuisine ouverte. Deux places de parking. Le règlement de copropriété et les charges sont transmis avant toute visite.",
      amen: ['clim', 'groupe', 'forage', 'gardien', 'parking'],
      terms: [['Terrasse', '60 m²'], ['Parking', '2 places'], ['Copropriété', '6 logements'], ['Disponible', 'en mars 2027']],
    },
    {
      id: 6, deal: 'louer', type: 'Studio', title: 'Studio meublé avec accès piscine', q: 'Kotto', ll: [4.0718, 9.7614],
      price: 250000, rooms: 1, baths: 1, area: 45, furnished: true, isNew: false, photos: [3, 4, 2, 1], agent: 'mireille',
      desc: "Un studio entièrement meublé dans une résidence avec piscine commune et jardin. Coin nuit séparé, cuisine équipée, internet fibre inclus dans le loyer. Idéal pour un premier logement ou une mission de plusieurs mois à Douala.",
      amen: ['piscine', 'clim', 'groupe', 'gardien', 'meuble', 'fibre'],
      terms: [['Caution', '1 mois'], ['Loyers d’avance', '3 mois'], ['Disponible', 'immédiatement'], ['Inclus', 'internet et gardiennage']],
    },
  ];
  const byId = id => BIENS.find(b => b.id === +id);
  const img = (b, i, sm) => `img/p${b.id}-${b.photos[i]}${sm ? '-sm' : ''}.webp`;
  const priceHTML = b => b.deal === 'louer' ? `${fmt(b.price)} FCFA <small>/ mois</small>` : `${fmt(b.price)} FCFA`;
  const shortPrice = b => b.price >= 1e6 ? `${String(+(b.price / 1e6).toFixed(1)).replace('.', ',')} M` : `${b.price / 1000} k`;

  /* ---------- Favoris ---------- */
  const favs = new Set(store.get('meridian-favs', []));
  function saveFavs() {
    store.set('meridian-favs', [...favs]);
    $('#favCount').textContent = favs.size;
    $('#favTop').classList.toggle('has', favs.size > 0);
  }
  function toggleFav(id, btn) {
    const b = byId(id);
    if (favs.has(b.id)) { favs.delete(b.id); toast('Retiré de vos favoris.'); }
    else { favs.add(b.id); toast('Ajouté à vos favoris : retrouvez-le même après avoir fermé la page.'); }
    saveFavs();
    if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    if (st.favOnly) render(); else { syncFavButtons(); renderChips(); }
  }
  function syncFavButtons() {
    $$('.c-fav').forEach(btn => {
      const on = favs.has(+btn.closest('.card').dataset.id);
      btn.setAttribute('aria-pressed', on);
      btn.setAttribute('aria-label', (on ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + btn.dataset.title);
    });
  }

  /* ---------- Recherche ---------- */
  const st = { mode: 'tous', q: '', type: '', budget: '', sort: 'reco', favOnly: false };
  const BUDGETS = {
    louer: [[300000, '300 000 FCFA par mois'], [500000, '500 000 FCFA par mois'], [1000000, '1 million FCFA par mois'], [2000000, '2 millions FCFA par mois']],
    acheter: [[130000000, '130 millions FCFA'], [200000000, '200 millions FCFA']],
  };

  function fillSelects() {
    const names = Object.keys(QUARTIERS).sort((a, b) => a.localeCompare(b, 'fr'));
    $('#sQuartier').insertAdjacentHTML('beforeend', names.map(n => `<option>${n}</option>`).join(''));
    $('#eQuartier').innerHTML = names.map(n => `<option${n === 'Bonapriso' ? ' selected' : ''}>${n}</option>`).join('');
  }
  function fillBudget() {
    const sel = $('#sBudget');
    const cur = st.budget;
    const group = (m, label) => `<optgroup label="${label}">${BUDGETS[m].map(([v, l]) => `<option value="${m}:${v}">${nbsp(l)}</option>`).join('')}</optgroup>`;
    sel.innerHTML = '<option value="">Sans limite</option>'
      + (st.mode !== 'acheter' ? group('louer', 'Location') : '')
      + (st.mode !== 'louer' ? group('acheter', 'Achat') : '');
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : '';
    st.budget = sel.value;
  }
  function setMode(mode) {
    st.mode = mode;
    $$('.seg-btn').forEach(b => { const on = b.dataset.mode === mode; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    fillBudget();
  }

  function results() {
    let r = BIENS.filter(b => (st.mode === 'tous' || b.deal === st.mode)
      && (!st.q || b.q === st.q) && (!st.type || b.type === st.type) && (!st.favOnly || favs.has(b.id)));
    if (st.budget) { const [m, v] = st.budget.split(':'); r = r.filter(b => b.deal === m && b.price <= +v); }
    const sorters = { asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, area: (a, b) => b.area - a.area };
    if (sorters[st.sort]) r.sort(sorters[st.sort]);
    return r;
  }

  function cardHTML(b) {
    const imgs = b.photos.map((_, i) => `<img src="${img(b, i, true)}" alt="${i ? '' : esc(b.title)}" loading="lazy" decoding="async" draggable="false" width="720" height="480" />`).join('');
    const badges = [`<span class="badge badge-deal">${b.deal === 'louer' ? 'À louer' : 'À vendre'}</span>`];
    if (b.isNew) badges.push('<span class="badge badge-new">Nouveau</span>');
    if (b.furnished) badges.push('<span class="badge">Meublé</span>');
    const on = favs.has(b.id);
    return `<article class="card" data-id="${b.id}">
      <div class="c-media">
        <div class="c-track" data-i="0">${imgs}</div>
        <button class="c-nav c-prev" type="button" data-c="-1" aria-label="Photo précédente"><svg class="ic"><use href="#i-left"/></svg></button>
        <button class="c-nav c-next" type="button" data-c="1" aria-label="Photo suivante"><svg class="ic"><use href="#i-right"/></svg></button>
        <div class="c-dots" aria-hidden="true">${b.photos.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
        <div class="c-badges">${badges.join('')}</div>
        <button class="c-fav" type="button" data-title="${esc(b.title)}" aria-pressed="${on}" aria-label="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${esc(b.title)}"><svg class="ic"><use href="#i-heart"/></svg></button>
      </div>
      <div class="c-body">
        <p class="c-price">${priceHTML(b)}</p>
        <h3 class="c-title"><button class="c-open" type="button" data-open="${b.id}">${esc(b.title)}</button></h3>
        <p class="c-loc"><svg class="ic"><use href="#i-pin"/></svg>${b.q}, Douala</p>
        <ul class="c-specs">
          <li><svg class="ic"><use href="#i-bed"/></svg>${b.rooms} ch.</li>
          <li><svg class="ic"><use href="#i-bath"/></svg>${b.baths} sdb</li>
          <li><svg class="ic"><use href="#i-area"/></svg>${b.area} m²</li>
        </ul>
      </div>
    </article>`;
  }

  function renderChips() {
    const pool = BIENS.filter(b => st.mode === 'tous' || b.deal === st.mode);
    const counts = {};
    pool.forEach(b => { counts[b.q] = (counts[b.q] || 0) + 1; });
    const names = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'fr'));
    if (st.q && !counts[st.q]) names.push(st.q);
    $('#chips').innerHTML = `<button class="chip${!st.q && !st.favOnly ? ' is-on' : ''}" type="button" data-q="">Tous les quartiers <small>${pool.length}</small></button>`
      + names.map(n => `<button class="chip${st.q === n ? ' is-on' : ''}" type="button" data-q="${n}">${n} <small>${counts[n] || 0}</small></button>`).join('')
      + `<button class="chip chip-fav${st.favOnly ? ' is-on' : ''}${favs.size ? ' has' : ''}" type="button" data-fav aria-pressed="${st.favOnly}"><svg class="ic"><use href="#i-heart"/></svg>Mes favoris <small>${favs.size}</small></button>`;
  }

  function render() {
    const r = results();
    const where = st.q ? ` à ${st.q}` : '';
    const n = r.length;
    const labels = { tous: 'À louer et à vendre à Douala', louer: 'À louer à Douala', acheter: 'À vendre à Douala' };
    $('#modeLabel').textContent = st.favOnly ? 'Votre sélection' : labels[st.mode];
    $('#resultTitle').textContent = st.favOnly
      ? (n ? `${n} bien${n > 1 ? 's' : ''} en favori` : 'Aucun favori pour l’instant')
      : `${n} bien${n > 1 ? 's' : ''} disponible${n > 1 ? 's' : ''}${where}`;
    if (n) {
      $('#cards').innerHTML = r.map(cardHTML).join('');
    } else if (st.favOnly) {
      $('#cards').innerHTML = `<div class="empty"><h3>Gardez vos coups de cœur ici.</h3><p>Touchez le cœur sur la photo d'un bien : il reste dans cette liste, même après avoir fermé la page.</p><button class="btn btn-ink btn-sm" type="button" data-reset>Voir tous les biens</button></div>`;
    } else {
      $('#cards').innerHTML = `<div class="empty"><h3>Aucun bien${where} avec ces critères.</h3><p>Élargissez le budget ou le quartier. Vous pouvez aussi nous laisser vos critères : Ange vous prévient dès qu'un bien correspondant se libère.</p><button class="btn btn-ink btn-sm" type="button" data-reset>Effacer les filtres</button> <button class="btn btn-ghost btn-sm" type="button" data-alert>Être prévenu</button></div>`;
    }
    renderChips();
    updateMap(r);
  }

  function syncForm() {
    $('#sQuartier').value = st.q;
    $('#sType').value = st.type;
    $('#sBudget').value = st.budget;
    $('#sort').value = st.sort;
  }
  function resetFilters() {
    Object.assign(st, { q: '', type: '', budget: '', favOnly: false });
    setMode('tous');
    syncForm();
    render();
  }

  /* ---------- Carte ---------- */
  let map = null;
  const markers = {};
  function initMap() {
    const el = $('#map');
    if (!window.L) { el.innerHTML = '<p class="map-off">La carte n’a pas pu se charger. Les biens restent visibles dans la liste.</p>'; return; }
    map = L.map(el, { scrollWheelZoom: false, zoomControl: true, zoomSnap: .5 }).setView([4.062, 9.722], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    map.once('focus', () => map.scrollWheelZoom.enable());
    map.on('click', () => map.scrollWheelZoom.enable());
    BIENS.forEach(b => {
      const icon = L.divIcon({ className: 'pin', html: `<span class="pin-b${b.deal === 'acheter' ? ' sale' : ''}">${shortPrice(b)}</span>`, iconSize: [0, 0], iconAnchor: [0, 0], popupAnchor: [0, -40] });
      const m = L.marker(b.ll, { icon, title: `${b.title}, ${fmt(b.price)} FCFA`, riseOnHover: true });
      m.bindPopup(() => `<div class="pop"><img src="${img(b, 0, true)}" alt="" /><div><strong>${esc(b.title)}</strong><p>${b.q} · ${priceHTML(b).replace(/<[^>]+>/g, '')}</p><button type="button" data-open="${b.id}">Voir le bien</button></div></div>`, { closeButton: false, maxWidth: 260, minWidth: 240, autoPanPadding: [24, 24] });
      m.on('mouseover', () => hot(b.id, true));
      m.on('mouseout', () => hot(b.id, false));
      markers[b.id] = m;
    });
  }
  function updateMap(list) {
    if (!map) return;
    const ids = new Set(list.map(b => b.id));
    BIENS.forEach(b => { const m = markers[b.id]; if (ids.has(b.id)) m.addTo(map); else m.remove(); });
    fitMap(list);
  }
  function fitMap(list) {
    if (!map || !list.length) return;
    if (list.length === 1) map.setView(list[0].ll, 15, { animate: !reduce });
    else map.fitBounds(L.latLngBounds(list.map(b => b.ll)), { padding: [44, 44], maxZoom: 14, animate: !reduce });
  }
  function hot(id, on) {
    const card = $(`.card[data-id="${id}"]`);
    if (card) card.classList.toggle('is-hot', on);
    const m = markers[id];
    if (m && m.getElement()) m.getElement().classList.toggle('is-hot', on);
  }

  /* ---------- Carrousels des cartes ---------- */
  function stepCard(card, d) {
    const tr = $('.c-track', card);
    const n = tr.children.length;
    const i = ((+tr.dataset.i || 0) + d + n) % n;
    tr.dataset.i = i;
    tr.style.transform = `translateX(${-100 * i}%)`;
    $$('.c-dots i', card).forEach((dot, k) => dot.classList.toggle('on', k === i));
    const next = tr.children[(i + 1) % n];
    if (next) next.loading = 'eager';
  }
  let swipe = null;
  let swallowUntil = 0;
  const cards = $('#cards');
  cards.addEventListener('pointerdown', e => {
    const media = e.target.closest('.card') && e.target.closest('.card').querySelector('.c-media');
    if (!media || e.target.closest('button:not(.c-open)')) return;
    const r = media.getBoundingClientRect();
    if (e.clientY > r.bottom) return;
    swipe = { x: e.clientX, y: e.clientY, card: e.target.closest('.card') };
  });
  cards.addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { stepCard(swipe.card, dx < 0 ? 1 : -1); swallowUntil = Date.now() + 400; }
    swipe = null;
  });
  cards.addEventListener('pointercancel', () => { swipe = null; });
  cards.addEventListener('mouseover', e => {
    const card = e.target.closest('.card');
    if (card && !card.contains(e.relatedTarget)) hot(card.dataset.id, true);
  });
  cards.addEventListener('mouseout', e => {
    const card = e.target.closest('.card');
    if (card && !card.contains(e.relatedTarget)) hot(card.dataset.id, false);
  });

  /* ---------- Fiche d'un bien ---------- */
  const dlg = $('#bien');
  const lb = $('#lightbox');
  let cur = null;
  let gi = 0;
  let pick = { day: null, slot: null };
  const SLOTS = ['9 h', '11 h', '14 h', '16 h'];

  function nextDays() {
    const out = [];
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    while (out.length < 6) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) out.push(new Date(d)); }
    return out;
  }
  const dayLong = d => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const taken = (b, d, k) => ((b.id * 7 + d.getDate() * 3 + k * 5) % 6) < 2;

  function setG(i) {
    const n = cur.photos.length;
    gi = (i + n) % n;
    const main = $('#bMain');
    main.src = img(cur, gi);
    main.alt = `${cur.title}, photo ${gi + 1} sur ${n}`;
    $('#bCount').textContent = `${gi + 1} / ${n}`;
    $$('#bThumbs button').forEach((t, k) => t.setAttribute('aria-current', k === gi));
    if (lb.open) setLB();
  }
  function renderSlots() {
    const box = $('#vSlots');
    if (!pick.day) { box.innerHTML = SLOTS.map(s => `<button class="v-slot" type="button" disabled>${s}</button>`).join(''); return; }
    box.innerHTML = SLOTS.map((s, k) => {
      const off = taken(cur, pick.day, k);
      return `<button class="v-slot" type="button" data-slot="${k}" aria-pressed="${pick.slot === k}"${off ? ' disabled aria-label="' + s + ', déjà réservé"' : ''}>${s}</button>`;
    }).join('');
  }
  function openBien(id) {
    const b = byId(id);
    if (!b) return;
    cur = b;
    pick = { day: null, slot: null };
    $('#bLoc').textContent = `${b.q}, Douala`;
    $('#bTitle').textContent = b.title;
    $('#bPrice').innerHTML = priceHTML(b);
    $('#bSpecs').innerHTML = `<li><svg class="ic"><use href="#i-bed"/></svg>${b.rooms} chambre${b.rooms > 1 ? 's' : ''}</li><li><svg class="ic"><use href="#i-bath"/></svg>${b.baths} salle${b.baths > 1 ? 's' : ''} de bain</li><li><svg class="ic"><use href="#i-area"/></svg>${b.area} m²</li><li><svg class="ic"><use href="#i-key"/></svg>${b.type}</li>`;
    $('#bDesc').textContent = b.desc;
    $('#bAmen').innerHTML = b.amen.map(k => `<li><svg class="ic"><use href="#${AMEN[k][0]}"/></svg>${AMEN[k][1]}</li>`).join('');
    $('#bTerms').innerHTML = b.terms.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');
    $('#bThumbs').innerHTML = b.photos.map((_, i) => `<button type="button" data-g-to="${i}" aria-label="Photo ${i + 1}"><img src="${img(b, i, true)}" alt="" /></button>`).join('');
    $('#vDays').innerHTML = nextDays().map((d, i) => `<button class="v-day" type="button" data-day="${i}" aria-pressed="false" aria-label="${dayLong(d)}">${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}<b>${d.getDate()}</b>${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</button>`).join('');
    renderSlots();
    const form = $('#visit');
    form.reset();
    form.classList.remove('is-done');
    $$('.err', form).forEach(e => e.remove());
    $$('.has-err', form).forEach(e => e.classList.remove('has-err'));
    $('#vOk').hidden = true;
    const a = AGENTS[b.agent];
    $('#bAgent').innerHTML = `<img src="${a.img}" alt="" /><div><b>${a.name}</b>${a.role} · répond en moins d'une heure</div><button class="btn btn-ghost btn-sm" type="button" data-demo="whatsapp"><svg class="ic"><use href="#i-chat"/></svg> WhatsApp</button>`;
    setG(0);
    if (!dlg.open) dlg.showModal();
    $('.b-info').scrollTop = 0;
    $('.b-wrap').scrollTop = 0;
    $('.b-close').focus({ preventScroll: true });
    try { history.replaceState(null, '', `#bien-${b.id}`); } catch (e) { /* ignoré */ }
  }
  dlg.addEventListener('close', () => {
    if (lb.open) lb.close();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignoré */ }
    const card = cur && $(`.card[data-id="${cur.id}"] .c-open`);
    if (card) card.focus({ preventScroll: true });
    cur = null;
  });
  let downOnBackdrop = false;
  dlg.addEventListener('pointerdown', e => { downOnBackdrop = e.target === dlg; });
  dlg.addEventListener('click', e => { if (e.target === dlg && downOnBackdrop) dlg.close(); });
  dlg.addEventListener('keydown', e => {
    if (lb.open || e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowLeft') { setG(gi - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setG(gi + 1); e.preventDefault(); }
  });

  function clearErr(el) {
    if (!el) return;
    el.classList.remove('has-err');
    const after = el.nextElementSibling;
    if (after && after.classList.contains('err')) after.remove();
    const inside = el.querySelector(':scope > .err');
    if (inside) inside.remove();
  }
  $('#visit').addEventListener('input', e => clearErr(e.target.closest('.f')));
  $('#contactForm').addEventListener('input', e => clearErr(e.target.closest('.f')));
  $('#visit').addEventListener('submit', e => {
    e.preventDefault();
    const form = e.currentTarget;
    $$('.err', form).forEach(x => x.remove());
    $$('.has-err', form).forEach(x => x.classList.remove('has-err'));
    const problems = [];
    const name = $('#vName');
    const tel = $('#vTel');
    if (!pick.day) problems.push([$('#vDays'), 'Choisissez un jour de visite.', 'afterend']);
    else if (pick.slot === null) problems.push([$('#vSlots'), 'Choisissez un créneau horaire.', 'afterend']);
    if (name.value.trim().length < 2) problems.push([name.parentNode, 'Indiquez votre nom.', 'beforeend']);
    if (tel.value.replace(/\D/g, '').length < 8) problems.push([tel.parentNode, 'Indiquez un numéro valide (8 chiffres au moins).', 'beforeend']);
    if (problems.length) {
      problems.forEach(([el, msg, where]) => { el.classList.add('has-err'); el.insertAdjacentHTML(where, `<p class="err">${msg}</p>`); });
      return;
    }
    const a = AGENTS[cur.agent];
    const ok = $('#vOk');
    ok.innerHTML = `<b>Visite demandée pour le ${dayLong(pick.day)} à ${SLOTS[pick.slot]}.</b><p>${a.name} vous confirme le rendez-vous par WhatsApp dans l'heure, avec l'adresse exacte. Démo : aucune demande n'est réellement envoyée.</p><button class="btn btn-ghost btn-sm" type="button" data-visit-edit>Modifier ma demande</button>`;
    ok.hidden = false;
    form.classList.add('is-done');
    toast('Demande de visite enregistrée.');
  });

  function setLB() {
    $('#lbImg').src = img(cur, gi);
    $('#lbImg').alt = `${cur.title}, photo ${gi + 1}`;
    $('#lbCount').textContent = `${gi + 1} / ${cur.photos.length}`;
  }
  lb.addEventListener('click', e => {
    const b = e.target.closest('[data-lb]');
    if (b) {
      if (b.dataset.lb === 'close') lb.close(); else setG(gi + +b.dataset.lb);
    } else if (e.target === lb) lb.close();
  });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') setG(gi - 1);
    if (e.key === 'ArrowRight') setG(gi + 1);
  });

  /* ---------- Estimation de loyer ---------- */
  const BASE = { Bonapriso: 4200, Bonanjo: 3900, Akwa: 3400, Bali: 3300, Deido: 2800, Bonamoussadi: 3000, Makepe: 2900, Kotto: 2700, Logpom: 2400, 'Bonabéri': 2100 };
  const TYPE = { Studio: 1.5, Appartement: 1, Villa: .62 };
  let rooms = 3;
  const round5k = n => Math.round(n / 5000) * 5000;
  function estimate() {
    const q = $('#eQuartier').value;
    const type = $('#eType').value;
    const area = +$('#eArea').value;
    if (type === 'Studio') rooms = 1;
    $('#eRooms').textContent = rooms;
    $$('.stepper button').forEach(b => { b.disabled = type === 'Studio' || (+b.dataset.step < 0 ? rooms <= 1 : rooms >= 8); });
    $('#eAreaOut').textContent = `${area} m²`;
    let v = BASE[q] * area * TYPE[type] * (1 + .03 * (rooms - 2));
    if ($('#eFurnished').checked) v *= 1.25;
    const lo = round5k(v * .9);
    const hi = round5k(v * 1.1);
    const mid = round5k(v);
    const net = mid * .9;
    $('#eResult').textContent = `${fmt(lo)} à ${fmt(hi)} FCFA`;
    $('#eNet').textContent = `Loyer conseillé : ${fmt(mid)} FCFA. Après nos 10 % de gestion, il vous reste ${fmt(net)} FCFA par mois, soit ${fmt(net * 12)} FCFA par an.`;
  }
  $('#estimator').addEventListener('input', estimate);
  $('#estimator').addEventListener('change', estimate);
  $('#estimator').addEventListener('submit', e => e.preventDefault());

  /* ---------- Contact ---------- */
  $('#contactForm').addEventListener('submit', e => {
    e.preventDefault();
    const form = e.currentTarget;
    $$('.err', form).forEach(x => x.remove());
    $$('.has-err', form).forEach(x => x.classList.remove('has-err'));
    const bad = [];
    if (form.nom.value.trim().length < 2) bad.push([form.nom.parentNode, 'Indiquez votre nom.']);
    if (form.tel.value.replace(/\D/g, '').length < 8) bad.push([form.tel.parentNode, 'Indiquez un numéro de téléphone valide.']);
    if (bad.length) { bad.forEach(([el, msg]) => { el.classList.add('has-err'); el.insertAdjacentHTML('beforeend', `<p class="err">${msg}</p>`); }); return; }
    $('#contactOk').hidden = false;
    form.reset();
    toast('Demande envoyée. Réponse sous 24 h ouvrées.');
  });

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    if (Date.now() < swallowUntil && t.closest('.card')) { swallowUntil = 0; e.preventDefault(); return; }

    const nav = t.closest('[data-c]');
    if (nav) { stepCard(nav.closest('.card'), +nav.dataset.c); return; }
    const fav = t.closest('.c-fav');
    if (fav) { toggleFav(fav.closest('.card').dataset.id, fav); return; }
    const open = t.closest('[data-open]');
    if (open) { if (map) map.closePopup(); openBien(open.dataset.open); return; }
    const chip = t.closest('.chip');
    if (chip) {
      if ('fav' in chip.dataset) { st.favOnly = !st.favOnly; st.q = ''; }
      else { st.q = chip.dataset.q; st.favOnly = false; }
      syncForm();
      render();
      return;
    }
    const seg = t.closest('.seg-btn');
    if (seg) { setMode(seg.dataset.mode); st.favOnly = false; render(); return; }
    const vs = t.closest('.vs');
    if (vs) {
      $('#results').dataset.view = vs.dataset.view;
      $$('.vs').forEach(b => { const on = b === vs; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      if (map && vs.dataset.view === 'map') setTimeout(() => { map.invalidateSize(); fitMap(results()); }, 30);
      return;
    }
    if (t.closest('[data-reset]')) { resetFilters(); return; }
    if (t.closest('[data-alert]')) { toast('Démo : sur un vrai site, vous laisseriez ici votre numéro pour être prévenu.'); return; }
    const g = t.closest('[data-g]');
    if (g) { setG(gi + +g.dataset.g); return; }
    const gto = t.closest('[data-g-to]');
    if (gto) { setG(+gto.dataset.gTo); return; }
    if (t.closest('#bZoom') || (t.closest('.b-main') && t.tagName === 'IMG')) { lb.showModal(); setLB(); $('.lb-close').focus({ preventScroll: true }); return; }
    if (t.closest('[data-close]')) { dlg.close(); return; }
    const day = t.closest('[data-day]');
    if (day) {
      pick.day = nextDays()[+day.dataset.day];
      pick.slot = null;
      $$('.v-day').forEach(b => b.setAttribute('aria-pressed', b === day));
      clearErr($('#vDays'));
      renderSlots();
      return;
    }
    const slot = t.closest('[data-slot]');
    if (slot) { pick.slot = +slot.dataset.slot; $$('.v-slot').forEach(b => b.setAttribute('aria-pressed', b === slot)); clearErr($('#vSlots')); return; }
    if (t.closest('[data-visit-edit]')) { $('#visit').classList.remove('is-done'); $('#vOk').hidden = true; return; }
    const stepper = t.closest('[data-step]');
    if (stepper) { rooms = Math.min(8, Math.max(1, rooms + +stepper.dataset.step)); estimate(); return; }
    const demo = t.closest('[data-demo]');
    if (demo) {
      toast(demo.dataset.demo === 'call' ? 'Démo : sur un vrai site, ce bouton appelle directement l’agence.' : 'Démo : sur un vrai site, ce bouton ouvre WhatsApp avec l’agence.');
      return;
    }
    if (t.closest('#favTop') || t.closest('#footFav')) {
      e.preventDefault();
      st.favOnly = true;
      st.q = '';
      syncForm();
      render();
      scrollToEl($('#biens'));
      closeMenu();
      return;
    }
    const a = t.closest('a[href^="#"]');
    if (a) {
      e.preventDefault();
      closeMenu();
      if (a.dataset.mode) { setMode(a.dataset.mode); st.favOnly = false; syncForm(); render(); }
      if (a.dataset.interest) {
        $('#interest').value = a.dataset.interest;
        const msg = $('#contactForm').message;
        if (!msg.value) msg.value = `Estimation pour un ${$('#eType').value.toLowerCase()} de ${$('#eArea').value} m² à ${$('#eQuartier').value}, ${rooms} chambre${rooms > 1 ? 's' : ''}${$('#eFurnished').checked ? ', meublé' : ''}. Résultat indicatif : ${$('#eResult').textContent}.`;
      }
      const id = a.getAttribute('href').slice(1);
      scrollToEl(id ? document.getElementById(id) : document.body);
    }
  });

  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    st.favOnly = false;
    render();
    scrollToEl($('#biens'));
  });
  $('#sQuartier').addEventListener('change', e => { st.q = e.target.value; st.favOnly = false; render(); });
  $('#sType').addEventListener('change', e => { st.type = e.target.value; st.favOnly = false; render(); });
  $('#sBudget').addEventListener('change', e => {
    st.budget = e.target.value;
    if (st.budget && st.mode === 'tous') setMode(st.budget.split(':')[0]);
    st.favOnly = false;
    render();
  });
  $('#sort').addEventListener('change', e => { st.sort = e.target.value; render(); });

  /* ---------- Menu mobile ---------- */
  const menuBtn = $('#menuBtn');
  function closeMenu() { $('#nav').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = $('#nav').classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Bandeau démo ---------- */
  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* ---------- Démarrage ---------- */
  fillSelects();
  setMode('tous');
  saveFavs();
  initMap();
  render();
  estimate();
  const m = /^#bien-(\d+)$/.exec(location.hash);
  if (m && byId(m[1])) openBien(m[1]);
})();
