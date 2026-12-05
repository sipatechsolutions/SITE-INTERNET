/* APEX Coaching, démo (SIPA Tech Solutions). Données fictives. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/[   ]/g, ' ');
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };
  const DAY_MS = 864e5;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const dLong = d => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const hm = t => { const [h, m] = t.split(':'); return `${+h} h${m === '00' ? '' : ' ' + m}`; };
  const hShort = t => { const [h, m] = t.split(':'); return `${+h}h${m === '00' ? '' : m}`; };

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
    toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }
  function clearErr(el) {
    if (!el) return;
    el.classList.remove('has-err');
    const inside = el.querySelector(':scope > .err');
    if (inside) inside.remove();
  }
  function fieldErr(input, msg) {
    const f = input.closest('.f');
    f.classList.add('has-err');
    if (!f.querySelector(':scope > .err')) f.insertAdjacentHTML('beforeend', `<p class="err">${msg}</p>`);
  }
  function checkPerson(nameEl, telEl) {
    let ok = true;
    if (nameEl.value.trim().length < 2) { fieldErr(nameEl, 'Indiquez votre nom.'); ok = false; }
    if (telEl.value.replace(/\D/g, '').length < 8) { fieldErr(telEl, 'Indiquez un numéro valide (8 chiffres au moins).'); ok = false; }
    if (ok) store.set('apex-me', { name: nameEl.value.trim(), tel: telEl.value.trim() });
    return ok;
  }
  function prefill(nameEl, telEl) {
    const me = store.get('apex-me', null);
    if (me) { nameEl.value = me.name; telEl.value = me.tel; }
  }

  /* Fichier agenda (.ics) */
  function ics(title, start, minutes) {
    const p = n => String(n).padStart(2, '0');
    const f = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
    const end = new Date(start.getTime() + minutes * 6e4);
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//APEX Coaching//Demo SIPA Tech//FR', 'BEGIN:VEVENT',
      `UID:${Date.now()}@apex-demo`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
      `SUMMARY:${title}`, 'LOCATION:APEX Coaching\\, Bonamoussadi\\, Douala', 'DESCRIPTION:Démo réalisée par SIPA Tech Solutions', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'seance-apex.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Fichier agenda téléchargé : ouvrez-le pour ajouter la séance.');
  }

  /* ---------- Données ---------- */
  const DISC = {
    boxe: { name: 'Boxe fitness', c: 'var(--boxe)' },
    cardio: { name: 'Cardio HIIT', c: 'var(--cardio)' },
    force: { name: 'Force', c: 'var(--force)' },
    mobi: { name: 'Mobilité', c: 'var(--mobi)' },
  };
  const COACH = { d: 'Didier', a: 'Arnaud' };
  const WEEK = [
    [1, '06:30', 'cardio', 'd'], [1, '12:15', 'mobi', 'a'], [1, '18:00', 'boxe', 'd'], [1, '19:30', 'force', 'a'],
    [2, '06:30', 'force', 'a'], [2, '12:15', 'cardio', 'd'], [2, '18:00', 'mobi', 'a'], [2, '19:30', 'boxe', 'd'],
    [3, '06:30', 'boxe', 'd'], [3, '12:15', 'force', 'a'], [3, '18:00', 'cardio', 'd'], [3, '19:30', 'mobi', 'a'],
    [4, '06:30', 'cardio', 'd'], [4, '12:15', 'mobi', 'a'], [4, '18:00', 'force', 'a'], [4, '19:30', 'boxe', 'd'],
    [5, '06:30', 'force', 'a'], [5, '12:15', 'boxe', 'd'], [5, '18:00', 'cardio', 'd'], [5, '19:30', 'mobi', 'a'],
    [6, '08:00', 'cardio', 'd'], [6, '10:00', 'boxe', 'a'],
  ].map(([wd, t, k, c], i) => ({ id: i, wd, t, k, c, left: [5, 8, 2, 0, 7, 4, 9, 1, 6, 3, 0, 8, 5, 2, 7, 9, 4, 6, 1, 8, 3, 10][i] }));
  const PLANS = {
    groupe: {
      name: 'Cours collectifs', desc: 'Tous les cours du planning, en groupes de 12 au maximum.',
      seance: [5000, 'le cours'], mois: [35000, 'par mois'], save: { seance: '', mois: 'Cours illimités : rentable dès 7 cours par mois' },
      ticks: ['Accès à tous les cours collectifs', 'Réservation en ligne', 'Bilan de départ offert'],
    },
    perso: {
      name: 'Coaching personnalisé', desc: 'Un coach rien que pour vous, à la salle ou à domicile.',
      seance: [15000, 'la séance'], mois: [100000, 'par mois'], save: { seance: '', mois: '8 séances : soit 12 500 FCFA la séance' },
      ticks: ['Bilan complet et mesures', 'Programme ajusté toutes les 2 semaines', 'Conseils nutrition', 'Suivi WhatsApp entre les séances'],
    },
    ligne: {
      name: 'Programme à distance', desc: 'Des séances vidéo, et un point chaque semaine avec votre coach.',
      seance: [4000, 'la séance guidée'], mois: [25000, 'par mois'], save: { seance: '', mois: '12 séances guidées : soit 2 085 FCFA la séance' },
      ticks: ['Séances vidéo sans matériel', 'Point hebdomadaire avec un coach', 'Sur téléphone, où que vous soyez'],
    },
  };
  const PROG_OF = { groupe: 'Cours collectifs', perso: 'Coaching personnalisé', ligne: 'Programme à distance' };

  /* ---------- Planning ---------- */
  const mine = store.get('apex-bookings', {});
  let filter = '';
  function classDate(c, days) { return days.find(d => d.getDay() === c.wd); }
  function startOf(d, t) { const [h, m] = t.split(':').map(Number); const x = new Date(d); x.setHours(h, m, 0, 0); return x; }
  function windowDays() {
    const now = new Date();
    const out = [];
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    const todayLeft = WEEK.some(c => c.wd === now.getDay() && startOf(now, c.t) > now);
    if (!todayLeft || now.getDay() === 0) d.setDate(d.getDate() + 1);
    while (out.length < 6) { if (d.getDay() !== 0) out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  function leftOf(c) { return Math.max(0, c.left - (mine[c.id] === 'mine' ? 1 : 0)); }
  function renderFilters() {
    $('#filters').innerHTML = `<button class="flt" type="button" data-flt="" aria-pressed="${!filter}">Tous les cours</button>`
      + Object.entries(DISC).map(([k, d]) => `<button class="flt" type="button" data-flt="${k}" aria-pressed="${filter === k}"><i style="background:${d.c}"></i>${d.name}</button>`).join('');
  }
  function renderWeek() {
    const days = windowDays();
    const now = new Date();
    const tomorrow = new Date(now.getTime() + DAY_MS);
    $('#week').innerHTML = days.map(d => {
      const label = sameDay(d, now) ? 'Aujourd’hui' : sameDay(d, tomorrow) ? 'Demain' : cap(d.toLocaleDateString('fr-FR', { weekday: 'long' }));
      const items = WEEK.filter(c => c.wd === d.getDay()).map(c => {
        const disc = DISC[c.k];
        const past = startOf(d, c.t) < now;
        const left = leftOf(c);
        const state = mine[c.id] === 'mine' ? 'mine' : mine[c.id] === 'wait' ? 'wait' : left === 0 ? 'full' : left < 3 ? 'few' : '';
        const txt = past ? 'Terminé' : state === 'mine' ? 'Vous êtes inscrit' : state === 'wait' ? 'Liste d’attente' : left === 0 ? 'Complet' : `${left} place${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}`;
        const dim = filter && filter !== c.k ? ' dim' : '';
        return `<button class="cls ${state}${dim}" type="button" data-cls="${c.id}" style="--c:${disc.c}"${past ? ' disabled' : ''} aria-label="${disc.name}, ${dLong(d)} à ${hm(c.t)} avec ${COACH[c.c]} : ${txt}">
          <span class="cls-t">${hShort(c.t)}</span><span class="cls-n">${disc.name}</span><span class="cls-c">avec ${COACH[c.c]}</span><span class="cls-p">${txt}</span></button>`;
      }).join('');
      return `<div class="day${sameDay(d, now) ? ' is-today' : ''}"><div class="day-h"><b>${label}</b><span>${d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span></div>${items}</div>`;
    }).join('');
    $$('.cls:disabled').forEach(b => { b.style.opacity = .45; b.style.cursor = 'not-allowed'; });
  }

  /* ---------- Fenêtre rapide (cours, défi) ---------- */
  const quick = $('#quick');
  let qctx = null;
  function openQuick(ctx) {
    qctx = ctx;
    const form = $('#quickForm');
    form.hidden = false;
    $('#quickDone').hidden = true;
    $$('.f', form).forEach(clearErr);
    $('#quickKicker').textContent = ctx.kicker;
    $('#quickTitle').textContent = ctx.title;
    $('#quickFacts').innerHTML = ctx.facts.map(([ic, t]) => `<li><svg class="ic"><use href="#${ic}"/></svg>${t}</li>`).join('');
    $('#quickFirst').closest('.check').hidden = !ctx.first;
    $('#quickFirst').checked = false;
    $('#quickSubmit').textContent = ctx.cta;
    prefill($('#quickName'), $('#quickTel'));
    if (!quick.open) quick.showModal();
    $('.m-close', quick).focus({ preventScroll: true });
  }
  function quickDone(html) {
    $('#quickForm').hidden = true;
    const done = $('#quickDone');
    done.innerHTML = html;
    done.hidden = false;
    $('.m-close', quick).focus({ preventScroll: true });
  }
  function classCtx(c) {
    const days = windowDays();
    const d = classDate(c, days);
    const left = leftOf(c);
    const disc = DISC[c.k];
    return {
      type: 'cls', c, d,
      kicker: left === 0 ? 'Cours complet : liste d’attente' : 'Réserver un cours',
      title: disc.name,
      facts: [['i-cal', `${cap(dLong(d))} à ${hm(c.t)}`], ['i-user', `Avec ${COACH[c.c]}, 1 heure`], ['i-users', left === 0 ? 'Complet : vous serez prévenu si une place se libère' : `${left} place${left > 1 ? 's' : ''} sur 12`]],
      first: true,
      cta: left === 0 ? 'Rejoindre la liste d’attente' : 'Réserver ma place',
    };
  }
  function manageClass(c) {
    const ctx = classCtx(c);
    qctx = ctx;
    const isWait = mine[c.id] === 'wait';
    if (!quick.open) quick.showModal();
    quickDone(`<div class="done-ic"><svg class="ic"><use href="#i-check"/></svg></div><h2>${isWait ? 'Vous êtes sur liste d’attente' : 'Votre place est réservée'}</h2>
      <ul class="recap"><li><span>Cours</span><b>${DISC[c.k].name}</b></li><li><span>Quand</span><b>${cap(dLong(ctx.d))}, ${hm(c.t)}</b></li><li><span>Coach</span><b>${COACH[c.c]}</b></li></ul>
      <div class="done-actions"><button class="btn btn-ghost" type="button" data-cancel="${c.id}">${isWait ? 'Quitter la liste d’attente' : 'Annuler ma réservation'}</button><button class="btn btn-ink" type="button" data-close>Garder ma place</button></div>`);
  }
  $('#quickForm').addEventListener('input', e => clearErr(e.target.closest('.f')));
  $('#quickForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!checkPerson($('#quickName'), $('#quickTel'))) return;
    if (qctx.type === 'cls') {
      const c = qctx.c;
      const full = leftOf(c) === 0;
      mine[c.id] = full ? 'wait' : 'mine';
      store.set('apex-bookings', mine);
      renderWeek();
      const first = $('#quickFirst').checked;
      quickDone(`<div class="done-ic"><svg class="ic"><use href="#i-check"/></svg></div><h2>${full ? 'Vous êtes sur liste d’attente' : 'Place réservée'}</h2>
        <p>${full ? 'Si une place se libère, vous recevez un message WhatsApp et votre réservation est confirmée automatiquement.' : `Rendez-vous ${dLong(qctx.d)} à ${hm(c.t)}. Annulation possible jusqu'à 2 heures avant, depuis le planning.`}${first ? ' Cette première séance vous est offerte.' : ''}</p>
        <ul class="recap"><li><span>Cours</span><b>${DISC[c.k].name}</b></li><li><span>Coach</span><b>${COACH[c.c]}</b></li><li><span>Tarif</span><b>${first ? 'Offert' : '5 000 FCFA ou abonnement'}</b></li></ul>
        <div class="done-actions">${full ? '' : `<button class="btn btn-ghost" type="button" data-ics="cls">Ajouter à mon agenda</button>`}<button class="btn btn-ink" type="button" data-close>Fermer</button></div>`);
      toast(full ? 'Ajouté à la liste d’attente.' : 'Place réservée. À bientôt !');
    } else if (qctx.type === 'defi') {
      store.set('apex-defi', true);
      renderSeats();
      quickDone(`<div class="done-ic"><svg class="ic"><use href="#i-trophy"/></svg></div><h2>Bienvenue dans le défi&nbsp;!</h2>
        <p>Votre coach vous appelle cette semaine pour fixer votre pesée de départ. Le programme et le groupe WhatsApp vous sont envoyés le 4 janvier.</p>
        <div class="done-actions"><button class="btn btn-ink" type="button" data-close>Fermer</button></div>`);
      toast('Inscription au défi enregistrée.');
    }
  });

  /* ---------- Séance d'essai : calendrier ---------- */
  const trial = $('#trial');
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const tr = { month: null, day: null, slot: null };
  const SLOTS_WEEK = ['07:00', '09:00', '12:00', '16:00', '17:30', '19:00'];
  const SLOTS_SAT = ['08:00', '09:30', '11:00'];
  const slotsFor = d => (d.getDay() === 6 ? SLOTS_SAT : SLOTS_WEEK);
  const slotTaken = (d, i) => ((d.getDate() * 5 + i * 3 + d.getMonth()) % 7) < 2;
  function renderCal() {
    const m = tr.month;
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const t0 = today0();
    const max = new Date(t0.getTime() + 60 * DAY_MS);
    $('#calTitle').textContent = cap(m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
    let html = '<span></span>'.repeat(lead);
    for (let i = 1; i <= n; i++) {
      const d = new Date(m.getFullYear(), m.getMonth(), i);
      const off = d < t0 || d > max || d.getDay() === 0;
      const sel = tr.day && sameDay(d, tr.day);
      html += `<button class="cal-d${sameDay(d, t0) ? ' today' : ''}" type="button" data-cal="${i}" aria-pressed="${!!sel}" aria-label="${dLong(d)}${off ? ', indisponible' : ''}"${off ? ' disabled' : ''}>${i}</button>`;
    }
    $('#calDays').innerHTML = html;
    const cur = new Date(t0.getFullYear(), t0.getMonth(), 1);
    $('[data-month="-1"]').disabled = m <= cur;
    $('[data-month="1"]').disabled = new Date(m.getFullYear(), m.getMonth() + 1, 1) > max;
  }
  function renderSlots() {
    const box = $('#slots');
    if (!tr.day) { $('#slotLabel').textContent = 'Choisissez d’abord un jour'; box.innerHTML = ''; return; }
    $('#slotLabel').textContent = `Créneaux du ${dLong(tr.day)}`;
    const now = new Date();
    box.innerHTML = slotsFor(tr.day).map((s, i) => {
      const tooSoon = startOf(tr.day, s) < new Date(now.getTime() + 2 * 36e5);
      const off = tooSoon || slotTaken(tr.day, i);
      return `<button class="slot" type="button" data-slot="${i}" aria-pressed="${tr.slot === i}"${off ? ' disabled' : ''}>${hm(s)}</button>`;
    }).join('');
  }
  function openTrial(prog) {
    tr.month = new Date(today0().getFullYear(), today0().getMonth(), 1);
    tr.day = null;
    tr.slot = null;
    $('#trialForm').hidden = false;
    $('#trialDone').hidden = true;
    $$('#trialForm .f').forEach(clearErr);
    $$('#trialForm > .err, .trial-side > .err').forEach(x => x.remove());
    if (prog) $('#trialProg').value = prog;
    prefill($('#trialName'), $('#trialTel'));
    renderCal();
    renderSlots();
    if (!trial.open) trial.showModal();
    $('.m-close', trial).focus({ preventScroll: true });
  }
  $('#trialForm').addEventListener('input', e => clearErr(e.target.closest('.f')));
  $('#trialForm').addEventListener('submit', e => {
    e.preventDefault();
    const side = $('.trial-side');
    $$(':scope > .err', side).forEach(x => x.remove());
    let ok = true;
    if (!tr.day || tr.slot === null) {
      ok = false;
      $('#slotLabel').insertAdjacentHTML('afterend', `<p class="err">${tr.day ? 'Choisissez un créneau horaire.' : 'Choisissez un jour dans le calendrier.'}</p>`);
    }
    if (!checkPerson($('#trialName'), $('#trialTel'))) ok = false;
    if (!ok) return;
    const s = slotsFor(tr.day)[tr.slot];
    $('#trialForm').hidden = true;
    const done = $('#trialDone');
    done.innerHTML = `<div class="done-ic"><svg class="ic"><use href="#i-check"/></svg></div><h2>Séance d'essai réservée</h2>
      <p>Un coach vous envoie un message WhatsApp pour confirmer. Pensez à une tenue de sport, une serviette et de l'eau.</p>
      <ul class="recap"><li><span>Date</span><b>${cap(dLong(tr.day))}</b></li><li><span>Heure</span><b>${hm(s)}, 1 h 15</b></li><li><span>Programme</span><b>${$('#trialProg').value}</b></li><li><span>Lieu</span><b>APEX, Bonamoussadi</b></li></ul>
      <div class="done-actions"><button class="btn btn-ghost" type="button" data-ics="trial">Ajouter à mon agenda</button><button class="btn btn-ink" type="button" data-close>Fermer</button></div>`;
    done.hidden = false;
    $('.m-close', trial).focus({ preventScroll: true });
    toast('Séance d’essai réservée.');
  });

  /* ---------- Quiz ---------- */
  const QUIZ = [
    { q: 'Quel est votre objectif principal ?', k: 'goal', o: [
      ['perte', 'Perdre du poids', 'Affiner la silhouette, durablement'], ['muscle', 'Prendre du muscle', 'Gagner en force et en volume'],
      ['forme', 'Retrouver la forme', 'Plus d’énergie, moins de douleurs'], ['perf', 'Préparer un objectif', 'Concours, course, compétition']] },
    { q: 'Votre niveau aujourd’hui ?', k: 'level', o: [
      ['debut', 'Je débute ou je reprends', 'Peu ou pas de sport depuis un an'], ['inter', 'Je bouge un peu', '1 à 2 séances par semaine'],
      ['conf', 'Je m’entraîne déjà', '3 séances ou plus par semaine']] },
    { q: 'Combien de séances par semaine ?', k: 'freq', o: [
      ['1', 'Une', 'Pour commencer en douceur'], ['2', 'Deux ou trois', 'Le bon rythme pour progresser'], ['4', 'Quatre ou plus', 'Pour des résultats rapides']] },
    { q: 'Vous préférez vous entraîner…', k: 'style', o: [
      ['perso', 'Avec un coach pour moi', 'Attention et corrections en continu'], ['groupe', 'En groupe', 'L’énergie du collectif'],
      ['ligne', 'Chez moi, à mon rythme', 'Avec un suivi à distance']] },
  ];
  const WHY = {
    goal: { perte: 'Les cours Cardio HIIT et Boxe fitness sont ceux qui brûlent le plus de calories.', muscle: 'Les séances Force suivent une progression de charge, semaine après semaine.', forme: 'Mobilité et cardio progressif pour retrouver de l’énergie sans douleur.', perf: 'Un plan par cycles, calé sur la date de votre objectif.' },
    level: { debut: 'Un bilan complet à la première séance pour partir sur de bonnes bases.', inter: 'Un programme qui vous fait passer un cap, sans risque de blessure.', conf: 'Des séances plus intenses et des objectifs chiffrés à chaque cycle.' },
    freq: { 1: 'À une séance par semaine, payer à la séance vous revient moins cher.', 2: 'À deux ou trois séances par semaine, l’abonnement mensuel est plus avantageux.', 4: 'À quatre séances et plus, l’abonnement mensuel est nettement plus avantageux.' },
  };
  const CLASSES_FOR = { perte: ['cardio', 'boxe'], muscle: ['force'], forme: ['mobi', 'cardio'], perf: ['force', 'boxe'] };
  const ans = {};
  let qi = 0;
  let reco = null;
  function renderQuiz() {
    const body = $('#qBody');
    $('#qBack').hidden = qi === 0 || qi >= QUIZ.length;
    if (qi < QUIZ.length) {
      const Q = QUIZ[qi];
      $('#qBar').style.width = `${(qi + 1) * 25}%`;
      $('#qStep').textContent = `Question ${qi + 1} sur ${QUIZ.length}`;
      body.innerHTML = `<div class="q-anim"><h3 class="q-title">${Q.q}</h3><div class="q-opts">${Q.o.map(([v, l, s]) => `<button class="q-opt" type="button" data-ans="${v}" aria-pressed="${ans[Q.k] === v}"><b>${l}</b><span>${s}</span></button>`).join('')}</div></div>`;
      return;
    }
    $('#qBar').style.width = '100%';
    $('#qStep').textContent = 'Notre recommandation pour vous';
    const plan = ans.style;
    const bill = ans.freq === '1' ? 'seance' : 'mois';
    reco = { plan, bill };
    const P = PLANS[plan];
    const [amount, unit] = P[bill];
    body.innerHTML = `<div class="q-anim">
      <h3 class="res-title">${P.name}, ${bill === 'mois' ? 'au mois' : 'à la séance'}</h3>
      <p class="res-price"><b>${fmt(amount)} FCFA</b> ${unit}</p>
      <ul class="res-why"><li>${WHY.goal[ans.goal]}</li><li>${WHY.level[ans.level]}</li><li>${WHY.freq[ans.freq]}</li></ul>
      <div class="res-classes">${CLASSES_FOR[ans.goal].map(k => `<span class="tag-c" style="--c:${DISC[k].c}"><i></i>${DISC[k].name}</span>`).join('')}</div>
      <div class="res-actions"><button class="btn btn-orange" type="button" data-trial="${PROG_OF[plan]}">Réserver ma séance d'essai</button><button class="btn btn-ghost" type="button" data-see-plan>Voir le détail du tarif</button><button class="btn btn-ghost" type="button" data-quiz-restart><svg class="ic"><use href="#i-refresh"/></svg> Recommencer</button></div></div>`;
    renderPlans();
  }

  /* ---------- Tarifs ---------- */
  let bill = 'seance';
  function renderPlans(anim) {
    $('#plans').innerHTML = Object.entries(PLANS).map(([k, P]) => {
      const [amount, unit] = P[bill];
      const isReco = reco && reco.plan === k;
      const badge = isReco ? '<span class="plan-badge reco">Recommandé pour vous</span>' : k === 'perso' ? '<span class="plan-badge">Le plus choisi</span>' : '';
      return `<article class="plan${k === 'perso' ? ' hl' : ''}" data-plan="${k}">${badge}
        <h3>${P.name}</h3><p class="p-desc">${P.desc}</p>
        <p class="p-amount${anim ? ' price-anim' : ''}">${fmt(amount)}<small> FCFA ${unit}</small></p>
        <p class="p-save">${P.save[bill]}</p>
        <ul class="ticks">${P.ticks.map(t => `<li>${t}</li>`).join('')}</ul>
        <button class="btn ${k === 'perso' ? 'btn-ghost' : 'btn-ink'} btn-block" type="button" data-trial="${PROG_OF[k]}">Commencer par une séance offerte</button></article>`;
    }).join('');
  }
  function setBill(b, anim) {
    bill = b;
    $$('.tg').forEach(t => { const on = t.dataset.bill === b; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on); });
    renderPlans(anim);
  }

  /* ---------- Calculateurs ---------- */
  const num = id => parseFloat(String($(id).value).replace(',', '.'));
  function imc() {
    const w = num('#imcW');
    const h = num('#imcH') / 100;
    const ok = w >= 30 && w <= 250 && h >= 1.2 && h <= 2.2;
    if (!ok) { $('#imcVal').textContent = '—'; $('#imcCat').textContent = 'Vérifiez le poids et la taille'; $('#imcNote').textContent = ''; return; }
    const v = w / (h * h);
    const cats = [[18.5, 'Insuffisance pondérale', 'Un programme de renforcement et des conseils nutrition aident à prendre du poids sainement.'],
      [25, 'Corpulence normale', 'Vous êtes dans la zone de référence. Pour progresser, visez la régularité : 2 à 3 séances par semaine.'],
      [30, 'Surpoids', 'Cardio et renforcement, avec quelques ajustements alimentaires simples : la combinaison qui donne les meilleurs résultats.'],
      [99, 'Obésité', 'Un avis médical avant de reprendre est recommandé, puis un coaching individuel pour démarrer en sécurité.']];
    const [, cat, note] = cats.find(c => v < c[0]);
    $('#imcVal').textContent = v.toFixed(1).replace('.', ',');
    $('#imcCat').textContent = cat;
    $('#imcNote').textContent = `${note} L’IMC ne distingue pas muscle et graisse : c’est un repère, pas un diagnostic.`;
    $('#imcMark').style.left = `${Math.min(100, Math.max(0, (v - 12) / 28 * 100))}%`;
  }
  function kcal() {
    const w = num('#kW'), h = num('#kH'), a = num('#kAge');
    const ok = w >= 30 && w <= 250 && h >= 120 && h <= 220 && a >= 15 && a <= 90;
    const out = ['#kMain', '#kLose', '#kGain'];
    if (!ok) { out.forEach(id => { $(id).textContent = '—'; }); return; }
    const bmr = 10 * w + 6.25 * h - 5 * a + ($('#kSex').value === 'h' ? 5 : -161);
    const tdee = bmr * parseFloat($('#kAct').value);
    const r50 = n => Math.round(n / 50) * 50;
    $('#kMain').textContent = fmt(r50(tdee));
    $('#kLose').textContent = fmt(r50(Math.max(bmr, tdee - 450)));
    $('#kGain').textContent = fmt(r50(tdee + 300));
  }
  ['#p-imc', '#p-kcal'].forEach(id => {
    $(id).addEventListener('input', id === '#p-imc' ? imc : kcal);
    $(id).addEventListener('change', id === '#p-imc' ? imc : kcal);
    $(id).addEventListener('submit', e => e.preventDefault());
  });
  function setTab(btn, focus) {
    $$('.ct').forEach(t => {
      const on = t === btn;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) btn.focus();
  }
  $('.calc-tabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const tabs = $$('.ct');
    const i = tabs.indexOf(document.activeElement);
    setTab(tabs[(i + 1) % tabs.length], true);
  });

  /* ---------- Défi : places et compte à rebours ---------- */
  function renderSeats() {
    const left = 13 - (store.get('apex-defi', false) ? 1 : 0);
    $('#seatsLeft').textContent = left;
    $('#seatsBar').style.width = `${(60 - left) / 60 * 100}%`;
    $('#defiBtn').textContent = store.get('apex-defi', false) ? 'Vous êtes inscrit au défi' : 'Je m’inscris au défi';
  }
  const TARGET = new Date(2027, 0, 11, 6, 30);
  function tick() {
    let s = Math.max(0, Math.floor((TARGET - new Date()) / 1000));
    const parts = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    $$('#count b').forEach(b => { b.textContent = String(parts[b.dataset.u]).padStart(2, '0'); });
  }

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const ans1 = t.closest('[data-ans]');
    if (ans1) {
      ans[QUIZ[qi].k] = ans1.dataset.ans;
      $$('.q-opt').forEach(b => b.setAttribute('aria-pressed', b === ans1));
      setTimeout(() => { qi++; renderQuiz(); }, reduce ? 0 : 180);
      return;
    }
    if (t.closest('#qBack')) { qi = Math.max(0, qi - 1); renderQuiz(); return; }
    if (t.closest('[data-quiz-restart]')) { qi = 0; Object.keys(ans).forEach(k => delete ans[k]); reco = null; renderQuiz(); renderPlans(); return; }
    if (t.closest('[data-see-plan]')) {
      setBill(reco.bill, true);
      scrollToEl($('#tarifs'));
      return;
    }
    const trialBtn = t.closest('[data-trial]');
    if (trialBtn) { closeMenu(); openTrial(trialBtn.dataset.trial); return; }
    const flt = t.closest('[data-flt]');
    if (flt) { filter = flt.dataset.flt; renderFilters(); renderWeek(); return; }
    const cls = t.closest('[data-cls]');
    if (cls) {
      const c = WEEK[+cls.dataset.cls];
      if (mine[c.id]) manageClass(c); else openQuick(classCtx(c));
      return;
    }
    const cancel = t.closest('[data-cancel]');
    if (cancel) {
      delete mine[+cancel.dataset.cancel];
      store.set('apex-bookings', mine);
      renderWeek();
      quick.close();
      toast('Réservation annulée. Votre place est proposée à la liste d’attente.');
      return;
    }
    const tg = t.closest('.tg');
    if (tg) { setBill(tg.dataset.bill, true); return; }
    const ct = t.closest('.ct');
    if (ct) { setTab(ct); return; }
    if (t.closest('#defiBtn')) {
      if (store.get('apex-defi', false)) { toast('Vous êtes déjà inscrit : rendez-vous le 11 janvier.'); return; }
      openQuick({ type: 'defi', kicker: 'Défi APEX 30 jours', title: 'Inscription au défi', first: false, cta: 'Je m’inscris',
        facts: [['i-cal', 'Départ le lundi 11 janvier 2027'], ['i-clock', '3 séances par semaine pendant 4 semaines'], ['i-trophy', 'Participation : 30 000 FCFA, Mobile Money ou espèces']] });
      return;
    }
    const icsBtn = t.closest('[data-ics]');
    if (icsBtn) {
      if (icsBtn.dataset.ics === 'trial') ics('Séance d’essai APEX Coaching', startOf(tr.day, slotsFor(tr.day)[tr.slot]), 75);
      else ics(`${DISC[qctx.c.k].name} avec ${COACH[qctx.c.c]} (APEX)`, startOf(qctx.d, qctx.c.t), 60);
      return;
    }
    const calD = t.closest('[data-cal]');
    if (calD) {
      tr.day = new Date(tr.month.getFullYear(), tr.month.getMonth(), +calD.dataset.cal);
      tr.slot = null;
      $$('.trial-side > .err').forEach(x => x.remove());
      renderCal();
      renderSlots();
      return;
    }
    const mon = t.closest('[data-month]');
    if (mon) { tr.month = new Date(tr.month.getFullYear(), tr.month.getMonth() + +mon.dataset.month, 1); renderCal(); return; }
    const slot = t.closest('[data-slot]');
    if (slot) { tr.slot = +slot.dataset.slot; $$('.trial-side > .err').forEach(x => x.remove()); renderSlots(); return; }
    if (t.closest('[data-close]')) { t.closest('dialog').close(); return; }
    const demo = t.closest('[data-demo]');
    if (demo) { toast('Démo : sur un vrai site, ce bouton ouvre WhatsApp avec la salle.'); return; }
    const a = t.closest('a[href^="#"]');
    if (a) {
      e.preventDefault();
      closeMenu();
      const id = a.getAttribute('href').slice(1);
      scrollToEl(id ? document.getElementById(id) : document.body);
    }
  });
  $$('dialog').forEach(d => {
    let downOnBackdrop = false;
    d.addEventListener('pointerdown', e => { downOnBackdrop = e.target === d; });
    d.addEventListener('click', e => { if (e.target === d && downOnBackdrop) d.close(); });
  });

  /* ---------- Menu mobile ---------- */
  const menuBtn = $('#menuBtn');
  function closeMenu() { $('#nav').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => { const open = $('#nav').classList.toggle('open'); menuBtn.setAttribute('aria-expanded', open); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* ---------- Démarrage ---------- */
  renderFilters();
  renderWeek();
  renderQuiz();
  setBill('seance');
  imc();
  kcal();
  renderSeats();
  tick();
  setInterval(tick, 1000);
  setInterval(renderWeek, 60000);
})();
