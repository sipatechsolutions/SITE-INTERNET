/* Carnet, démo de gestionnaire de contacts (SIPA Tech Solutions).
   Les contacts sont fictifs et restent dans le navigateur (localStorage). */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const local = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } },
  };
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } },
  };

  /* ---------- Outils ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const digits = s => String(s || '').replace(/\D/g, '');
  const sp = s => String(s).replace(/\u202f/g, '\u00a0');
  const icon = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
  const DAY = 864e5;
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const fDate = (d, o) => sp(d.toLocaleDateString('fr-FR', o));
  const fTime = d => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const dayDiff = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - today0()) / DAY);
  function rel(iso) {
    const d = new Date(iso);
    const k = -dayDiff(d);
    if (k <= 0) return `aujourd’hui, ${fTime(d)}`;
    if (k === 1) return `hier, ${fTime(d)}`;
    if (k < 7) return `il y a ${k} jours`;
    return fDate(d, { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  }
  function followInfo(day) {
    const d = parseDay(day);
    const k = dayDiff(d);
    if (k < -1) return { due: true, txt: `En retard de ${k * -1} jours`, short: 'En retard' };
    if (k === -1) return { due: true, txt: 'Prévue hier', short: 'En retard' };
    if (k === 0) return { due: true, txt: 'Prévue aujourd’hui', short: 'Aujourd’hui' };
    if (k === 1) return { due: false, txt: 'Prévue demain' };
    return { due: false, txt: `Prévue le ${fDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}` };
  }
  const isDue = c => !!c.followUp && dayDiff(parseDay(c.followUp)) <= 0;
  function mulberry32(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  /* Un numéro camerounais : 9 chiffres commençant par 2 ou 6, indicatif +237 facultatif. */
  function phoneDigits(s) {
    let d = digits(s);
    if (d.length === 12 && d.startsWith('237')) d = d.slice(3);
    return d.length === 9 && /^[26]/.test(d) ? d : null;
  }
  const fmtPhone = d => `+237 ${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
  const mailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

  /* ---------- Données ---------- */
  const CATS = {
    client: { label: 'Client', plural: 'Clients' },
    fournisseur: { label: 'Fournisseur', plural: 'Fournisseurs' },
    partenaire: { label: 'Partenaire', plural: 'Partenaires' },
    prospect: { label: 'Prospect', plural: 'Prospects' },
  };
  const TYPES = {
    note: { label: 'Note', icon: 'i-note' },
    appel: { label: 'Appel', icon: 'i-phone' },
    reunion: { label: 'Réunion', icon: 'i-meet' },
    email: { label: 'E-mail', icon: 'i-mail' },
    devis: { label: 'Devis', icon: 'i-file' },
    commande: { label: 'Commande', icon: 'i-cart' },
    relance: { label: 'Relance faite', icon: 'i-check' },
    creation: { label: 'Fiche créée', icon: 'i-plus' },
  };
  const KEY = 'carnet-contacts-v1';

  function seed() {
    const R = mulberry32(20261205);
    const pick = a => a[Math.floor(R() * a.length)];
    const W = ['Awa', 'Brenda', 'Carine', 'Christelle', 'Danielle', 'Estelle', 'Flore', 'Grâce', 'Inès', 'Josiane', 'Laure', 'Mireille', 'Nadège', 'Prisca', 'Rachel', 'Sandrine', 'Sylvie', 'Vanessa', 'Murielle', 'Ornella', 'Diane', 'Chantal', 'Hortense', 'Larissa'];
    const M = ['Arnaud', 'Boris', 'Cédric', 'Didier', 'Éric', 'Franck', 'Gaël', 'Hervé', 'Ivan', 'Landry', 'Marcel', 'Olivier', 'Paul', 'Rodrigue', 'Samuel', 'Serge', 'Thierry', 'Ulrich', 'Yannick', 'Alain', 'Bruno', 'Roger', 'Patrice', 'Joël'];
    const L = ['Mbarga', 'Nkoulou', 'Essomba', 'Fotso', 'Kamga', 'Tchoupo', 'Ngono', 'Abena', 'Atangana', 'Etoundi', 'Mballa', 'Ngassa', 'Tagne', 'Wamba', 'Djoumessi', 'Kenfack', 'Moukoko', 'Ekwalla', 'Ebongue', 'Njoh', 'Manga', 'Owona', 'Eyenga', 'Tabi', 'Bekolo', 'Mvogo', 'Tchinda', 'Youmbi', 'Kotto', 'Ewane', 'Simo', 'Talla', 'Nana', 'Fongang', 'Njoya', 'Ekambi'];
    const ORGS = {
      client: [['Nova Immobilier', 'Douala'], ['Café des Arts', 'Yaoundé'], ['Studio Lumière', 'Douala'], ['Clinique Espoir', 'Bafoussam'], ['Boutique Élégance', 'Douala'], ['Auto Prestige', 'Yaoundé'], ['Hôtel Les Cocotiers', 'Kribi'], ['Pharmacie de la Gare', 'Bafoussam'], ['Éditions Sahel', 'Garoua'], ['Restaurant Le Baobab', 'Limbé'], ['Groupe scolaire Les Lauriers', 'Yaoundé'], ['Salon Beauté Divine', 'Douala']],
      fournisseur: [['Imprimerie du Wouri', 'Douala'], ['Papeterie Centrale', 'Yaoundé'], ['Transports Express Mungo', 'Douala'], ['Matériaux du Centre', 'Yaoundé'], ['Informatique Plus', 'Douala'], ['Emballages Bonabéri', 'Douala']],
      partenaire: [['Cabinet fiduciaire Ndjoh', 'Douala'], ['Agence Kumba Digital', 'Buea'], ['Coopérative des artisans de Foumban', 'Bafoussam'], ['Incubateur Tech Nkolo', 'Yaoundé'], ['Assurances Horizon', 'Douala']],
      prospect: [['Green Farm', 'Bafoussam'], ['BTP Concept', 'Douala'], ['École Les Petits Génies', 'Yaoundé'], ['Garage Central', 'Bamenda'], ['Boulangerie Saint-Jean', 'Kribi'], ['Clinique dentaire Sourire', 'Douala'], ['Ferme avicole de Mbouda', 'Bafoussam']],
    };
    const JOBS = {
      client: ['Directrice générale', 'Gérant', 'Responsable des achats', 'Comptable', 'Fondatrice', 'Directeur administratif', 'Assistante de direction', 'Directeur des opérations'],
      fournisseur: ['Commercial', 'Responsable logistique', 'Directeur commercial', 'Chargée de clientèle'],
      partenaire: ['Associé', 'Chargée de projets', 'Directeur', 'Responsable des partenariats'],
      prospect: ['Gérante', 'Directeur', 'Propriétaire', 'Responsable communication', 'Fondateur'],
    };
    const ref = p => `${p}-2026-${100 + Math.floor(R() * 900)}`;
    const HIST = {
      client: [['commande', () => `Commande ${ref('C')} livrée`], ['appel', () => `Question sur la facture ${ref('F')}`], ['email', () => `Facture ${ref('F')} envoyée`], ['reunion', () => 'Point trimestriel sur le contrat'], ['note', () => 'Préfère être appelé le matin, avant 10 h'], ['appel', () => 'Satisfait de la dernière livraison']],
      fournisseur: [['commande', () => `Bon de commande ${ref('BC')} envoyé`], ['appel', () => 'Délai de livraison confirmé : 5 jours'], ['email', () => 'Nouvelle grille de prix reçue'], ['note', () => 'Paiement à 30 jours, fin de mois']],
      partenaire: [['reunion', () => 'Réunion de suivi du partenariat'], ['email', () => 'Proposition de projet commun envoyée'], ['appel', () => 'Préparation de l’événement de janvier'], ['note', () => 'Peut nous recommander auprès de ses clients']],
      prospect: [['appel', () => 'Premier appel : besoin identifié, devis à préparer'], ['devis', () => `Devis ${ref('D')} envoyé : ${sp(((150 + Math.floor(R() * 30) * 25) * 1000).toLocaleString('fr-FR'))} FCFA`], ['reunion', () => 'Rendez-vous de présentation dans leurs locaux'], ['note', () => 'Décision attendue après leur réunion de fin de mois']],
    };
    const PLAN = [['client', 22], ['fournisseur', 10], ['partenaire', 8], ['prospect', 14]];
    const FOLLOW = { prospect: [-5, -2, 0, 0, 1, 3, 6, 9, -1, 14, null, 2, null, 20], client: { 3: -3, 9: 4, 15: 0, 19: 12 }, partenaire: { 2: 5 } };
    const used = new Set();
    const list = [];
    const now = Date.now();
    let id = 1;
    for (const [cat, n] of PLAN) {
      for (let i = 0; i < n; i++) {
        let first, last, key;
        do {
          first = R() < .5 ? pick(W) : pick(M);
          last = pick(L);
          key = first + last;
        } while (used.has(key));
        used.add(key);
        const [company, city] = ORGS[cat][i % ORGS[cat].length];
        const slug = norm(company).replace(/[^a-z0-9]+/g, '');
        const hist = [];
        const nh = 1 + Math.floor(R() * 4);
        let t = now - (R() * (cat === 'prospect' ? 25 : 120) + .1) * DAY;
        const pool = HIST[cat].slice();
        for (let k = 0; k < nh && pool.length; k++) {
          const [type, txt] = pool.splice(Math.floor(R() * pool.length), 1)[0];
          hist.push({ type, text: txt(), at: new Date(t).toISOString() });
          t -= (3 + R() * 30) * DAY;
        }
        const created = new Date(t - (5 + R() * 90) * DAY);
        hist.push({ type: 'creation', text: 'Fiche créée', at: created.toISOString() });
        const fo = Array.isArray(FOLLOW[cat]) ? FOLLOW[cat][i] : (FOLLOW[cat] || {})[i];
        list.push({
          id: id++, first, last, company, job: pick(JOBS[cat]), cat, city,
          phone: fmtPhone(`600${String(Math.floor(R() * 1e6)).padStart(6, '0')}`),
          email: R() < .85 ? `${norm(first).replace(/[^a-z]/g, '')}.${norm(last).replace(/[^a-z]/g, '')}@${slug}.cm` : '',
          fav: (id % 7 === 3) || (cat === 'partenaire' && i === 0),
          followUp: fo == null ? null : isoDay(new Date(today0().getTime() + fo * DAY)),
          created: created.toISOString(),
          history: hist,
        });
      }
    }
    return list;
  }

  /* Les données relues du navigateur sont vérifiées avant usage. */
  function clean(list) {
    if (!Array.isArray(list)) return null;
    const str = v => (typeof v === 'string' ? v.slice(0, 200) : '');
    const iso = v => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : new Date().toISOString());
    const ids = new Set();
    return list.filter(c => c && Number.isInteger(c.id) && c.id > 0 && !ids.has(c.id) && ids.add(c.id)).map(c => ({
      id: c.id, first: str(c.first), last: str(c.last), company: str(c.company), job: str(c.job),
      cat: CATS[c.cat] ? c.cat : 'prospect', city: str(c.city), phone: str(c.phone), email: str(c.email), fav: c.fav === true,
      followUp: typeof c.followUp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.followUp) ? c.followUp : null,
      created: iso(c.created),
      history: (Array.isArray(c.history) ? c.history : []).filter(h => h && typeof h === 'object').map(h => ({ type: TYPES[h.type] ? h.type : 'note', text: str(h.text).slice(0, 2000), at: iso(h.at) })),
    }));
  }
  let C;
  try { C = clean(JSON.parse(local.get(KEY))); } catch (e) { C = null; }
  if (!C) C = seed();
  let nextId = C.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  let saveWarned = false;
  function save() {
    if (!local.set(KEY, JSON.stringify(C)) && !saveWarned) { saveWarned = true; toast('Votre navigateur bloque l’enregistrement : les changements seront perdus à la fermeture.'); }
  }
  const byId = id => C.find(c => c.id === id);
  const full = c => `${c.first} ${c.last}`.trim();
  const initials = c => `${(c.first || '').charAt(0)}${(c.last || '').charAt(0)}`.toUpperCase() || '?';
  const lastAt = c => c.history.length ? c.history[0].at : c.created;
  const hay = c => norm([c.first, c.last, c.company, c.job, c.city, c.email, CATS[c.cat].label].join(' '));

  /* ---------- État ---------- */
  const S = { list: 'all', q: '', sort: local.get('carnet-sort') || 'name', open: null, flash: new Set() };
  if (!['name', 'recent', 'company', 'added'].includes(S.sort)) S.sort = 'name';
  const sel = new Set();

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
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-act';
      b.textContent = action.label;
      b.addEventListener('click', () => { t.classList.remove('show'); clearTimeout(toastTimer); action.fn(); });
      t.append(b);
    }
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), action ? 7000 : 3800);
  }

  /* ---------- Liste ---------- */
  const LIST_TITLES = { all: 'Tous les contacts', fav: 'Favoris', relance: 'À relancer' };
  const listTitle = l => LIST_TITLES[l] || CATS[l].plural;
  const inList = (c, l) => l === 'all' || (l === 'fav' ? c.fav : l === 'relance' ? isDue(c) : c.cat === l);
  const cmp = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' });
  function visible() {
    const base = C.filter(c => inList(c, S.list));
    const q = norm(S.q.trim());
    const qd = digits(S.q);
    const list = q ? base.filter(c => hay(c).includes(q) || (qd.length >= 3 && digits(c.phone).includes(qd))) : base.slice();
    if (S.list === 'relance') list.sort((a, b) => a.followUp < b.followUp ? -1 : a.followUp > b.followUp ? 1 : cmp(full(a), full(b)));
    else if (S.sort === 'recent') list.sort((a, b) => lastAt(b).localeCompare(lastAt(a)));
    else if (S.sort === 'added') list.sort((a, b) => b.created.localeCompare(a.created) || b.id - a.id);
    else if (S.sort === 'company') list.sort((a, b) => (!a.company - !b.company) || cmp(a.company || '', b.company || '') || cmp(full(a), full(b)));
    else list.sort((a, b) => cmp(full(a), full(b)));
    return { base, list };
  }
  function groupKey(c) {
    if (S.list === 'relance' || S.sort === 'recent' || S.sort === 'added') return null;
    const src = S.sort === 'company' ? c.company : full(c);
    if (!src) return 'Sans entreprise';
    const ch = norm(src).charAt(0).toUpperCase();
    return /[A-Z]/.test(ch) ? ch : '#';
  }
  function rowHtml(c) {
    const fo = c.followUp ? followInfo(c.followUp) : null;
    const due = fo && fo.due ? `<span class="due">${icon('i-clock')}${fo.short}</span>` : '';
    const name = esc(full(c));
    return `<tr class="row${sel.has(c.id) ? ' is-sel' : ''}${S.flash.has(c.id) ? ' is-flash' : ''}" data-id="${c.id}">
      <td class="c-chk"><input type="checkbox" data-sel="${c.id}" aria-label="Sélectionner ${name}"${sel.has(c.id) ? ' checked' : ''} /></td>
      <td class="c-who"><div class="who"><span class="av cat-${c.cat}" aria-hidden="true">${esc(initials(c))}</span><span class="who-txt"><button class="who-btn" type="button" data-open="${c.id}">${name}</button><small>${esc(c.job || '')}${c.company ? `<span class="co-inline">${c.job ? ' · ' : ''}${esc(c.company)}</span>` : ''}</small></span></div></td>
      <td class="c-co">${c.company ? esc(c.company) : '<span class="muted">—</span>'}</td>
      <td class="c-cat"><span class="chip cat-${c.cat}"><i class="dot"></i>${CATS[c.cat].label}</span>${due ? `<span class="m-due">${due}</span>` : ''}</td>
      <td class="c-tel">${esc(c.phone)}</td>
      <td class="c-city">${c.city ? esc(c.city) : '<span class="muted">—</span>'}</td>
      <td class="c-last"><span class="last"><span>${rel(lastAt(c))}</span>${due}</span></td>
      <td class="c-act"><span class="row-acts"><button class="icon-btn star" type="button" data-fav="${c.id}" aria-pressed="${c.fav}" aria-label="${c.fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${name}">${icon('i-star')}</button><button class="icon-btn ra-edit" type="button" data-edit="${c.id}" aria-label="Modifier ${name}">${icon('i-pencil')}</button><button class="icon-btn ra-del" type="button" data-del="${c.id}" aria-label="Supprimer ${name}">${icon('i-trash')}</button></span></td>
    </tr>`;
  }
  function emptyHtml(base) {
    const q = S.q.trim();
    if (!C.length) return `${icon('i-book')}<b>Votre carnet est vide.</b><p>Ajoutez un premier contact ou importez la liste que vous tenez dans Excel.</p><div class="empty-acts"><button class="btn btn-primary" type="button" data-new>${icon('i-plus')}Ajouter un contact</button> <button class="btn btn-ghost" type="button" data-import>${icon('i-upload')}Importer un fichier</button></div>`;
    if (q && base.length) return `${icon('i-search')}<b>Aucun contact ne correspond à « ${esc(q)} ».</b><p>Vérifiez l’orthographe, ou cherchez par entreprise, par ville ou par numéro de téléphone.</p><button class="btn btn-ghost" type="button" data-clear-q>Effacer la recherche</button>`;
    if (S.list === 'fav') return `${icon('i-star')}<b>Aucun favori pour l’instant.</b><p>Touchez l’étoile d’un contact pour le retrouver ici en un clic.</p>`;
    if (S.list === 'relance') return `${icon('i-check')}<b>Aucune relance en attente.</b><p>Programmez une relance depuis la fiche d’un contact : il apparaîtra ici le jour venu.</p>`;
    return `${icon('i-users')}<b>Aucun ${CATS[S.list] ? CATS[S.list].label.toLowerCase() : 'contact'} pour l’instant.</b><p>Les contacts que vous classerez dans cette catégorie apparaîtront ici.</p><button class="btn btn-primary" type="button" data-new>${icon('i-plus')}Ajouter un contact</button>`;
  }
  function render() {
    const { base, list } = visible();
    let html = '';
    let g = null;
    for (const c of list) {
      const k = groupKey(c);
      if (k && k !== g) { g = k; html += `<tr class="grp"><th colspan="8" scope="colgroup"><span class="grp-l">${esc(k)}</span></th></tr>`; }
      html += rowHtml(c);
    }
    $('#rows').innerHTML = html;
    S.flash.clear();
    const none = !list.length;
    $('#table').hidden = none;
    $('#empty').hidden = !none;
    if (none) $('#empty').innerHTML = emptyHtml(base);
    $('#listTitle').textContent = listTitle(S.list);
    $('#listCount').textContent = S.q.trim() ? `${list.length} sur ${base.length}` : String(base.length);
    $('#sortSel').value = S.list === 'relance' ? 'follow' : S.sort;
    $('#sortSel').disabled = S.list === 'relance';
    $('#sortSel').title = S.list === 'relance' ? 'Classés par date de relance' : '';
    $$('[data-list]').forEach(b => b.setAttribute('aria-current', String(b.dataset.list === S.list)));
    counts();
    syncBulk(list);
  }
  function counts() {
    const n = { all: C.length, fav: 0, relance: 0, client: 0, fournisseur: 0, partenaire: 0, prospect: 0 };
    for (const c of C) { if (c.fav) n.fav++; if (isDue(c)) n.relance++; n[c.cat]++; }
    $$('[data-count]').forEach(b => { const k = b.dataset.count; b.textContent = k === 'relance' && !n[k] ? '' : n[k]; });
  }
  function syncBulk(list) {
    for (const id of [...sel]) if (!byId(id)) sel.delete(id);
    const vis = (list || visible().list).map(c => c.id);
    const nSel = sel.size;
    const visSel = vis.filter(id => sel.has(id)).length;
    const all = $('#chkAll');
    all.checked = vis.length > 0 && visSel === vis.length;
    all.indeterminate = visSel > 0 && visSel < vis.length;
    $('#bulk').hidden = nSel === 0;
    if (!nSel) return;
    $('#bulkCount').textContent = `${plural(nSel, 'contact sélectionné', 'contacts sélectionnés')}`;
    const allFav = [...sel].every(id => byId(id).fav);
    $('#bulkFav').lastElementChild.textContent = allFav ? 'Retirer des favoris' : 'Ajouter aux favoris';
    $('#bulkFav').dataset.mode = allFav ? 'off' : 'on';
    const ba = $('#bulkAll');
    ba.hidden = visSel === vis.length;
    ba.innerHTML = `Tout <span>sélectionner</span> (${vis.length})`;
    ba.setAttribute('aria-label', `Tout sélectionner (${vis.length})`);
  }
  function setList(l) {
    if (S.list !== l) sel.clear();
    S.list = l;
    closeSide();
    render();
    window.scrollTo(0, 0);
  }
  function flashRow(id) {
    const row = $(`tr.row[data-id="${id}"]`);
    if (!row) return;
    const r = row.getBoundingClientRect();
    if (r.top < 140 || r.bottom > innerHeight - 20) window.scrollTo(0, Math.max(0, r.top + scrollY - innerHeight / 3));
  }

  /* ---------- Fiche contact ---------- */
  const drawer = $('#drawer');
  /* Après un nouveau rendu de la fiche, le clavier reprend là où il était. */
  const refocus = s => { const b = $(s, drawer); if (b) b.focus({ preventScroll: true }); };
  let followEditing = false;
  function followBox(c) {
    if (followEditing) {
      const min = isoDay(today0());
      const v = c.followUp && c.followUp >= min ? c.followUp : isoDay(new Date(today0().getTime() + DAY));
      return `<div class="follow"><div class="follow-edit"><input type="date" id="followIn" value="${v}" min="${min}" aria-label="Date de la relance" /><button class="btn btn-primary" type="button" data-follow-save>Enregistrer</button><button class="btn btn-ghost" type="button" data-follow-cancel>Annuler</button></div></div>`;
    }
    if (!c.followUp) return `<div class="follow">${icon('i-calendar')}<p>Aucune relance prévue<small>Programmez un rappel pour ne pas oublier ce contact.</small></p><button class="btn btn-ghost" type="button" data-follow-edit>Planifier</button></div>`;
    const fo = followInfo(c.followUp);
    return `<div class="follow${fo.due ? ' is-due' : ''}">${icon('i-clock')}<p>Relancer ${esc(c.first)}<small>${fo.txt}</small></p><button class="btn btn-primary" type="button" data-follow-done>${icon('i-check')}C’est fait</button><button class="btn btn-ghost" type="button" data-follow-edit>Reporter</button></div>`;
  }
  function renderSheet(newAt) {
    const c = byId(S.open);
    if (!c) { if (drawer.open) drawer.close(); return; }
    const keepType = ($('input[name="ntype"]:checked', drawer) || {}).value || 'note';
    const draft = ($('#noteText', drawer) || {}).value || '';
    const tl = c.history.map(h => `<li${h.at === newAt ? ' class="is-new"' : ''}><span class="tl-ic">${icon(TYPES[h.type] ? TYPES[h.type].icon : 'i-note')}</span><div class="tl-body"><b>${TYPES[h.type] ? TYPES[h.type].label : 'Note'}</b><time datetime="${esc(h.at)}">${rel(h.at)}</time>${h.type === 'creation' ? '' : `<p>${esc(h.text)}</p>`}</div></li>`).join('');
    $('#drBody').innerHTML = `
      <div class="dr-head"><span class="av cat-${c.cat}" aria-hidden="true">${esc(initials(c))}</span>
        <div class="dr-id"><h2 id="dTitle">${esc(full(c))}</h2><p>${esc([c.job, c.company].filter(Boolean).join(' · ') || 'Fonction et entreprise non renseignées')}</p>
          <div class="dr-tags"><span class="chip cat-${c.cat}"><i class="dot"></i>${CATS[c.cat].label}</span>${c.followUp && isDue(c) ? `<span class="due">${icon('i-clock')}À relancer</span>` : ''}</div></div>
        <button class="icon-btn star" type="button" data-fav="${c.id}" aria-pressed="${c.fav}" aria-label="${c.fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${icon('i-star')}</button>
        <button class="icon-btn" type="button" data-close aria-label="Fermer la fiche">${icon('i-x')}</button></div>
      <div class="dr-quick">
        <button type="button" data-act="call">${icon('i-phone')}Appeler</button>
        <button type="button" data-act="wa">${icon('i-msg')}WhatsApp</button>
        <button type="button" data-act="mail">${icon('i-mail')}E-mail</button>
        <button type="button" data-edit="${c.id}">${icon('i-pencil')}Modifier</button>
      </div>
      <section class="dr-sec"><h3>Coordonnées</h3><dl class="facts">
        <div><dt>${icon('i-phone')}<span class="sr-only">Téléphone</span></dt><dd>${esc(c.phone)} <button class="link-btn" type="button" data-act="copy">Copier</button></dd></div>
        <div><dt>${icon('i-mail')}<span class="sr-only">E-mail</span></dt><dd>${c.email ? esc(c.email) : '<span class="muted">Pas d’adresse e-mail</span>'}</dd></div>
        <div><dt>${icon('i-building')}<span class="sr-only">Entreprise</span></dt><dd>${c.company ? esc(c.company) : '<span class="muted">Entreprise non renseignée</span>'}</dd></div>
        <div><dt>${icon('i-pin')}<span class="sr-only">Ville</span></dt><dd>${c.city ? esc(c.city) : '<span class="muted">Ville non renseignée</span>'}</dd></div>
        <div><dt>${icon('i-calendar')}<span class="sr-only">Date d’ajout</span></dt><dd>Dans le carnet depuis le ${fDate(new Date(c.created), { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
      </dl></section>
      <section class="dr-sec"><h3>Prochaine relance</h3>${followBox(c)}</section>
      <section class="dr-sec"><h3>Historique des échanges</h3>
        <form class="note-form" id="noteForm" novalidate>
          <div class="note-types" role="radiogroup" aria-label="Type d’échange">${['note', 'appel', 'reunion', 'email'].map(t => `<label><input type="radio" name="ntype" value="${t}"${t === keepType ? ' checked' : ''} /><span>${icon(TYPES[t].icon)}${TYPES[t].label}</span></label>`).join('')}</div>
          <textarea id="noteText" rows="2" placeholder="Résumé d’un appel, d’une réunion, ou une information à retenir…" aria-label="Texte à ajouter à l’historique">${esc(newAt ? '' : draft)}</textarea>
          <em class="f-err" id="noteErr"></em>
          <button class="btn btn-primary" type="submit">Ajouter à l’historique</button>
        </form>
        <ol class="tl">${tl}</ol>
      </section>
      <div class="dr-foot"><button class="btn btn-danger-ghost" type="button" data-del="${c.id}">${icon('i-trash')}Supprimer ce contact</button></div>`;
  }
  function openSheet(id) {
    S.open = id;
    followEditing = false;
    $('#drBody').innerHTML = '';
    renderSheet();
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop = 0;
    $('[data-close]', drawer).focus({ preventScroll: true });
  }
  drawer.addEventListener('close', () => { S.open = null; followEditing = false; });

  /* ---------- Ajout et modification ---------- */
  const editor = $('#editor');
  let editId = null;
  const F = { first: $('#fFirst'), last: $('#fLast'), company: $('#fCompany'), job: $('#fJob'), phone: $('#fPhone'), email: $('#fMail'), city: $('#fCity'), follow: $('#fFollow'), note: $('#fNote') };
  function setErr(input, msg) {
    const f = input.closest('.field');
    f.classList.toggle('has-err', !!msg);
    $('.f-err', f).textContent = msg || '';
    input.setAttribute('aria-invalid', String(!!msg));
  }
  function openEditor(id) {
    editId = id || null;
    const c = id ? byId(id) : null;
    $('#edTitle').textContent = c ? 'Modifier le contact' : 'Nouveau contact';
    $('#edSave').textContent = c ? 'Enregistrer' : 'Ajouter le contact';
    $('#fNoteWrap').hidden = !!c;
    for (const k of Object.keys(F)) F[k].value = '';
    if (c) {
      F.first.value = c.first; F.last.value = c.last; F.company.value = c.company || ''; F.job.value = c.job || '';
      F.phone.value = c.phone; F.email.value = c.email || ''; F.city.value = c.city || ''; F.follow.value = c.followUp || '';
    }
    const cat = c ? c.cat : (CATS[S.list] ? S.list : 'client');
    $$('input[name="cat"]', editor).forEach(r => { r.checked = r.value === cat; });
    [F.first, F.last, F.phone, F.email].forEach(i => setErr(i, ''));
    editor.showModal();
    $('.ed-body', editor).scrollTop = 0;
    F.first.focus({ preventScroll: true });
  }
  $('#edForm').addEventListener('input', e => { if (e.target.closest('.field.has-err')) setErr(e.target, ''); });
  $('#edForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = k => F[k].value.trim();
    const errs = [];
    const check = (input, msg) => { setErr(input, msg); if (msg) errs.push(input); };
    check(F.first, v('first') ? '' : 'Indiquez le prénom.');
    check(F.last, v('last') ? '' : 'Indiquez le nom.');
    const pd = phoneDigits(v('phone'));
    const dup = pd && C.find(c => c.id !== editId && phoneDigits(c.phone) === pd);
    check(F.phone, !v('phone') ? 'Indiquez un numéro de téléphone.' : !pd ? 'Numéro camerounais attendu : 9 chiffres, par exemple 6 99 12 34 56.' : dup ? `Ce numéro est déjà enregistré pour ${full(dup)}.` : '');
    check(F.email, v('email') && !mailOk(v('email')) ? 'Adresse incomplète, par exemple nom@entreprise.cm.' : '');
    if (errs.length) { errs[0].focus(); return; }
    const data = { first: v('first'), last: v('last'), company: v('company'), job: v('job'), phone: fmtPhone(pd), email: v('email'), city: v('city'), cat: $('input[name="cat"]:checked', editor).value, followUp: F.follow.value || null };
    editor.close();
    if (editId) {
      Object.assign(byId(editId), data);
      save();
      render();
      if (S.open === editId) { renderSheet(); refocus('[data-edit]'); }
      toast('Modifications enregistrées.');
      return;
    }
    const now = new Date().toISOString();
    const c = Object.assign({ id: nextId++, fav: false, created: now, history: [] }, data);
    if (v('note')) c.history.push({ type: 'note', text: v('note'), at: now });
    c.history.push({ type: 'creation', text: 'Fiche créée', at: now });
    C.push(c);
    save();
    if (!inList(c, S.list) || (S.q.trim() && !hay(c).includes(norm(S.q.trim())))) { S.list = 'all'; S.q = ''; $('#q').value = ''; sel.clear(); }
    S.flash.add(c.id);
    render();
    flashRow(c.id);
    toast(`${full(c)} a été ajouté au carnet.`, { label: 'Ouvrir la fiche', fn: () => openSheet(c.id) });
  });

  /* ---------- Confirmation et suppression ---------- */
  const confirmDlg = $('#confirm');
  let confirmFn = null;
  function ask(title, text, ok, fn) {
    $('#cfTitle').textContent = title;
    $('#cfText').textContent = text;
    $('#cfOk').textContent = ok;
    confirmFn = fn;
    confirmDlg.showModal();
    $('[data-close]', confirmDlg).focus({ preventScroll: true });
  }
  $('#cfOk').addEventListener('click', () => { const fn = confirmFn; confirmFn = null; confirmDlg.close(); if (fn) fn(); });
  function removeContacts(ids) {
    const removed = [];
    C.forEach((c, i) => { if (ids.includes(c.id)) removed.push([i, c]); });
    C = C.filter(c => !ids.includes(c.id));
    ids.forEach(id => sel.delete(id));
    if (S.open && ids.includes(S.open) && drawer.open) drawer.close();
    save();
    render();
    const msg = removed.length === 1 ? `${full(removed[0][1])} a été supprimé.` : `${removed.length} contacts supprimés.`;
    toast(msg, {
      label: 'Annuler',
      fn: () => {
        removed.forEach(([i, c]) => C.splice(Math.min(i, C.length), 0, c));
        removed.forEach(([, c]) => S.flash.add(c.id));
        save();
        render();
        toast(removed.length === 1 ? 'Contact restauré.' : 'Contacts restaurés.');
      },
    });
  }
  function askDelete(ids) {
    if (!ids.length) return;
    if (ids.length === 1) {
      const c = byId(ids[0]);
      ask(`Supprimer ${full(c)} ?`, 'La fiche et tout son historique d’échanges seront supprimés.', 'Supprimer', () => removeContacts(ids));
    } else {
      ask(`Supprimer ${ids.length} contacts ?`, 'Les fiches sélectionnées et leur historique seront supprimés.', `Supprimer les ${ids.length}`, () => removeContacts(ids));
    }
  }

  /* ---------- Favoris ---------- */
  function toggleFav(id) {
    const c = byId(id);
    c.fav = !c.fav;
    save();
    render();
    if (S.open === id) renderSheet();
    const btn = $(`${S.open === id ? '#drawer' : '#rows'} [data-fav="${id}"]`);
    if (btn) btn.focus({ preventScroll: true });
    toast(c.fav ? `${full(c)} est dans vos favoris.` : `${full(c)} n’est plus dans vos favoris.`);
  }

  /* ---------- Export et import CSV ---------- */
  function download(name, rows) {
    const csv = '﻿' + rows.map(r => r.map(x => { const s = String(x == null ? '' : x).replace(/[\u00a0\u202f]/g, ' '); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  const HEAD = ['Prénom', 'Nom', 'Entreprise', 'Fonction', 'Catégorie', 'Téléphone', 'E-mail', 'Ville', 'Favori', 'Prochaine relance', 'Dernier échange'];
  function exportList(list, label) {
    if (!list.length) { toast('Aucun contact à exporter dans cette liste.'); return; }
    download(`contacts-${norm(label).replace(/[^a-z0-9]+/g, '-')}-${isoDay(new Date())}.csv`, [HEAD].concat(list.map(c => [c.first, c.last, c.company, c.job, CATS[c.cat].label, c.phone, c.email, c.city, c.fav ? 'oui' : '', c.followUp ? fDate(parseDay(c.followUp), { day: '2-digit', month: '2-digit', year: 'numeric' }) : '', fDate(new Date(lastAt(c)), { day: '2-digit', month: '2-digit', year: 'numeric' })])));
    toast(`${plural(list.length, 'contact exporté', 'contacts exportés')} : le fichier s’ouvre dans Excel.`);
  }
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const firstLine = text.split(/\r?\n/, 1)[0];
    const delim = [';', ',', '\t'].map(d => [d, firstLine.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = [];
    let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.some(x => x.trim())) rows.push(row);
        row = [];
      } else cur += ch;
    }
    row.push(cur);
    if (row.some(x => x.trim())) rows.push(row);
    return rows;
  }
  const COLS = {
    first: ['prenom', 'first name', 'firstname', 'prenoms'],
    last: ['nom', 'last name', 'lastname', 'nom de famille'],
    full: ['nom complet', 'name', 'contact', 'full name'],
    company: ['entreprise', 'societe', 'company', 'organisation', 'structure'],
    job: ['fonction', 'poste', 'job', 'titre'],
    cat: ['categorie', 'category', 'type'],
    phone: ['telephone', 'tel', 'phone', 'mobile', 'portable', 'numero', 'whatsapp'],
    email: ['e-mail', 'email', 'mail', 'courriel', 'adresse e-mail'],
    city: ['ville', 'city', 'localite'],
  };
  function importText(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) return { error: 'Le fichier ne contient pas de contacts : il faut une ligne d’en-tête, puis une ligne par contact.' };
    const head = rows[0].map(h => norm(h).trim());
    const idx = {};
    for (const [k, names] of Object.entries(COLS)) idx[k] = head.findIndex(h => names.includes(h));
    if (idx.first < 0 && idx.last < 0 && idx.full < 0) return { error: 'Colonne « Nom » introuvable. Téléchargez le modèle pour voir les colonnes attendues.' };
    const added = [];
    let noName = 0, dups = 0;
    const now = Date.now();
    for (const r of rows.slice(1)) {
      const g = k => (idx[k] >= 0 ? (r[idx[k]] || '').trim() : '');
      let first = g('first'), last = g('last');
      if (!first && !last && g('full')) { const parts = g('full').split(/\s+/); first = parts.shift(); last = parts.join(' '); }
      if (!first && last && idx.first < 0) { const parts = last.split(/\s+/); if (parts.length > 1) { first = parts.shift(); last = parts.join(' '); } }
      if (!first && !last) { noName++; continue; }
      const pd = phoneDigits(g('phone'));
      if (pd && (C.some(c => phoneDigits(c.phone) === pd) || added.some(c => phoneDigits(c.phone) === pd))) { dups++; continue; }
      const cn = norm(g('cat'));
      const cat = Object.keys(CATS).find(k => cn.startsWith(k)) || 'prospect';
      const at = new Date(now - added.length).toISOString();
      added.push({ id: nextId++, first, last, company: g('company'), job: g('job'), cat, phone: pd ? fmtPhone(pd) : g('phone'), email: mailOk(g('email')) ? g('email') : '', city: g('city'), fav: false, followUp: null, created: at, history: [{ type: 'creation', text: 'Fiche créée', at }] });
    }
    return { added, noName, dups };
  }
  function readFile(file) {
    const err = $('#imErr');
    err.hidden = true;
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && !/csv|text\/plain/.test(file.type)) { err.textContent = `« ${file.name} » n’est pas un fichier CSV. Dans Excel : Fichier, Enregistrer sous, format CSV.`; err.hidden = false; return; }
    if (file.size > 2e6) { err.textContent = 'Fichier trop volumineux pour la démo (2 Mo au maximum).'; err.hidden = false; return; }
    const go = enc => {
      const fr = new FileReader();
      fr.onload = () => {
        const text = String(fr.result);
        if (enc === 'utf-8' && text.includes('�')) { go('windows-1252'); return; }
        const res = importText(text);
        if (res.error) { err.textContent = res.error; err.hidden = false; return; }
        if (!res.added.length) {
          err.textContent = res.dups ? `Rien à importer : ${plural(res.dups, 'contact est déjà', 'contacts sont déjà')} dans le carnet.` : 'Aucune ligne exploitable : chaque contact doit avoir au moins un nom.';
          err.hidden = false;
          return;
        }
        C.push(...res.added);
        save();
        $('#importer').close();
        S.list = 'all'; S.q = ''; $('#q').value = ''; S.sort = 'added'; sel.clear();
        res.added.forEach(c => S.flash.add(c.id));
        render();
        window.scrollTo(0, 0);
        const extra = [res.noName ? plural(res.noName, 'ligne ignorée (sans nom)', 'lignes ignorées (sans nom)') : '', res.dups ? plural(res.dups, 'doublon écarté', 'doublons écartés') : ''].filter(Boolean).join(', ');
        const ids = res.added.map(c => c.id);
        toast(`${plural(res.added.length, 'contact importé', 'contacts importés')}${extra ? ` ; ${extra}` : ''}.`, {
          label: 'Annuler',
          fn: () => { C = C.filter(c => !ids.includes(c.id)); save(); render(); toast('Import annulé.'); },
        });
      };
      fr.onerror = () => { err.textContent = 'Lecture du fichier impossible. Réessayez avec un autre fichier.'; err.hidden = false; };
      fr.readAsText(file, enc);
    };
    go('utf-8');
  }
  const fileIn = $('#fileIn');
  fileIn.addEventListener('change', () => { readFile(fileIn.files[0]); fileIn.value = ''; });
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', e => { e.preventDefault(); readFile(e.dataTransfer.files[0]); });
  function openImport() { closeSide(); $('#imErr').hidden = true; $('#importer').showModal(); }

  /* ---------- Connexion ---------- */
  const DEMO_MAIL = 'demo@sipatech.cm', DEMO_PASS = 'demo1234';
  const isLogged = () => local.get('carnet-session') === '1' || session.get('carnet-session') === '1';
  function showApp() {
    $('#login').hidden = true;
    $('#app').hidden = false;
    document.title = 'Carnet — Contacts (démo)';
    render();
  }
  function showLogin() {
    $('#app').hidden = true;
    $('#login').hidden = false;
    document.title = 'Connexion — Carnet (démo)';
    $('#lgMail').value = DEMO_MAIL;
    $('#lgPass').value = DEMO_PASS;
    $('#lgErr').hidden = true;
    $$('#loginForm .field').forEach(f => f.classList.remove('has-err'));
    const b = $('#lgBtn');
    b.classList.remove('is-busy');
    b.firstElementChild.textContent = 'Se connecter';
  }
  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const mail = $('#lgMail').value.trim().toLowerCase(), pass = $('#lgPass').value;
    const err = $('#lgErr');
    const mark = (el, on) => el.closest('.field').classList.toggle('has-err', on);
    let msg = '';
    if (!mail) msg = 'Indiquez votre adresse e-mail.';
    else if (!pass) msg = 'Indiquez votre mot de passe.';
    else if (mail !== DEMO_MAIL || pass !== DEMO_PASS) msg = `E-mail ou mot de passe incorrect. Pour la démo : ${DEMO_MAIL} et ${DEMO_PASS}.`;
    const wrong = !!mail && !!pass && (mail !== DEMO_MAIL || pass !== DEMO_PASS);
    mark($('#lgMail'), !mail || wrong);
    mark($('#lgPass'), (!!mail && !pass) || wrong);
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) return;
    const b = $('#lgBtn');
    b.classList.add('is-busy');
    b.firstElementChild.textContent = 'Connexion…';
    setTimeout(() => {
      if ($('#lgStay').checked) local.set('carnet-session', '1'); else session.set('carnet-session', '1');
      showApp();
      toast('Bonjour Awa ! Votre carnet est à jour.');
    }, 650);
  });
  $('#loginForm').addEventListener('input', () => { $('#lgErr').hidden = true; $$('#loginForm .field').forEach(f => f.classList.remove('has-err')); });
  $('#pwToggle').addEventListener('click', e => {
    const b = e.currentTarget, inp = $('#lgPass');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
    b.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    $('use', b).setAttribute('href', show ? '#i-eye-off' : '#i-eye');
  });
  $('#forgot').addEventListener('click', () => toast('Démo : un lien pour choisir un nouveau mot de passe partirait vers votre adresse e-mail.'));

  /* ---------- Menu sur mobile ---------- */
  const side = $('#side');
  function openSide() { side.classList.add('open'); $('#scrim').hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); ($('.lists [aria-current="true"]') || $('.lists button')).focus({ preventScroll: true }); }
  function closeSide() { if (!side.classList.contains('open')) return; side.classList.remove('open'); $('#scrim').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); }

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-close]')) { const d = t.closest('dialog'); if (d) d.close(); return; }
    const nw = t.closest('[data-new]');
    if (nw) { closeSide(); openEditor(); return; }
    if (t.closest('[data-import]') || t.closest('#importBtn')) { openImport(); return; }
    const li = t.closest('[data-list]');
    if (li) { setList(li.dataset.list); return; }
    const fv = t.closest('[data-fav]');
    if (fv) { toggleFav(+fv.dataset.fav); return; }
    const ed = t.closest('[data-edit]');
    if (ed) { openEditor(+ed.dataset.edit); return; }
    const dl = t.closest('[data-del]');
    if (dl) { askDelete([+dl.dataset.del]); return; }
    const sb = t.closest('[data-sel]');
    if (sb) {
      const id = +sb.dataset.sel;
      if (sb.checked) sel.add(id); else sel.delete(id);
      sb.closest('tr').classList.toggle('is-sel', sb.checked);
      syncBulk();
      return;
    }
    const op = t.closest('[data-open]');
    if (op) { openSheet(+op.dataset.open); return; }
    const chkCell = t.closest('td.c-chk');
    if (chkCell && t.tagName !== 'INPUT') { $('input', chkCell).click(); return; }
    if (t.closest('[data-clear-q]')) { S.q = ''; $('#q').value = ''; render(); $('#q').focus({ preventScroll: true }); return; }
    const row = t.closest('tr.row');
    if (row && !t.closest('button, input, a')) { openSheet(+row.dataset.id); return; }

    // Fiche contact
    const act = t.closest('[data-act]');
    if (act && S.open) {
      const c = byId(S.open);
      const a = act.dataset.act;
      if (a === 'call') toast(`Démo : votre téléphone appellerait ${c.phone}.`);
      else if (a === 'wa') toast(`Démo : WhatsApp s’ouvrirait sur la conversation avec ${c.first}.`);
      else if (a === 'mail') toast(c.email ? `Démo : votre messagerie s’ouvrirait avec l’adresse ${c.email}.` : 'Ajoutez d’abord une adresse e-mail à ce contact (bouton Modifier).');
      else if (a === 'copy') {
        const done = () => toast(`Numéro copié : ${c.phone}`);
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(c.phone.replace(/ /g, ' ')).then(done, () => toast('Copie impossible dans ce navigateur : sélectionnez le numéro à la main.'));
        else toast('Copie impossible dans ce navigateur : sélectionnez le numéro à la main.');
      }
      return;
    }
    if (t.closest('[data-follow-edit]')) { followEditing = true; renderSheet(); const i = $('#followIn'); if (i) i.focus({ preventScroll: true }); return; }
    if (t.closest('[data-follow-cancel]')) { followEditing = false; renderSheet(); refocus('[data-follow-edit]'); return; }
    if (t.closest('[data-follow-save]')) {
      const c = byId(S.open), v = $('#followIn').value;
      if (!v) { $('#followIn').focus(); return; }
      if (v < isoDay(today0())) { toast('Choisissez une date à partir d’aujourd’hui.'); $('#followIn').focus(); return; }
      c.followUp = v;
      followEditing = false;
      save(); render(); renderSheet(); refocus('[data-follow-done]');
      toast(`Relance programmée : ${followInfo(v).txt.toLowerCase()}.`);
      return;
    }
    if (t.closest('[data-follow-done]')) {
      const c = byId(S.open);
      const at = new Date().toISOString();
      c.followUp = null;
      c.history.unshift({ type: 'relance', text: `${c.first} a été relancé`, at });
      save(); render(); renderSheet(at); refocus('[data-follow-edit]');
      toast('Relance notée dans l’historique.');
      return;
    }

    // Sélection multiple
    if (t.closest('#bulkClear')) { sel.clear(); render(); return; }
    if (t.closest('#bulkAll')) { visible().list.forEach(c => sel.add(c.id)); render(); return; }
    if (t.closest('#bulkFav')) {
      const on = $('#bulkFav').dataset.mode === 'on';
      const n = sel.size;
      sel.forEach(id => { byId(id).fav = on; });
      save(); render();
      toast(on ? `${plural(n, 'contact ajouté', 'contacts ajoutés')} aux favoris.` : `${plural(n, 'contact retiré', 'contacts retirés')} des favoris.`);
      return;
    }
    if (t.closest('#bulkExport')) { exportList(C.filter(c => sel.has(c.id)).sort((a, b) => cmp(full(a), full(b))), 'selection'); return; }
    if (t.closest('#bulkDel')) { askDelete([...sel]); return; }

    if (t.closest('#exportBtn')) { closeSide(); exportList(visible().list, S.list === 'all' ? 'tous' : listTitle(S.list)); return; }
    if (t.closest('#tplBtn')) {
      download('modele-contacts.csv', [HEAD.slice(0, 8), ['Mireille', 'Ekambi', 'Hôtel Les Cocotiers', 'Gérante', 'Client', '+237 600 11 22 33', 'mireille.ekambi@exemple.cm', 'Kribi'], ['Boris', 'Tchamba', 'Matériaux du Centre', 'Commercial', 'Fournisseur', '+237 600 44 55 66', '', 'Yaoundé']]);
      toast('Modèle téléchargé : remplissez-le dans Excel, puis importez-le ici.');
      return;
    }
    if (t.closest('#resetBtn')) {
      ask('Réinitialiser la démo ?', 'Les contacts d’origine reviennent. Vos ajouts, modifications et suppressions seront effacés.', 'Réinitialiser', () => {
        C = seed(); nextId = C.reduce((m, c) => Math.max(m, c.id), 0) + 1;
        S.list = 'all'; S.q = ''; S.sort = 'name'; $('#q').value = ''; sel.clear();
        local.del('carnet-sort');
        save(); closeSide(); render(); window.scrollTo(0, 0);
        toast('Démo réinitialisée.');
      });
      return;
    }
    if (t.closest('#logoutBtn')) { local.del('carnet-session'); session.del('carnet-session'); closeSide(); sel.clear(); showLogin(); window.scrollTo(0, 0); toast('Vous êtes déconnecté.'); return; }
    if (t.closest('#menuBtn')) { openSide(); return; }
    if (t.closest('#sideClose') || t.closest('#scrim')) { closeSide(); $('#menuBtn').focus({ preventScroll: true }); }
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'chkAll') {
      const ids = visible().list.map(c => c.id);
      if (e.target.checked) ids.forEach(id => sel.add(id)); else ids.forEach(id => sel.delete(id));
      render();
    } else if (e.target.id === 'sortSel') {
      S.sort = e.target.value;
      local.set('carnet-sort', S.sort);
      render();
    } else if (e.target.id === 'bulkCat' && e.target.value) {
      const cat = e.target.value;
      const n = sel.size;
      sel.forEach(id => { byId(id).cat = cat; });
      e.target.value = '';
      save(); render();
      toast(`${plural(n, 'contact classé', 'contacts classés')} en « ${CATS[cat].label} ».`);
    }
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'noteForm') return;
    e.preventDefault();
    const c = byId(S.open);
    const txt = $('#noteText').value.trim();
    if (!txt) { $('#noteErr').textContent = 'Écrivez quelques mots avant d’ajouter.'; $('#noteText').focus(); return; }
    const type = $('input[name="ntype"]:checked', drawer).value;
    const at = new Date().toISOString();
    c.history.unshift({ type, text: txt, at });
    save(); render(); renderSheet(at); refocus('#noteText');
    toast(`${TYPES[type].label} ajouté${type === 'note' || type === 'reunion' ? 'e' : ''} à l’historique de ${c.first}.`);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'noteText') $('#noteErr').textContent = '';
    if (e.target.id === 'q') { S.q = e.target.value; render(); }
  });

  /* Fenêtres : le fond ferme seulement si l'appui a commencé sur le fond. */
  $$('dialog').forEach(d => {
    let downOnBackdrop = false;
    d.addEventListener('pointerdown', e => { downOnBackdrop = e.target === d; });
    d.addEventListener('click', e => { if (e.target === d && downOnBackdrop) d.close(); });
  });

  /* Clavier */
  document.addEventListener('keydown', e => {
    if ($('#app').hidden) return;
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    const dialogOpen = $$('dialog[open]').length > 0;
    if (!typing && !dialogOpen && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === '/') { e.preventDefault(); closeSide(); $('#q').focus(); return; }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); closeSide(); openEditor(); return; }
    }
    if (e.key === 'Escape' && side.classList.contains('open')) { closeSide(); $('#menuBtn').focus({ preventScroll: true }); }
    if (e.key === 'Escape' && e.target.id === 'q' && S.q) { S.q = ''; e.target.value = ''; render(); }
  });

  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* Démarrage */
  if (isLogged()) showApp(); else showLogin();
})();
