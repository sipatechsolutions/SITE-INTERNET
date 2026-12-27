/* L'Iroko, démo d'école bilingue (SIPA Tech Solutions). Données fictives. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NBSP = ' ';
  const nb = s => String(s).replace(/[   ]/g, NBSP);
  const money = n => nb(Math.round(n).toLocaleString('fr-FR')) + NBSP + 'FCFA';
  const moneyEn = n => Math.round(n).toLocaleString('en-US') + NBSP + 'FCFA';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const phoneOk = v => /^(\+?237)?6\d{8}$/.test(v.replace(/[\s.-]/g, ''));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  /* ---------- Langue ---------- */
  let lang = store.get('iroko-lang', 'fr') === 'en' ? 'en' : 'fr';
  const L = (fr, en) => (lang === 'en' ? en : fr);
  const T = o => (lang === 'en' ? o.en : o.fr);
  const price = n => (lang === 'en' ? moneyEn(n) : money(n));
  const colon = () => (lang === 'en' ? ': ' : NBSP + ': ');

  /* Heure de Yaoundé (UTC+1, sans heure d'été) */
  function localNow() {
    const n = new Date();
    return new Date(n.getTime() + (n.getTimezoneOffset() + 60) * 60000);
  }
  const pad = n => String(n).padStart(2, '0');
  const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const longDay = d => (lang === 'en' ? `${DAYS_EN[d.getDay()]} ${d.getDate()} ${MONTHS_EN[d.getMonth()]}` : `${DAYS_FR[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()]}`);
  const longDate = d => (lang === 'en' ? `${d.getDate()} ${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}` : `${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`);
  const dateOf = v => new Date(v + 'T12:00');
  function hourLabel(min) {
    const h = Math.floor(min / 60), m = min % 60;
    if (lang === 'en') return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
    return `${h}${NBSP}h${m ? ' ' + pad(m) : ''}`;
  }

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
    toastTimer = setTimeout(() => t.classList.remove('show'), 3800);
  }
  function replay(el, cls) {
    if (reduce || !el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  /* Texte riche sans innerHTML : chaînes et { b: '…' } */
  function rich(el, parts) {
    el.textContent = '';
    parts.forEach(p => {
      if (typeof p === 'string') el.append(p);
      else { const b = document.createElement('b'); b.textContent = p.b; el.append(b); }
    });
  }

  /* ---------- Données ---------- */
  const LEVELS = {
    mat: { fr: 'Maternelle', en: 'Nursery', sub: { fr: 'Petite à grande section, ou Nursery One et Two', en: 'Petite to grande section, or Nursery One and Two' }, fee: 250000 },
    prim: { fr: 'Primaire', en: 'Primary', sub: { fr: 'SIL à CM2, ou Class One à Six', en: 'SIL to CM2, or Class One to Six' }, fee: 285000 },
    col: { fr: 'Collège', en: 'Lower secondary', sub: { fr: '6e à 3e, ou Form One à Five', en: '6e to 3e, or Form One to Five' }, fee: 340000 },
    lyc: { fr: 'Lycée', en: 'Upper secondary', sub: { fr: '2nde à terminale, ou Lower et Upper Sixth', en: '2nde to terminale, or Lower and Upper Sixth' }, fee: 390000 },
  };
  const CANTINE = 135000, BUS = 162000, INSCR = 30000, MAX_KIDS = 5;

  const CYCLES = [
    {
      k: 'mat', icon: 'i-pencil', img: 'cy-mat', fee: 'mat',
      name: { fr: 'Maternelle', en: 'Nursery' }, age: { fr: '3 à 5 ans', en: 'Ages 3 to 5' },
      lead: { fr: 'Éveil, langage, motricité et premières lettres, dans des classes lumineuses avec une aide-maternelle dans chaque classe.', en: 'Discovery, language, movement and first letters, in bright classrooms with a teaching assistant in every class.' },
      sys: [
        { h: { fr: 'Francophone', en: 'French system' }, p: { fr: 'Petite, moyenne et grande section', en: 'Petite, moyenne and grande section' }, exam: { fr: "Pas d'examen, un carnet de progrès chaque trimestre", en: 'No exam, a progress booklet each term' }, ei: 'i-book' },
        { h: { fr: 'Anglophone', en: 'English system' }, p: { fr: 'Nursery One et Nursery Two', en: 'Nursery One and Nursery Two' }, exam: { fr: 'Un bilan écrit en anglais à la fin de chaque trimestre', en: 'A written progress report at the end of each term' }, ei: 'i-book' },
      ],
      meta: [{ i: 'i-clock', fr: "7 h 30 à 12 h 30, garderie jusqu'à 16 h", en: '7:30 am to 12:30 pm, day care until 4 pm' }, { i: 'i-users', fr: '25 enfants par classe au plus', en: '25 children per class at most' }],
    },
    {
      k: 'prim', icon: 'i-book', img: 'cy-prim', fee: 'prim',
      name: { fr: 'Primaire', en: 'Primary' }, age: { fr: '6 à 11 ans', en: 'Ages 6 to 11' },
      lead: { fr: "Lecture, écriture, calcul et sciences, avec de l'anglais tous les jours et une heure d'informatique par semaine.", en: 'Reading, writing, maths and science, with English every day and one hour of computing a week.' },
      sys: [
        { h: { fr: 'Francophone', en: 'French system' }, p: { fr: 'SIL, CP, CE1, CE2, CM1 et CM2', en: 'SIL, CP, CE1, CE2, CM1 and CM2' }, exam: { fr: "CEP et concours d'entrée en 6e", en: 'CEP and the entrance exam to 6e' } },
        { h: { fr: 'Anglophone', en: 'English system' }, p: { fr: 'De Class One à Class Six', en: 'Class One to Class Six' }, exam: { fr: 'First School Leaving Certificate et Common Entrance', en: 'First School Leaving Certificate and Common Entrance' } },
      ],
      meta: [{ i: 'i-clock', fr: '7 h 30 à 15 h 30', en: '7:30 am to 3:30 pm' }, { i: 'i-users', fr: '30 élèves par classe au plus', en: '30 pupils per class at most' }],
    },
    {
      k: 'sec', icon: 'i-cap', img: 'cy-sec', fee: 'col',
      name: { fr: 'Secondaire', en: 'Secondary' }, age: { fr: '12 à 18 ans', en: 'Ages 12 to 18' },
      lead: { fr: "Enseignement général, séries scientifiques et littéraires, avec une étude surveillée chaque soir pour les classes d'examen.", en: 'General education, science and arts streams, with supervised study every evening for exam classes.' },
      sys: [
        { h: { fr: 'Francophone', en: 'French system' }, p: { fr: 'De la 6e à la terminale', en: 'From 6e to terminale' }, exam: { fr: 'BEPC, probatoire et baccalauréat', en: 'BEPC, probatoire and baccalauréat' } },
        { h: { fr: 'Anglophone', en: 'English system' }, p: { fr: 'De Form One à Upper Sixth', en: 'Form One to Upper Sixth' }, exam: { fr: 'GCE O Level et GCE A Level', en: 'GCE O Level and GCE A Level' } },
      ],
      meta: [{ i: 'i-clock', fr: '7 h 30 à 16 h 30', en: '7:30 am to 4:30 pm' }, { i: 'i-users', fr: '30 élèves par classe au plus', en: '30 students per class at most' }],
    },
    {
      k: 'adu', icon: 'i-clock', img: 'cy-adu', fee: null,
      name: { fr: 'Adultes', en: 'Adults' }, age: { fr: 'Cours du soir', en: 'Evening classes' },
      lead: { fr: "Des cours du soir et du samedi pour les adultes, en sessions de trois mois, avec un certificat de l'école à la fin de chaque session.", en: 'Evening and Saturday classes for adults, in three-month sessions, with a school certificate at the end of each session.' },
      sys: [
        { h: { fr: 'Formations', en: 'Courses' }, p: { fr: 'Anglais professionnel, bureautique, comptabilité sur ordinateur', en: 'Business English, office software, computer accounting' }, exam: { fr: 'Certificat de fin de formation', en: 'End-of-course certificate' } },
        { h: { fr: 'Prochaine session', en: 'Next session' }, p: { fr: 'Lundi 1er février 2027', en: 'Monday 1 February 2027' }, exam: { fr: "Inscriptions ouvertes jusqu'au 25 janvier", en: 'Enrolment open until 25 January' }, ei: 'i-cal' },
      ],
      meta: [{ i: 'i-clock', fr: 'Lundi à jeudi 17 h 30 à 19 h 30, samedi 8 h à 12 h', en: 'Monday to Thursday 5:30 to 7:30 pm, Saturday 8 am to noon' }, { i: 'i-users', fr: '15 adultes par groupe au plus', en: '15 adults per group at most' }],
    },
  ];

  const CLASSES = {
    fr: [['mat', ['Petite section', 'Moyenne section', 'Grande section']], ['prim', ['SIL', 'CP', 'CE1', 'CE2', 'CM1', 'CM2']], ['sec', ['6e', '5e', '4e', '3e', '2nde', '1re', 'Terminale']]],
    en: [['mat', ['Nursery One', 'Nursery Two']], ['prim', ['Class One', 'Class Two', 'Class Three', 'Class Four', 'Class Five', 'Class Six']], ['sec', ['Form One', 'Form Two', 'Form Three', 'Form Four', 'Form Five', 'Lower Sixth', 'Upper Sixth']]],
  };
  const GROUPS = { mat: { fr: 'Maternelle', en: 'Nursery' }, prim: { fr: 'Primaire', en: 'Primary' }, sec: { fr: 'Secondaire', en: 'Secondary' } };

  const GALLERY = [
    { img: 'gal-route', r: [3, 4], fr: "Sur le chemin de l'école", en: 'On the way to school' },
    { img: 'gal-mat', r: [3, 4], fr: 'En maternelle', en: 'In the nursery class' },
    { img: 'gal-info', r: [4, 3], fr: 'La salle informatique', en: 'The computer room' },
    { img: 'gal-cantine', r: [4, 3], fr: 'À la cantine', en: 'Lunch at the canteen' },
    { img: 'gal-diplome', r: [3, 4], fr: 'La remise des diplômes', en: 'Graduation day' },
    { img: 'gal-recre', r: [3, 4], fr: 'La récréation', en: 'Break time' },
  ];

  const FAMILY = [
    {
      name: 'Léa', init: 'L', cls: { fr: 'CM1', en: 'CM1' },
      marks: [[{ fr: 'Français', en: 'French' }, 15], [{ fr: 'Mathématiques', en: 'Maths' }, 13.5], [{ fr: 'Anglais', en: 'English' }, 16], [{ fr: 'Sciences', en: 'Science' }, 14], [{ fr: 'Histoire et géographie', en: 'History and geography' }, 15]],
      remark: { fr: 'Bon trimestre. Léa participe beaucoup, continue ainsi.', en: 'A good term. Léa takes part a lot, keep it up.' }, teacher: 'Mme Ekotto',
      inst: [168000, 126000, 126000], paidOn: { fr: 'Payée le 2 sept. par MTN MoMo', en: 'Paid on 2 Sept by MTN MoMo' },
      msgs: [
        { init: 'ME', from: 'Mme Ekotto', role: { fr: 'maîtresse du CM1', en: 'CM1 teacher' }, when: { fr: 'hier', en: 'yesterday' }, isNew: true, text: { fr: "Sortie au Musée national le vendredi 22 janvier. Merci de signer l'autorisation dans le cahier de liaison.", en: 'Trip to the National Museum on Friday 22 January. Please sign the permission slip in the home-school notebook.' } },
        { init: 'S', from: 'Secrétariat', fromEn: 'School office', role: { fr: "L'Iroko", en: "L'Iroko" }, when: { fr: '20 déc.', en: '20 Dec' }, text: { fr: 'Rappel : la 2e tranche est à régler avant le 15 janvier, par Mobile Money ou à la caisse.', en: 'Reminder: instalment 2 is due by 15 January, by Mobile Money or at the school office.' } },
      ],
    },
    {
      name: 'Junior', init: 'J', cls: { fr: 'Form Two', en: 'Form Two' },
      marks: [[{ fr: 'Anglais', en: 'English Language' }, 14], [{ fr: 'Mathématiques', en: 'Mathematics' }, 12], [{ fr: 'Français', en: 'French' }, 15.5], [{ fr: 'Biologie', en: 'Biology' }, 13], [{ fr: 'Géographie', en: 'Geography' }, 16]],
      remark: { fr: 'De beaux progrès en mathématiques ce trimestre.', en: 'Real progress in mathematics this term.' }, teacher: 'M. Fon',
      inst: [187000, 140500, 140500], paidOn: { fr: 'Payée le 3 sept. par Orange Money', en: 'Paid on 3 Sept by Orange Money' },
      msgs: [
        { init: 'MF', from: 'M. Fon', role: { fr: 'professeur principal', en: 'form tutor' }, when: { fr: 'lundi', en: 'Monday' }, isNew: true, text: { fr: 'Le club de sciences reprend le mercredi 13 janvier à 15 h. Junior y est inscrit.', en: 'Science club starts again on Wednesday 13 January at 3 pm. Junior is signed up.' } },
        { init: 'S', from: 'Secrétariat', fromEn: 'School office', role: { fr: "L'Iroko", en: "L'Iroko" }, when: { fr: '20 déc.', en: '20 Dec' }, text: { fr: 'Rappel : la 2e tranche est à régler avant le 15 janvier, par Mobile Money ou à la caisse.', en: 'Reminder: instalment 2 is due by 15 January, by Mobile Money or at the school office.' } },
      ],
    },
  ];

  /* Secrétariat : jour (0 = dimanche) -> [ouverture, fermeture] en minutes */
  const OPEN = { 0: null, 1: [450, 990], 2: [450, 990], 3: [450, 990], 4: [450, 990], 5: [450, 990], 6: [480, 720] };
  const RENTREE = new Date(2027, 8, 6, 12);

  /* ---------- Compte à rebours de la rentrée ---------- */
  function renderCountdown() {
    const now = localNow();
    now.setHours(12, 0, 0, 0);
    const days = Math.round((RENTREE - now) / 86400000);
    $('#cdDays').textContent = days > 0 ? L(`J-${days}`, `${days} days`) : L("C'est la rentrée", 'Back to school');
    $('.cd-k').textContent = days > 0 ? L('Rentrée 2027-2028', 'Back to school in') : L('Rentrée 2027-2028', 'School year 2027-2028');
  }

  /* ---------- Cycles ---------- */
  let cyIdx = 0;
  function renderCycleTabs() {
    $('#cycleTabs').setAttribute('aria-label', L('Cycles', 'Programmes'));
    $('#cycleTabs').innerHTML = CYCLES.map((c, i) => `<button class="tab" type="button" role="tab" id="tab-${c.k}" aria-controls="cyclePanel" aria-selected="${i === cyIdx}" tabindex="${i === cyIdx ? 0 : -1}" data-cy="${i}">${ic(c.icon)}<span>${esc(T(c.name))}<small>${esc(T(c.age))}</small></span></button>`).join('');
  }
  function renderCycle(animate) {
    const c = CYCLES[cyIdx], p = $('#cyclePanel');
    p.setAttribute('aria-labelledby', 'tab-' + c.k);
    const cta = c.fee
      ? `<a class="btn btn-sun" href="#inscription" data-apply="${c.k}"><span>${L('Pré-inscrire mon enfant', 'Apply for my child')}</span>${ic('i-arrow')}</a><a class="btn btn-line" href="#frais" data-fee="${c.fee}">${L('Calculer les frais', 'Work out the fees')}</a>`
      : `<a class="btn btn-sun" href="#contact" data-demo="adultes">${ic('i-wa')}<span>${L('Demander les tarifs sur WhatsApp', 'Ask for prices on WhatsApp')}</span></a>`;
    p.innerHTML = `<img class="cy-img" src="img/${c.img}-800.webp" srcset="img/${c.img}-480.webp 480w, img/${c.img}-800.webp 800w" sizes="(min-width: 980px) 560px, 92vw" width="800" height="600" alt="" />
      <div class="cy-body">
        <h3 class="cy-title">${esc(T(c.name))}<span class="cy-age">${esc(T(c.age))}</span></h3>
        <p class="cy-lead">${esc(T(c.lead))}</p>
        <div class="cy-sys">${c.sys.map(s => `<div class="sys"><h4>${esc(T(s.h))}</h4><p>${esc(T(s.p))}</p><p class="exam">${ic(s.ei || 'i-cap')}<span>${esc(T(s.exam))}</span></p></div>`).join('')}</div>
        <ul class="cy-meta">${c.meta.map(m => `<li>${ic(m.i)}<span>${esc(L(m.fr, m.en))}</span></li>`).join('')}</ul>
        <div class="cy-cta">${cta}</div>
      </div>`;
    if (animate) replay(p, 'is-in');
  }
  function selectCycle(i, focus) {
    cyIdx = (i + CYCLES.length) % CYCLES.length;
    renderCycleTabs();
    renderCycle(true);
    if (focus) $(`#tab-${CYCLES[cyIdx].k}`).focus();
  }
  $('#cycleTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-cy]');
    if (b && +b.dataset.cy !== cyIdx) selectCycle(+b.dataset.cy, false);
  });
  $('#cycleTabs').addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (k) { e.preventDefault(); selectCycle(cyIdx + k, true); }
    if (e.key === 'Home') { e.preventDefault(); selectCycle(0, true); }
    if (e.key === 'End') { e.preventDefault(); selectCycle(CYCLES.length - 1, true); }
  });

  /* ---------- Calcul des frais ---------- */
  let kids = [{ lvl: 'prim', cantine: true, bus: false }];
  let plan = '3';
  function renderKids(newIdx) {
    $('#kids').innerHTML = kids.map((k, i) => {
      const lv = LEVELS[k.lvl];
      return `<div class="kid${i === newIdx ? ' is-new' : ''}" data-i="${i}">
        <div class="kid-head"><span class="kid-n">${L('Enfant', 'Child')} ${i + 1}</span>${kids.length > 1 ? `<button class="kid-del" type="button" data-del="${i}" aria-label="${esc(L(`Retirer l'enfant ${i + 1}`, `Remove child ${i + 1}`))}">${ic('i-trash')}<span>${L('Retirer', 'Remove')}</span></button>` : ''}</div>
        <label class="field kid-field"><span class="label">${L('Niveau', 'Level')}</span><select data-k="lvl">${Object.entries(LEVELS).map(([key, l]) => `<option value="${key}"${key === k.lvl ? ' selected' : ''}>${esc(T(l))}${colon()}${price(l.fee)}</option>`).join('')}</select><span class="kid-sub">${esc(T(lv.sub))}</span></label>
        <div class="kid-opts">
          <label class="opt"><input type="checkbox" data-k="cantine"${k.cantine ? ' checked' : ''} /><span>${ic('i-utensils')}<span>${L('Cantine', 'Canteen')}<small>${price(CANTINE)} ${L("l'année", 'a year')}</small></span></span></label>
          <label class="opt"><input type="checkbox" data-k="bus"${k.bus ? ' checked' : ''} /><span>${ic('i-bus')}<span>${L('Bus de ramassage', 'School bus')}<small>${price(BUS)} ${L("l'année", 'a year')}</small></span></span></label>
        </div>
      </div>`;
    }).join('');
    $('#addKid').disabled = kids.length >= MAX_KIDS;
  }
  function compute() {
    const fees = kids.map(k => LEVELS[k.lvl].fee).sort((a, b) => b - a);
    const scol = fees.reduce((s, f) => s + f, 0);
    /* −10 % sur la scolarité de chaque enfant à partir du deuxième (le plus cher paie plein tarif) */
    const sib = Math.round(fees.slice(1).reduce((s, f) => s + f * 0.1, 0));
    const once = plan === '1' ? Math.round((scol - sib) * 0.05) : 0;
    const nC = kids.filter(k => k.cantine).length, nB = kids.filter(k => k.bus).length;
    const cant = nC * CANTINE, bus = nB * BUS;
    const ins = $('#newPupils').checked ? kids.length * INSCR : 0;
    const base = scol - sib - once + cant + bus;
    return { scol, sib, once, cant, bus, nC, nB, ins, base, total: base + ins };
  }
  let lastTotal = null;
  function renderSummary() {
    const c = compute(), n = kids.length;
    const lines = [[L(`Scolarité (${n} enfant${n > 1 ? 's' : ''})`, `Tuition (${n} child${n > 1 ? 'ren' : ''})`), price(c.scol)]];
    if (c.sib) lines.push([L(`Réduction fratrie, −10${NBSP}% dès le 2e enfant`, 'Sibling discount, 10% off from the 2nd child'), '−' + price(c.sib), true]);
    if (c.once) lines.push([L(`Paiement en une fois, −5${NBSP}%`, 'Paid all at once, 5% off'), '−' + price(c.once), true]);
    if (c.cant) lines.push([L(`Cantine (${c.nC})`, `Canteen (${c.nC})`), price(c.cant)]);
    if (c.bus) lines.push([L(`Bus de ramassage (${c.nB})`, `School bus (${c.nB})`), price(c.bus)]);
    if (c.ins) lines.push([L("Frais d'inscription", 'Registration fee'), price(c.ins)]);
    $('#sumLines').innerHTML = lines.map(([k, v, off]) => `<div${off ? ' class="is-off"' : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const tot = $('#sumTotal');
    tot.textContent = price(c.total);
    if (lastTotal !== null && lastTotal !== c.total) replay(tot, 'bump');
    lastTotal = c.total;
    let rows;
    if (plan === '1') {
      rows = [[L("À l'inscription", 'On enrolment'), L('Toute l\'année en une fois', 'The whole year at once'), c.total]];
    } else {
      const r500 = v => Math.round(v / 500) * 500;
      const t2 = r500(c.base * 0.3), t3 = r500(c.base * 0.3), t1 = c.base - t2 - t3 + c.ins;
      rows = [
        [L("À l'inscription", 'On enrolment'), c.ins ? L("40 % et frais d'inscription", '40% plus registration') : '40 %', t1],
        [L('Avant le 15 janvier 2028', 'By 15 January 2028'), '30 %', t2],
        [L('Avant le 15 avril 2028', 'By 15 April 2028'), '30 %', t3],
      ];
    }
    $('#sumPlan').innerHTML = rows.map(([k, s, v]) => `<li><span>${esc(k)}<small>${esc(lang === 'en' ? s.replace(' %', '%') : s.replace(' %', NBSP + '%'))}</small></span><b>${esc(price(v))}</b></li>`).join('');
  }
  $('#kids').addEventListener('change', e => {
    const row = e.target.closest('[data-i]');
    if (!row) return;
    const i = +row.dataset.i, k = e.target.dataset.k;
    if (k === 'lvl') { kids[i].lvl = e.target.value; row.querySelector('.kid-sub').textContent = T(LEVELS[e.target.value].sub); }
    if (k === 'cantine' || k === 'bus') kids[i][k] = e.target.checked;
    renderSummary();
  });
  $('#kids').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (!del) return;
    kids.splice(+del.dataset.del, 1);
    renderKids();
    renderSummary();
    $('#addKid').focus();
  });
  $('#addKid').addEventListener('click', () => {
    if (kids.length >= MAX_KIDS) return;
    kids.push({ lvl: kids[kids.length - 1].lvl, cantine: false, bus: false });
    renderKids(kids.length - 1);
    renderSummary();
    const sel = $(`#kids [data-i="${kids.length - 1}"] select`);
    if (sel) sel.focus({ preventScroll: true });
  });
  $$('input[name="plan"]').forEach(r => r.addEventListener('change', () => { plan = r.value; renderSummary(); }));
  $('#newPupils').addEventListener('change', renderSummary);

  /* ---------- Pré-inscription ---------- */
  const form = $('#applyForm');
  let step = 1, lastApp = null;
  const sysVal = () => $('input[name="sys"]:checked').value;
  function fillClasses(prefCycle) {
    const sel = $('#cClass'), keep = sel.selectedIndex;
    sel.innerHTML = CLASSES[sysVal()].map(([g, list]) => `<optgroup label="${esc(T(GROUPS[g]))}">${list.map(c => `<option data-g="${g}">${esc(c)}</option>`).join('')}</optgroup>`).join('');
    if (prefCycle) {
      const first = sel.querySelector(`option[data-g="${prefCycle}"]`);
      if (first) first.selected = true;
    } else if (keep > 0 && keep < sel.options.length) sel.selectedIndex = keep;
  }
  $$('input[name="sys"]').forEach(r => r.addEventListener('change', () => {
    const g = $('#cClass').selectedOptions[0]?.dataset.g || 'prim';
    fillClasses(g);
  }));
  function stepsUI() {
    $$('#steps li').forEach((li, i) => {
      li.classList.toggle('is-on', i + 1 === step);
      li.classList.toggle('is-done', i + 1 < step);
      if (i + 1 === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  function showStep(n, focus = true) {
    step = n;
    $$('.step', form).forEach(s => { s.hidden = +s.dataset.step !== n; });
    stepsUI();
    const cur = $(`.step[data-step="${n}"]`, form);
    replay(cur, 'is-in');
    if (n === 3) buildRecap();
    if (focus) {
      const r = form.getBoundingClientRect();
      if (r.top < 70 || r.top > innerHeight * 0.6) scrollToEl(form);
      const f = $('input:not([type="radio"]):not([type="checkbox"]), select, button[type="submit"]', cur);
      if (f) f.focus({ preventScroll: true });
    }
  }
  function mark(input, ok) { input.closest('.field').classList.toggle('is-bad', !ok); return ok; }
  function birthOk(v) {
    if (!v) return false;
    const d = dateOf(v), now = localNow();
    const age = (now - d) / (365.25 * 86400000);
    return age >= 2 && age <= 25;
  }
  function validate(n) {
    let ok = true;
    if (n === 1) {
      ok = mark($('#cNom'), $('#cNom').value.trim().length >= 2) && ok;
      ok = mark($('#cPrenom'), $('#cPrenom').value.trim().length >= 2) && ok;
      ok = mark($('#cBirth'), birthOk($('#cBirth').value)) && ok;
    }
    if (n === 2) {
      ok = mark($('#pNom'), $('#pNom').value.trim().length >= 3) && ok;
      ok = mark($('#pPhone'), phoneOk($('#pPhone').value)) && ok;
    }
    if (!ok) {
      const bad = $(`.step[data-step="${n}"] .is-bad input`, form);
      if (bad) bad.focus();
    }
    return ok;
  }
  form.addEventListener('input', e => {
    const f = e.target.closest('.field.is-bad');
    if (!f) return;
    const t = e.target;
    const ok = t.id === 'pPhone' ? phoneOk(t.value) : t.id === 'cBirth' ? birthOk(t.value) : t.value.trim().length >= 2;
    if (ok) f.classList.remove('is-bad');
  });
  form.addEventListener('click', e => {
    if (e.target.closest('[data-next]') && validate(step)) showStep(step + 1);
    if (e.target.closest('[data-prev]')) showStep(step - 1);
  });
  function services() {
    const s = [];
    if ($('#pCantine').checked) s.push(L('Cantine', 'Canteen'));
    if ($('#pBus').checked) s.push(L('Bus de ramassage', 'School bus'));
    return s.length ? s.join(', ') : L('Aucun', 'None');
  }
  function buildRecap() {
    const link = $('#pLink').selectedOptions[0];
    const rows = [
      [L('Enfant', 'Child'), `${$('#cPrenom').value.trim()} ${$('#cNom').value.trim()}`],
      [L('Date de naissance', 'Date of birth'), $('#cBirth').value ? longDate(dateOf($('#cBirth').value)) : ''],
      [L('Sous-système', 'System'), sysVal() === 'fr' ? L('Francophone', 'French') : L('Anglophone', 'English')],
      [L('Classe demandée', 'Class applied for'), $('#cClass').value],
      [L('École actuelle', 'Current school'), $('#cSchool').value.trim() || L('Non précisée', 'Not given')],
      [L('Parent', 'Parent'), `${$('#pNom').value.trim()}, ${link.textContent.toLowerCase()}`],
      [L('Téléphone', 'Phone'), $('#pPhone').value.trim()],
      [L('Quartier', 'Neighbourhood'), $('#pArea').value.trim() || L('Non précisé', 'Not given')],
      [L('Services', 'Services'), services()],
    ];
    const dl = $('#recap');
    dl.textContent = '';
    rows.forEach(([k, v]) => {
      const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v;
      d.append(dt, dd); dl.append(d);
    });
  }
  function nextSaturday() {
    const d = localNow();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + 2);
    while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    return d;
  }
  function renderDone() {
    if (!lastApp) return;
    const a = lastApp;
    $('#doneTitle').textContent = L(`Dossier ${a.num} enregistré`, `Application ${a.num} received`);
    rich($('#doneText'), lang === 'en'
      ? ['Thank you, ', { b: a.parent }, '. The school office will call you on ', { b: a.phone }, ` within 48 hours to confirm ${a.child}'s entrance test, planned for `, { b: `${longDay(a.test)} at 9 am` }, '.']
      : ['Merci ', { b: a.parent }, '. Le secrétariat vous appelle sous 48 h au ', { b: a.phone }, ` pour confirmer le test d'entrée de ${a.child}, prévu le `, { b: `${longDay(a.test)} à 9 h` }, '.']);
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (step !== 3) return;
    lastApp = {
      num: `IRK-2027-${String(1000 + Math.floor(Math.random() * 9000))}`,
      parent: $('#pNom').value.trim(), phone: $('#pPhone').value.trim(), child: $('#cPrenom').value.trim(), test: nextSaturday(),
    };
    $$('.step', form).forEach(s => { s.hidden = true; });
    $('#steps').hidden = true;
    renderDone();
    const done = $('#applyDone');
    done.hidden = false;
    done.focus({ preventScroll: true });
    scrollToEl(form);
    toast(L('Démo : sur un vrai site, le dossier part au secrétariat.', 'Demo: on a real site, the application goes to the school office.'));
  });
  $('#applyAgain').addEventListener('click', () => {
    const sys = sysVal();
    form.reset();
    $$('.is-bad', form).forEach(f => f.classList.remove('is-bad'));
    $(`input[name="sys"][value="${sys}"]`).checked = true;
    fillClasses('prim');
    lastApp = null;
    $('#applyDone').hidden = true;
    $('#steps').hidden = false;
    showStep(1);
  });

  /* ---------- Galerie ---------- */
  function renderGallery() {
    $('#gallery').innerHTML = GALLERY.map((g, i) => {
      const wide = g.r[0] > g.r[1];
      return `<button type="button" data-g="${i}"${wide ? ' class="is-wide"' : ''} aria-label="${esc(L(g.fr, g.en))}"><img src="img/${g.img}-480.webp" srcset="img/${g.img}-480.webp 480w, img/${g.img}-1000.webp 1000w" sizes="${wide ? '(max-width: 640px) 100vw, 600px' : '(max-width: 640px) 50vw, 300px'}" width="${g.r[0] * 160}" height="${g.r[1] * 160}" alt="" loading="lazy" /><span class="cap" aria-hidden="true">${esc(L(g.fr, g.en))}</span></button>`;
    }).join('');
  }
  const lb = $('#lightbox');
  let lbIdx = 0;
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
  $('#lbPrev').addEventListener('click', () => showLb(lbIdx - 1));
  $('#lbNext').addEventListener('click', () => showLb(lbIdx + 1));
  $('#lbClose').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showLb(lbIdx + 1); if (e.key === 'ArrowLeft') showLb(lbIdx - 1); });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) showLb(lbIdx + (dx < 0 ? 1 : -1)); tx = null; });

  /* ---------- Espace parents (téléphone) ---------- */
  let phKid = 0, phTab = 'notes';
  const grade = v => (lang === 'en' ? String(v) : String(v).replace('.', ','));
  function renderPhone(animate) {
    const f = FAMILY[phKid];
    $('#phKids').innerHTML = FAMILY.map((k, i) => `<button class="ph-kid" type="button" role="tab" aria-selected="${i === phKid}" data-kid="${i}"><i aria-hidden="true">${k.init}</i><span><b>${esc(k.name)}</b><small>${esc(T(k.cls))}</small></span></button>`).join('');
    $$('#phTabs [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === phTab));
    let html = '';
    if (phTab === 'notes') {
      const avg = f.marks.reduce((s, m) => s + m[1], 0) / f.marks.length;
      html = `<div class="ph-card"><div class="avg"><div><small>${L('1er trimestre', 'Term 1')}</small><b>${L('Moyenne générale', 'Overall average')}</b></div><strong>${grade(avg.toFixed(1))}<small>/20</small></strong></div></div>
        <div class="ph-card"><ul class="marks">${f.marks.map(([s, v]) => `<li><span>${esc(T(s))}</span><span class="mark">${grade(v)}<small>/20</small></span></li>`).join('')}</ul>
        <p class="remark">${ic('i-pencil')}<span>${esc(T(f.remark))} <b>${esc(f.teacher)}</b></span></p></div>`;
    } else if (phTab === 'pay') {
      const total = f.inst.reduce((s, v) => s + v, 0), paid = f.inst[0];
      const st = [
        { chip: 'ok', label: L('Payée', 'Paid'), note: T(f.paidOn) },
        { chip: 'due', label: L('À payer', 'Due'), note: L('Avant le 15 janvier 2027', 'By 15 January 2027') },
        { chip: 'later', label: L('À venir', 'Later'), note: L('Avant le 15 avril 2027', 'By 15 April 2027') },
      ];
      html = `<div class="ph-card"><p class="paid">${L('Année 2026-2027', 'Year 2026-2027')}${colon()}<b>${price(paid)}</b> ${L('payés sur', 'paid of')} ${price(total)}</p><div class="bar"><i style="width:${Math.round(paid / total * 100)}%"></i></div></div>
        <div class="ph-card">${f.inst.map((v, i) => `<div class="inst"><b>${L(i === 0 ? '1re tranche' : `${i + 1}e tranche`, `Instalment ${i + 1}`)}</b><span class="amt">${price(v)}</span><small>${esc(st[i].note)}</small><span class="chip chip-${st[i].chip}">${st[i].label}</span></div>`).join('')}
        <button class="pay-btn" type="button" data-demo="momo">${L('Payer par Mobile Money', 'Pay by Mobile Money')}</button></div>`;
    } else {
      html = `<div class="ph-card">${f.msgs.map(m => `<div class="msg${m.isNew ? ' is-new' : ''}"><i aria-hidden="true">${m.init}</i><div><b>${esc(lang === 'en' && m.fromEn ? m.fromEn : m.from)}</b><small>${esc(T(m.role))}, ${esc(T(m.when))}</small><p>${esc(T(m.text))}</p></div></div>`).join('')}</div>`;
    }
    const body = $('#phBody');
    body.innerHTML = html;
    body.scrollTop = 0;
    if (animate) replay(body, 'is-in');
  }
  $('#phKids').addEventListener('click', e => {
    const b = e.target.closest('[data-kid]');
    if (b && +b.dataset.kid !== phKid) { phKid = +b.dataset.kid; renderPhone(true); }
  });
  $('#phTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-t]');
    if (b && b.dataset.t !== phTab) { phTab = b.dataset.t; renderPhone(true); }
  });

  /* ---------- Secrétariat : horaires et statut ---------- */
  function renderHours() {
    const today = localNow().getDay();
    const rows = [
      { days: [1, 2, 3, 4, 5], fr: 'Lundi au vendredi', en: 'Monday to Friday', h: OPEN[1] },
      { days: [6], fr: 'Samedi', en: 'Saturday', h: OPEN[6] },
      { days: [0], fr: 'Dimanche', en: 'Sunday', h: null },
    ];
    $('#hours').innerHTML = rows.map(r => {
      const isToday = r.days.includes(today);
      return `<tr${isToday ? ' class="is-today"' : ''}><th scope="row">${L(r.fr, r.en)}${isToday ? `<span class="today-tag">${L("Aujourd'hui", 'Today')}</span>` : ''}</th><td>${r.h ? `${hourLabel(r.h[0])} – ${hourLabel(r.h[1])}` : L('Fermé', 'Closed')}</td></tr>`;
    }).join('');
  }
  function renderStatus() {
    const now = localNow(), d = now.getDay(), min = now.getHours() * 60 + now.getMinutes();
    const el = $('#status');
    const h = OPEN[d];
    if (h && min >= h[0] && min < h[1]) {
      el.className = 'status is-open';
      el.textContent = L(`Ouvert jusqu'à ${hourLabel(h[1])}`, `Open until ${hourLabel(h[1])}`);
      return;
    }
    for (let i = 0; i < 8; i++) {
      const day = (d + i) % 7, oh = OPEN[day];
      if (!oh || (i === 0 && min >= oh[0])) continue;
      const when = i === 0 ? L("aujourd'hui", 'today') : i === 1 ? L('demain', 'tomorrow') : L(DAYS_FR[day], DAYS_EN[day]);
      el.className = 'status is-closed';
      el.textContent = L(`Fermé, ouvre ${when} à ${hourLabel(oh[0])}`, `Closed, opens ${when} at ${hourLabel(oh[0])}`);
      return;
    }
  }

  /* ---------- Navigation et boutons de démo ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  const DEMO = {
    devis: ['Démo : sur un vrai site, ce devis part sur WhatsApp, prêt à envoyer au secrétariat.', 'Demo: on a real site, this quote opens in WhatsApp, ready to send to the school office.'],
    wa: ['Démo : sur un vrai site, ce bouton ouvre WhatsApp avec le secrétariat.', 'Demo: on a real site, this button opens WhatsApp with the school office.'],
    call: ['Démo : sur un vrai site, ce bouton appelle le secrétariat.', 'Demo: on a real site, this button calls the school office.'],
    adultes: ['Démo : sur un vrai site, ce bouton ouvre WhatsApp avec le responsable des cours du soir.', 'Demo: on a real site, this button opens WhatsApp with the evening classes team.'],
    momo: ["Démo : sur un vrai site, le paiement MTN ou Orange Money s'ouvre ici, puis le reçu arrive dans l'espace parents.", 'Demo: on a real site, MTN or Orange Money payment opens here, then the receipt appears in the parents\' area.'],
  };
  document.addEventListener('click', e => {
    const demo = e.target.closest('[data-demo]');
    if (demo) {
      e.preventDefault();
      const m = DEMO[demo.dataset.demo] || DEMO.wa;
      toast(L(m[0].replace(' : ', NBSP + ': '), m[1]));
      return;
    }
    const ap = e.target.closest('[data-apply]');
    if (ap) {
      if (!$('#applyDone').hidden) $('#applyAgain').click();
      fillClasses(ap.dataset.apply);
    }
    const fee = e.target.closest('[data-fee]');
    if (fee && kids.length === 1 && kids[0].lvl !== fee.dataset.fee) {
      kids[0].lvl = fee.dataset.fee;
      renderKids();
      renderSummary();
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
    [['data-en-aria', 'aria-label'], ['data-en-placeholder', 'placeholder']].forEach(([src, attr]) => {
      $$(`[${src}]`).forEach(el => {
        if (!el.hasAttribute('data-fr-' + attr)) el.setAttribute('data-fr-' + attr, el.getAttribute(attr) || '');
        el.setAttribute(attr, lang === 'en' ? el.getAttribute(src) : el.getAttribute('data-fr-' + attr));
      });
    });
    const spans = $$('#langBtn span');
    spans[0].classList.toggle('lang-on', lang === 'fr');
    spans[1].classList.toggle('lang-on', lang === 'en');
    renderCountdown();
    renderCycleTabs();
    renderCycle(false);
    renderKids();
    renderSummary();
    fillClasses();
    if (step === 3) buildRecap();
    renderDone();
    renderGallery();
    renderPhone(false);
    renderHours();
    renderStatus();
  }
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'fr' : 'en';
    store.set('iroko-lang', lang);
    applyLang();
    toast(L('Le site est en français.', 'This site is now in English.'));
  });

  /* ---------- Bandeau démo ---------- */
  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* ---------- Démarrage ---------- */
  fillClasses('prim');
  applyLang();
  setInterval(() => { renderStatus(); renderCountdown(); }, 60000);
})();
