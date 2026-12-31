/* Démos entreprise SIPA Tech : la feuille de demande (rendez-vous, devis, visite, contact par service, candidature,
   revendeur) envoyée sur WhatsApp ou par e-mail (simulée : rien n'est envoyé), les outils de chaque entreprise
   (honoraires du cabinet, estimation et chantier du BTP, activités, fiche revendeur et offres d'emploi du groupe),
   la scène « trois gestes » et les entrées des héros (lancées par demos-commun/anim.js).
   Dépend de demos-commun/base.js (window.Demo). Les calculs sont les mêmes que dans entreprise.py. */
(function () {
  'use strict';
  var D = window.Demo;
  if (!D) return;
  var C = D.C, $ = D.$, $$ = D.$$, ico = D.ICO, esc = D.esc;
  var KINDS = C.kinds || {};
  var NN = ' ', NB = ' ', DOTS = '…';
  var lower1 = function (s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  var money = function (n) { return D.fmtS(n).replace(/ F$/, NB + 'F'); };
  var kv = function (k, v) { return k + NN + ': ' + v; };
  var tools = {};

  /* Une section change de hauteur (onglet, filtre, détails) : les déclencheurs d'animation sont recalculés. */
  var rlT = 0;
  function relayout() {
    if (!window.__motion || !window.ScrollTrigger) return;
    clearTimeout(rlT);
    rlT = setTimeout(function () { window.ScrollTrigger.refresh(); }, 160);
  }
  document.addEventListener('toggle', function (e) { if (e.target && e.target.tagName === 'DETAILS') relayout(); }, true);

  /* ================================================================ feuille de demande */
  var sheet = $('#reqSheet'), form = $('#reqForm'), you = $('#rq-you');
  var S = { kind: null, chan: C.chan || 'wa' };
  var phone = null, mail = null, mp = null, cals = {};
  var SEND = {
    rdv: 'Demander ce rendez-vous', visite: 'Demander la visite', devis: 'Demander le devis',
    contact: 'Envoyer le message', candidature: 'Envoyer ma candidature', revendeur: 'Envoyer ma fiche'
  };

  function panel(k) { return form && k ? $('.req-kind[data-kind="' + k + '"]', form) : null; }
  // les champs de la demande ouverte d'abord (deux demandes peuvent avoir un champ du même nom), puis « Vous »
  function inputs(name) {
    var p = panel(S.kind), list = p ? $$('[name="' + name + '"]', p) : [];
    return list.length ? list : (you ? $$('[name="' + name + '"]', you) : []);
  }
  function val(name) {
    var list = inputs(name), a = list[0];
    if (!a) return '';
    if (a.type === 'radio' || a.type === 'checkbox') {
      for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
      return '';
    }
    if (a.type === 'file') return a.files && a.files[0] ? a.files[0].name : '';
    return (a.value || '').trim();
  }
  function label(name) {
    var a = inputs(name)[0];
    if (a && a.tagName === 'SELECT') { var o = a.options[a.selectedIndex]; return o ? o.textContent.trim() : ''; }
    return val(name);
  }
  function setSel(name, v) {
    var s = inputs(name)[0];
    if (!s || s.tagName !== 'SELECT') return;
    for (var i = 0; i < s.options.length; i++) if (s.options[i].value === v) { s.selectedIndex = i; return; }
  }
  function deptOpt() {
    var s = S.kind === 'contact' ? inputs('service')[0] : null;
    return s && s.tagName === 'SELECT' ? s.options[s.selectedIndex] : null;
  }
  // le destinataire : le service choisi, sinon le service prévu pour cette demande
  function recipient() {
    var K = KINDS[S.kind] || {}, o = deptOpt();
    return (o && o.getAttribute('data-to')) || K.to || C.name;
  }
  function day() { var c = cals[S.kind]; return c ? c.sel.a : null; }
  function initials(n) { return n.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }

  /* Résumé de l'outil de la page (honoraires, estimation, fiche revendeur), écrit dans la demande */
  function sumRows() {
    var T = tools.devis;
    if (!T) return null;
    if (T.kind === 'fees') {
      var r = T.r, rows = [['Entreprise', r.formName], ['Pièces par mois', String(r.pieces)]];
      if (r.on.paie) rows.push(['Salariés', String(r.staff)]);
      r.lines.forEach(function (l) { rows.push([l.name, l.k === 'audit' ? 'sur devis' : money(l.v)]); });
      return { rows: rows, tot: ['Honoraires estimés', money(r.tot) + ' par mois'] };
    }
    if (T.kind === 'estim') {
      var rs = [['Projet', T.name], ['Surface', T.surface + NB + 'm²']];
      if (T.multi) rs.push(['Niveaux', T.level]);
      rs.push(['Finition', T.finish], ['Durée', 'environ ' + T.months + NB + 'mois']);
      return { rows: rs, tot: ['Fourchette', T.range] };
    }
    return {
      rows: [['Type de commerce', T.typeName], ['Produits', T.fams.length ? T.fams.join(', ') : 'à choisir'], ['Volume', T.vol + ' cartons par mois']],
      tot: ['Livraison', T.rythm]
    };
  }
  function paintSums() {
    var s = sumRows();
    if (!s) return;
    var html = s.rows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      '<div class="tot"><span>' + esc(s.tot[0]) + '</span><b>' + esc(s.tot[1]) + '</b></div>';
    $$('[data-devis-sum]').forEach(function (el) { el.innerHTML = html; });
    if (sheet && sheet.open) refresh();
  }
  function resume() {
    var T = tools.devis;
    if (!T) return DOTS;
    if (T.kind === 'fees') return T.r.formName + ', ' + money(T.r.tot) + ' par mois';
    if (T.kind === 'estim') return lower1(T.name) + ', ' + T.surface + NB + 'm²';
    return DOTS;
  }

  function data() {
    var nm = val('name'), d = day(), dep = deptOpt(), sf = val('surface');
    return {
      nom: nm, prenom: D.firstName(nm), salut: D.greet(), societe: val('company'), tel: val('phone'),
      service: lower1(label('service')), date: d ? D.dayFull(d) : DOTS, slot: lower1(val('slot')) || DOTS, mode: val('mode'),
      projet: lower1(label('projet')), surface: /^\d+$/.test(sf) ? sf + NB + 'm²' : sf, lieu: val('lieu'),
      objet: val('objet') || DOTS, message: val('message') || val('note'), service_nom: recipient(), dept: dep ? dep.textContent.trim() : '',
      poste: lower1(label('poste')), cv: val('cv'), commerce: val('commerce') || DOTS, zone: val('zone'), resume: resume()
    };
  }
  // les lignes « Libellé : valeur » de la demande ; un troisième élément met la ligne en gras sur WhatsApp
  function pairs(o) {
    var k = S.kind, s;
    if (k === 'rdv') return [['Sujet', D.cap(o.service)], ['Date', day() ? D.cap(o.date) + ' à ' + o.slot : DOTS], ['Lieu', D.cap(o.mode)]];
    if (k === 'visite') return [['Projet', D.cap(o.projet)], ['Surface', o.surface], ['Lieu', o.lieu], ['Visite', day() ? D.cap(o.date) + ' (' + o.slot + ')' : DOTS]];
    if (k === 'devis') { s = sumRows(); return s ? s.rows.concat([[s.tot[0], s.tot[1], 1]]) : []; }
    if (k === 'revendeur') { s = sumRows(); return [['Commerce', o.commerce]].concat(s ? s.rows : [], s ? [[s.tot[0], s.tot[1], 1]] : [], [['Quartier', o.zone]]); }
    if (k === 'candidature') return [['Poste', D.cap(o.poste)], ['CV', o.cv ? o.cv + ', joint' : '']];
    if (k === 'contact') return (o.dept ? [['Service', o.dept]] : []).concat([['Objet', o.objet]]);
    return [];
  }
  function waText(o) {
    var K = KINDS[S.kind], L = ['*' + K.wa + ' · ' + C.name + '*'];
    pairs(o).forEach(function (p) { if (p[1]) L.push(p[2] ? '*' + kv(p[0], p[1]) + '*' : kv(p[0], p[1])); });
    if (o.message) L.push('📝 ' + o.message);
    L.push('👤 ' + (o.nom || 'Votre nom') + (o.societe ? ', ' + o.societe : ''));
    if (o.tel) L.push('📞 ' + o.tel);
    return L.join('\n');
  }
  function mailText(o) {
    var K = KINDS[S.kind], L = ['Bonjour,', ''];
    if (K.intro) L.push(K.intro);
    if (S.kind !== 'contact') pairs(o).forEach(function (p) { if (p[1]) L.push(kv(p[0], p[1])); });
    var msg = o.message || (S.kind === 'contact' ? DOTS : '');
    if (msg) { if (L.length > 2) L.push(''); L.push(msg); }
    L.push('', o.nom || 'Votre nom');
    if (o.societe) L.push(o.societe);
    if (o.tel) L.push(o.tel);
    var em = val('email');
    if (em) L.push(em);
    return L.join('\n');
  }

  function paintTo() {
    if (!mp) return;
    var to = recipient(), a = $('.mc-line span', mp), b = $('.ml-top small', mp);
    if (a) a.textContent = to;
    if (b) b.textContent = to;
  }
  function paintNote() {
    var note = form && $('[data-send-note]', form);
    if (note) note.textContent = 'Démo' + NN + ': rien n’est envoyé. Le téléphone montre ' +
      (S.chan === 'wa' ? 'le message WhatsApp que reçoit ' + C.name : 'l’e-mail que reçoit ' + recipient()) + '.';
  }
  function paintChan() {
    if (!form) return;
    var K = KINDS[S.kind] || {};
    $$('[data-chan-pane]', sheet).forEach(function (p) { p.hidden = p.getAttribute('data-chan-pane') !== S.chan; });
    $$('[data-if-mail]', form).forEach(function (f) { f.hidden = S.chan !== 'mail'; });
    var box = $('[data-chan-box]', form);
    if (box) box.hidden = !!K.lock;
    var btn = $('[data-send]', form);
    btn.className = 'btn btn-block send ' + (S.chan === 'wa' ? 'btn-wa' : 'btn-mail');
    btn.innerHTML = ico(S.chan === 'wa' ? 'wa' : 'mail') + '<span>' + (SEND[S.kind] || 'Envoyer la demande') + (S.chan === 'wa' ? ' sur WhatsApp' : ' par e-mail') + '</span>';
    $$('input[name="chan"]', form).forEach(function (i) { i.checked = i.value === S.chan; });
    paintNote();
  }
  function refresh() {
    if (!form || !S.kind) return;
    var o = data();
    paintTo();
    paintNote();
    if (phone) phone.setDraft(waText(o));
    if (mail) mail.setDraft(D.fill(KINDS[S.kind].subject, o), mailText(o));
  }
  function cancelSims() { if (phone) phone.cancel(); if (mail) mail.cancel(); }

  /* Le jour (calendrier) et l'heure (créneaux du jour ; un créneau par jour est déjà pris quand il y en a plus de deux) */
  function paintSlots(kind, d) {
    var K = KINDS[kind], p = panel(kind), box = p && $('[data-slots]', p);
    if (!box) return;
    var c = $('input[name="slot"]:checked', box), keep = c ? c.value : '';
    if (!d) { box.innerHTML = ''; return; }
    var k = D.key(d), many = K.slots.length > 2;
    box.innerHTML = K.slots.map(function (s, i) {
      var taken = many && (k * 7 + i * 13) % 5 === 0;
      return '<label class="chip"><input type="radio" name="slot" value="' + esc(s) + '"' + (taken ? ' disabled' : s === keep ? ' checked' : '') +
        '><span>' + esc(s) + (taken ? '<small>pris</small>' : '') + '</span></label>';
    }).join('');
  }
  // jours fériés à date fixe (1er janvier, 11 février, 1er mai, 20 mai, 15 août, 25 décembre) : pas de rendez-vous
  var FERIES = ['1-1', '2-11', '5-1', '5-20', '8-15', '12-25'];
  function closed(K, d) { return K.days.indexOf(d.dow) < 0 || FERIES.indexOf(d.m + '-' + d.d) >= 0; }
  function firstOpen(K) {
    var t = D.now(), d = D.addDays(D.mk(t.y, t.m, t.d), 1);
    for (var i = 0; i < 14 && closed(K, d); i++) d = D.addDays(d, 1);
    return d;
  }
  function setupCal(kind) {
    if (cals[kind]) return;
    var K = KINDS[kind], p = panel(kind), el = p && $('[data-cal]', p);
    if (!el) return;
    var c = new D.Calendar(el, {
      mode: 'single', months: 3, minOffset: 1,
      isOff: function (d) { return closed(K, d); },
      onChange: function (sel) {
        var b = $('[data-cal-box]', p);
        if (b) b.classList.remove('is-bad');
        paintSlots(kind, sel.a);
        refresh();
      }
    });
    cals[kind] = c;
    var d0 = firstOpen(K);
    c.set(d0, null, true);
    paintSlots(kind, d0);
  }

  function openReq(kind, o) {
    if (!sheet || !form || !KINDS[kind]) return false;
    o = o || {};
    var K = KINDS[kind];
    if (S.kind !== kind) { cancelSims(); S.kind = kind; }
    $$('.req-kind', form).forEach(function (p) { p.hidden = p.getAttribute('data-kind') !== kind; });
    $('[data-req-title]', sheet).textContent = K.title;
    var chan = K.lock || o.chan;
    if (chan && chan !== S.chan) { cancelSims(); S.chan = chan; }
    if (o.dept) setSel('service', o.dept);
    if (o.job) setSel('poste', o.job);
    if (K.cal) setupCal(kind);
    $$('.is-bad', form).forEach(function (f) { f.classList.remove('is-bad'); });
    paintChan();
    refresh();
    D.openSheet(sheet);
    setTimeout(function () { sheet.scrollTop = 0; }, 30);
    return true;
  }
  $$('a[data-req]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (openReq(a.getAttribute('data-req'), { chan: a.getAttribute('data-chan'), dept: a.getAttribute('data-dept'), job: a.getAttribute('data-job') })) e.preventDefault();
    });
  });

  function onEdit(e) {
    var t = e.target;
    if (!t || !t.name || t.name === 'chan') return;
    var f = t.closest('.field');
    if (f) f.classList.remove('is-bad');
    if (t.type === 'file') {
      var ff = t.closest('.file-field'), out = ff && $('[data-file-name]', ff), f0 = t.files && t.files[0];
      if (out) out.textContent = f0 ? f0.name : 'Choisir un fichier';
      if (ff) ff.classList.toggle('has-file', !!f0);
    }
    refresh();
  }
  function submit(e) {
    e.preventDefault();
    if (!S.kind) return;
    var K = KINDS[S.kind], p = panel(S.kind), bad = [];
    if (K.cal) {
      if (!day()) bad.push($('[data-cal-box]', p));
      if (!val('slot')) bad.push($('[data-slots-box]', p));
    }
    $$('[data-req]', p).concat(you ? $$('[data-req]', you) : []).forEach(function (i) { if (!(i.value || '').trim()) bad.push(i.closest('.field')); });
    var em = you && $('[name="email"]', you);
    if (S.chan === 'mail' && em && !D.mailOk(em.value)) bad.push(em.closest('.field'));
    $$('.is-bad', form).forEach(function (f) { f.classList.remove('is-bad'); });
    bad = bad.filter(Boolean);
    bad.forEach(function (f) { f.classList.add('is-bad'); });
    if (bad.length) {
      bad.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      bad[0].scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'center' });
      var f = $('input:not(:disabled), select, textarea, button:not(:disabled)', bad[0]);
      if (f) f.focus({ preventScroll: true });
      return;
    }
    var o = data(), nm = o.nom, subj = D.fill(K.subject, o);
    var side = $('.sheet-side', sheet);
    if (window.innerWidth < 900 && side) setTimeout(function () { side.scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'start' }); }, 80);
    var run = S.chan === 'wa'
      ? phone.run({ text: waText(o), client: nm, notifTitle: nm, notifText: D.fill(K.notif, o), reply: D.fill(K.replyWa, o) })
      : mail.run({
        subject: subj, text: mailText(o), from: nm, fromShort: initials(nm), notifTitle: nm, notifText: subj,
        reply: D.fill(K.replyMail, o), replyFrom: 'Votre réponse', hue: 150
      });
    var kind = S.kind, chan = S.chan;
    run.then(function (done) {
      if (!done || !sheet.open) return;
      sheet.classList.add('has-pop');
      D.showPop(kind, sheet);
      D.liftAbovePop($('[data-chan-pane="' + chan + '"] .phone', sheet), sheet);
    });
  }
  if (sheet && form) {
    var wp = $('[data-chan-pane="wa"] .phone', sheet);
    mp = $('[data-chan-pane="mail"] .phone', sheet);
    if (wp) phone = new D.Phone(wp);
    if (mp) mail = new D.MailPhone(mp);
    $$('input[name="chan"]', form).forEach(function (i) {
      i.addEventListener('change', function () { if (i.checked && i.value !== S.chan) { cancelSims(); S.chan = i.value; paintChan(); refresh(); } });
    });
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);
    form.addEventListener('submit', submit);
    sheet.addEventListener('close', cancelSims);
  }

  /* ================================================================ Atlas Conseil : honoraires */
  var TENUE = 'Tenue de la comptabilité';
  function r500(x) { return Math.round(x / 500) * 500; }
  $$('[data-fees]').forEach(function (box) {
    var F = C.fees;
    if (!F) return;
    var pieces = $('[data-fee-pieces]', box), staff = $('[data-fee-staff]', box);
    var pOut = $('[data-fee-pieces-out]', box), sOut = $('[data-fee-staff-out]', box), sBox = $('[data-fee-staff-box]', box);
    var totEl = $('[data-fee-tot]', box), rowsEl = $('[data-fee-rows]', box);
    function paie(n) { return Math.max(F.staffMin, n * F.perStaff); }
    function calc() {
      var fi = $('input[name="feeForm"]:checked', box), form0 = fi ? fi.value : Object.keys(F.forms)[0];
      var n = +pieces.value, s = +staff.value, on = {};
      $$('input[name="feeOpt"]:checked', box).forEach(function (i) { on[i.value] = true; });
      var lines = [{ k: 'tenue', name: TENUE, v: F.forms[form0] + Math.max(0, n - F.freePieces) * F.perPiece }];
      Object.keys(F.opts).forEach(function (k) {
        if (on[k]) lines.push({ k: k, name: F.opts[k].name, v: k === 'paie' ? paie(s) : F.opts[k].price });
      });
      var tot = 0;
      lines.forEach(function (l) { l.v = r500(l.v); tot += l.v; });
      return { form: form0, formName: F.formNames[form0], pieces: n, staff: s, on: on, lines: lines, tot: tot };
    }
    function paint(first) {
      var r = calc();
      pOut.textContent = D.plural(r.pieces, 'pièce', 'pièces');
      sOut.textContent = D.plural(r.staff, 'salarié', 'salariés');
      if (sBox.hidden === !!r.on.paie) { sBox.hidden = !r.on.paie; relayout(); }
      $$('[data-fee-px]', box).forEach(function (el) {
        var k = el.getAttribute('data-fee-px');
        el.textContent = k === 'audit' ? 'sur devis' : '+' + money(r500(k === 'paie' ? paie(r.staff) : F.opts[k].price));
      });
      rowsEl.innerHTML = r.lines.map(function (l) {
        return '<div data-fee-row="' + l.k + '"><span>' + esc(l.name) + '</span><b>' + (l.k === 'audit' ? 'sur devis' : money(l.v)) + '</b></div>';
      }).join('');
      var t = money(r.tot);
      if (totEl.textContent !== t) { totEl.textContent = t; if (!first) D.restart(totEl, 'is-bump'); }
      tools.devis = { kind: 'fees', r: r };
      paintSums();
    }
    box.addEventListener('input', function () { paint(); });
    box.addEventListener('change', function () { paint(); });
    paint(true);
  });

  /* ================================================================ Granit BTP : estimation */
  function mil(x) { var t = (x / 1e6).toFixed(1); return (t.slice(-2) === '.0' ? t.slice(0, -2) : t).replace('.', ','); }
  $$('[data-estim]').forEach(function (box) {
    var X = C.estim;
    if (!X) return;
    var sEl = $('[data-es-surface]', box), sOut = $('[data-es-surface-out]', box), lvBox = $('[data-es-levels]', box);
    var house = $('[data-house]', box), rangeEl = $('[data-es-range]', box), mEl = $('[data-es-months]', box);
    var bars = $$('[data-es-bar]', box);
    function pick(n) { var i = $('input[name="' + n + '"]:checked', box); return i ? i.value : null; }
    function paint(first) {
      var typ = pick('esType'), fin = pick('esFinish'), lev = pick('esLevel'), surface = +sEl.value;
      var t = X.types[typ], L = X.levels[lev], Fi = X.finishes[fin], multi = typ === 'neuve' || typ === 'extension';
      var base = t.price * surface * (multi ? L.m : 1) * Fi.m;
      var low = Math.round(base * .9 / 1e5) * 1e5, high = Math.round(base * 1.1 / 1e5) * 1e5;
      var lv = multi ? L.i : 0;
      var months = Math.max(1, Math.ceil(surface / 20 * (1 + .25 * lv) * t.f - 1e-9));
      var range = mil(low) + ' à ' + mil(high) + ' ' + (high < 2e6 ? 'million' : 'millions') + NB + 'FCFA';
      if (lvBox.hidden === multi) { lvBox.hidden = !multi; relayout(); }
      sOut.textContent = surface + NB + 'm²';
      if (rangeEl.textContent !== range) { rangeEl.textContent = range; if (!first) D.restart(rangeEl, 'is-bump'); }
      mEl.textContent = 'Durée' + NN + ': environ ' + months + NB + 'mois';
      house.setAttribute('data-level', lv);
      house.setAttribute('data-finish', fin);
      house.setAttribute('data-type', typ);
      bars.forEach(function (row, i) {
        var s = t.split[i];
        $('i', row).style.transform = 'scaleX(' + (s / 100).toFixed(2) + ')';
        $('b', row).textContent = s + NN + '%';
      });
      tools.devis = { kind: 'estim', name: t.name, surface: surface, multi: multi, level: L.name, finish: Fi.name, range: range, months: months };
      paintSums();
    }
    box.addEventListener('input', function () { paint(); });
    box.addEventListener('change', function () { paint(); });
    paint(true);
  });

  /* ================================================================ Granit BTP : la maison se construit au fil des étapes */
  $$('.ch-in').forEach(function (box) {
    var house = $('[data-build]', box), cap = $('[data-ch-cap]', box), steps = $$('.ch-step', box), names = C.steps || [];
    if (!house || !steps.length || !('IntersectionObserver' in window)) return;
    box.classList.add('is-live');
    house.classList.add('is-building');
    var cur = -1;
    function set(k) {
      if (k === cur) return;
      cur = k;
      for (var i = 0; i < steps.length; i++) house.classList.toggle('s' + i, i <= k);
      steps.forEach(function (s, i) { s.classList.toggle('is-on', i === k); s.classList.toggle('is-done', i < k); });
      if (cap) cap.textContent = 'Étape ' + (k + 1) + ' sur ' + steps.length + NN + ': ' + (names[k] || '');
    }
    set(0);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) set(+e.target.getAttribute('data-ch')); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  });

  /* ================================================================ Horizon Distribution : fiche revendeur */
  $$('[data-resell]').forEach(function (box) {
    var R = C.resell;
    if (!R) return;
    var vol = $('[data-rs-vol]', box), vOut = $('[data-rs-vol-out]', box);
    var out = { type: $('[data-rs-type]', box), fams: $('[data-rs-fams]', box), vol: $('[data-rs-vol-txt]', box), rythm: $('[data-rs-rythm]', box) };
    function set(el, txt, flash) {
      if (el.textContent === txt) return;
      el.textContent = txt;
      if (flash) D.restart(el, 'is-new');
    }
    function paint(first) {
      var ti = $('input[name="rsType"]:checked', box), typ = ti ? ti.value : Object.keys(R.types)[0];
      var fams = $$('input[name="rsFam"]:checked', box).map(function (i, k) { return k ? lower1(R.fams[i.value]) : R.fams[i.value]; });
      var v = +vol.value;
      var rythm = v >= 400 ? 'deux fois par semaine' : v >= 100 ? 'chaque semaine' : 'toutes les deux semaines';
      vOut.textContent = v + ' cartons';
      set(out.type, R.types[typ], !first);
      set(out.fams, fams.length ? fams.join(', ') : 'à choisir', !first);
      set(out.vol, v + ' cartons par mois', false);
      set(out.rythm, rythm, !first);
      tools.devis = { kind: 'resell', typeName: R.types[typ], fams: fams, vol: v, rythm: rythm };
      paintSums();
    }
    box.addEventListener('input', function () { paint(); });
    box.addEventListener('change', function () { paint(); });
    paint(true);
  });

  /* ================================================================ Horizon Distribution : activités (onglets) */
  $$('[data-acts]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), pans = $$('.act-pan', box);
    function sel(i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      pans.forEach(function (p, k) {
        if (k === i) { p.removeAttribute('data-off'); D.restart(p, 'is-in'); } else p.setAttribute('data-off', '');
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      var row = tabs[i].parentNode;
      if (row.scrollWidth > row.clientWidth + 2) {
        var x = row.scrollLeft + tabs[i].getBoundingClientRect().left - row.getBoundingClientRect().left - 16;
        row.scrollTo({ left: Math.max(0, x), behavior: D.RM ? 'auto' : 'smooth' });
      }
      relayout();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(i); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j < 0) return;
        e.preventDefault();
        sel(j, true);
      });
    });
  });

  /* ================================================================ Horizon Distribution : filtre des offres d'emploi */
  $$('[data-jobs-filter]').forEach(function (f) {
    var jobs = $$('.job');
    f.addEventListener('change', function () {
      var i = $('input[name="jobCat"]:checked', f), c = i ? i.value : 'all';
      jobs.forEach(function (j) {
        var on = c === 'all' || j.getAttribute('data-cat') === c;
        j.hidden = !on;
        if (on) D.restart(j, 'is-in');
      });
      relayout();
    });
  });

  /* ================================================================ Scène : la demande en trois gestes */
  var stageSec = $('[data-stage]');
  if (stageSec) {
    var rows = $$('.spk-row', stageSec), row0 = rows.filter(function (r) { return r.classList.contains('on'); })[0] || rows[0];
    var typed = $$('.spf-field [data-type]', stageSec), presses = $$('.sp-form [data-press]', stageSec), chips = $$('.spd, .spf-file', stageSec);
    var nextB = $('[data-sp-next]', stageSec), goB = $('[data-sp-go]', stageSec), isWa = !!$('.sp-wa', stageSec);
    var msg = $('[data-sp-msg]', stageSec), rep = $('[data-sp-reply]', stageSec), opened = $('[data-sp-open]', stageSec);
    var typing = $('.sp-wa .ph-typing', stageSec), pop = $('.st-pop', stageSec);
    var formMs = 900 + presses.length * 1150 + typed.reduce(function (s, el) { return s + 1100 + (el.getAttribute('data-type') || '').length * 50; }, 0);
    D.Stage(stageSec, {
      reset: function (api) {
        api.clearSteps(); api.hideFinger(); api.setView(0, true);
        api.scr.removeAttribute('data-dark');
        rows.forEach(function (r) { r.classList.remove('on'); });
        chips.forEach(function (c) { c.classList.remove('on'); });
        typed.forEach(function (el) { el.textContent = ''; });
        [msg, rep, opened, typing, pop].forEach(function (x) { if (x) x.classList.remove('is-on'); });
      },
      play: async function (api) {
        api.setStep(0, 2900);
        await api.sleep(300);
        await api.press(row0); row0.classList.add('on');
        await api.sleep(550);
        await api.press(nextB); api.setView(1);
        await api.sleep(750);
        api.setStep(1, formMs);
        for (var i = 0; i < typed.length; i++) {
          await api.press(typed[i].parentNode);
          await api.type(typed[i], typed[i].getAttribute('data-type'));
          await api.sleep(180);
        }
        for (var j = 0; j < presses.length; j++) {
          await api.press(presses[j]); presses[j].classList.add('on');
          await api.sleep(260);
        }
        await api.press(goB); api.setView(2); api.hideFinger();
        if (isWa) api.scr.setAttribute('data-dark', '1');
        await api.sleep(700);
        api.setStep(2, 4600);
        if (msg) msg.classList.add('is-on');
        await api.sleep(900);
        if (isWa) {
          if (typing) typing.classList.add('is-on');
          await api.sleep(1500);
          if (typing) typing.classList.remove('is-on');
        } else {
          await api.press(msg);
          if (opened) opened.classList.add('is-on');
          api.hideFinger();
          await api.sleep(1500);
        }
        if (rep) rep.classList.add('is-on');
        await api.sleep(500);
        if (pop) pop.classList.add('is-on');
        await api.sleep(2600);
      },
      pause: 2400
    });
  }

  /* ================================================================ Entrées des héros (appelées par anim.js) */
  function parallax(A, el, hero, y) {
    if (el) A.gsap.to(el, { yPercent: y, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }
  window.DemoIntros = {
    // Atlas Conseil : la photo se découvre, le dossier se pose, les lignes se cochent, le tampon « À jour » tombe
    cabinet: function (A) {
      var gsap = A.gsap, hero = A.$('.hero'), h1 = A.$('h1', hero);
      var photo = A.$('.hv-photo', hero), ledger = A.$('.ledger', hero), stamp = A.$('.lg-stamp', hero);
      var letters = A.chars(A.$$('.h1-line', h1));
      var tl = gsap.timeline({ delay: A.introDelay });
      tl.from(letters, { autoAlpha: 0, yPercent: 90, duration: .9, ease: 'power3.out', stagger: .016 }, .1)
        .from(A.$$('.hero-copy > :not(h1)', hero), { autoAlpha: 0, y: 22, duration: .9, ease: A.EASE, stagger: .08 }, .45)
        .fromTo(photo, { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1.3, ease: 'expo.inOut', clearProps: 'clipPath' }, .15)
        .fromTo(A.$('img', photo), { scale: 1.25 }, { scale: 1, duration: 1.9, ease: A.EASE, clearProps: 'transform' }, .15)
        .fromTo(ledger, { autoAlpha: 0, y: 46, rotation: -4 }, { autoAlpha: 1, y: 0, rotation: 0, duration: .95, ease: 'back.out(1.5)' }, .9)
        .from(A.$$('.lg-row', ledger), { autoAlpha: 0, x: -14, duration: .5, ease: A.EASE, stagger: .12 }, 1.15)
        .from(A.$$('.lg-tick', ledger), { scale: 0, duration: .45, ease: 'back.out(3)', stagger: .12 }, 1.3)
        .fromTo(A.$('.lg-bar i', ledger), { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 1.1, ease: 'power2.out' }, 1.55)
        .fromTo(stamp, { autoAlpha: 0, scale: 2.6, rotation: -14 }, { autoAlpha: 1, scale: 1, rotation: 8, duration: .42, ease: 'power4.in' }, 2.1)
        .to(ledger, { x: 3, duration: .05, yoyo: true, repeat: 3, ease: 'none', clearProps: 'x' }, 2.52);
      gsap.set(h1, { autoAlpha: 1 });
      parallax(A, ledger, hero, -18);
    },
    // Granit BTP : le plan se trace sur papier millimétré, puis le chantier apparaît derrière
    btp: function (A) {
      var gsap = A.gsap, hero = A.$('.hero'), h1 = A.$('h1', hero);
      var photo = A.$('.plan-photo', hero), lines = A.$('.plan-lines', hero), paper = A.$('.pl-paper', hero);
      var paths = A.$$('.pl-house path, .pl-dims path', hero);
      paths.forEach(function (p) { p.setAttribute('pathLength', '1'); });
      var letters = A.chars(A.$$('.h1-line', h1));
      var tl = gsap.timeline({ delay: A.introDelay });
      tl.set(lines, { autoAlpha: 1 }, 0)
        .fromTo(paper, { opacity: 0 }, { opacity: .9, duration: .5 }, 0)
        .fromTo(paths, { attr: { 'stroke-dasharray': '1 2', 'stroke-dashoffset': 1.05 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 1.1, ease: 'power2.inOut', stagger: .06 }, .1)
        .from(A.$('.pl-dims text', hero), { autoAlpha: 0, duration: .4 }, 1.1)
        .fromTo(photo, { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1, duration: 1.7, ease: 'power2.out', clearProps: 'transform' }, .95)
        .to(paper, { opacity: 0, duration: .8 }, 1.35)
        .from(letters, { autoAlpha: 0, yPercent: 100, duration: .8, ease: 'power4.out', stagger: .03 }, .45)
        .from(A.$$('.hero-in > :not(h1)', hero), { autoAlpha: 0, y: 22, duration: .9, ease: A.EASE, stagger: .08 }, .85);
      gsap.set(h1, { autoAlpha: 1 });
      parallax(A, A.$('.plan-media', hero), hero, 10);
    },
    // Horizon Distribution : la photo recule, la carte de livraison arrive, le camion avance sur la route
    groupe: function (A) {
      var gsap = A.gsap, hero = A.$('.hero'), h1 = A.$('h1', hero), card = A.$('.track-card', hero);
      var letters = A.chars(A.$$('.h1-line', h1));
      var tl = gsap.timeline({ delay: A.introDelay });
      tl.fromTo(A.$('.hz-media img', hero), { scale: 1.18 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0)
        .from(letters, { autoAlpha: 0, y: 40, duration: .8, ease: 'power3.out', stagger: .018 }, .2)
        .from(A.$$('.hero-copy > :not(h1)', hero), { autoAlpha: 0, y: 22, duration: .9, ease: A.EASE, stagger: .08 }, .55)
        .fromTo(card, { autoAlpha: 0, y: 50, scale: .94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.5)' }, .9)
        .from(A.$$('.tc-steps li', card), { autoAlpha: 0, x: -12, duration: .45, ease: A.EASE, stagger: .1 }, 1.2)
        .fromTo(A.$('.tc-road', card), { '--p': '0%' }, { '--p': '62%', duration: 1.6, ease: 'power2.inOut' }, 1.5);
      gsap.set(h1, { autoAlpha: 1 });
      parallax(A, A.$('.hz-media', hero), hero, 12);
    }
  };
})();
