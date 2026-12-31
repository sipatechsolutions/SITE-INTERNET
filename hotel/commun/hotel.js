/* Démos hôtel SIPA Tech : la réservation (dates, voyageurs, chambre, options, total), la demande envoyée sur
   WhatsApp ou par e-mail (simulée : rien n'est envoyé), les galeries des chambres, les outils propres à chaque
   hôtel (longs séjours, forfaits, salle de séminaire) et la scène « réserver en trois gestes ».
   Dépend de demos-commun/base.js (window.Demo). */
(function () {
  'use strict';
  var D = window.Demo;
  if (!D) return;
  var C = D.C, $ = D.$, $$ = D.$$, fmt = D.fmt, fmtS = D.fmtS, ico = D.ICO;
  var ROOMS = C.rooms || [], OPTS = C.options || [];
  var byId = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  var dLong = function (d) { return (d.d === 1 ? '1er' : d.d) + ' ' + D.MONTHS[d.m - 1]; };
  var lower1 = function (s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; };

  /* ---------- Horaires d'un service (piscine…) : ouvert maintenant, sinon quand ---------- */
  function sched(hours, t) {
    var r = hours[t.dow] || [], i;
    for (i = 0; i < r.length; i++) if (t.min >= r[i][0] && t.min < r[i][1]) return { open: true, close: r[i][1] };
    for (var k = 0; k < 8; k++) {
      var dow = (t.dow + k) % 7, rs = hours[dow] || [];
      for (i = 0; i < rs.length; i++) { if (k === 0 && rs[i][0] <= t.min) continue; return { open: false, day: k, dow: dow, at: rs[i][0] }; }
    }
    return { open: false };
  }

  /* ---------- Prix d'un séjour : nuit, semaine, mois (le moins cher, comme le ferait la réception) ---------- */
  function stayCost(r, n) {
    if (!r || !n) return { c: 0, parts: null };
    if (!r.w) return { c: r.price * n, parts: null };
    var best = [0], how = [''];
    for (var i = 1; i <= n; i++) {
      var c = best[i - 1] + r.price, h = 'n';
      var cw = best[Math.max(0, i - 7)] + r.w;
      if (cw < c) { c = cw; h = 'w'; }
      if (r.m) { var cm = best[Math.max(0, i - 30)] + r.m; if (cm < c) { c = cm; h = 'm'; } }
      best.push(c); how.push(h);
    }
    var cnt = { n: 0, w: 0, m: 0 }, k = n;
    while (k > 0) { var x = how[k]; cnt[x]++; k = Math.max(0, k - (x === 'n' ? 1 : x === 'w' ? 7 : 30)); }
    return { c: best[n], parts: cnt };
  }
  function partsTxt(p) {
    var bits = [];
    if (p.m) bits.push(D.plural(p.m, 'mois', 'mois'));
    if (p.w) bits.push(D.plural(p.w, 'semaine', 'semaines'));
    if (p.n) bits.push(D.plural(p.n, 'nuit', 'nuits'));
    return bits.join(' + ');
  }

  /* ---------- État de la réservation ---------- */
  var S = { a: null, b: null, adults: C.adults || 2, kids: 0, room: null, opts: {}, chan: C.chan || 'wa' };
  function today() { var t = D.now(); return D.mk(t.y, t.m, t.d); }
  function defaultDates() {
    var t0 = today(), a;
    if (C.defaultStay === 'weekend') {
      var k = (5 - t0.dow + 7) % 7;
      if (k === 0) k = 7;
      a = D.addDays(t0, k);
      return [a, D.addDays(a, 2)];
    }
    a = D.addDays(t0, 1);
    return [a, D.addDays(a, C.defaultNights || 2)];
  }
  var dd = defaultDates();
  S.a = dd[0]; S.b = dd[1];
  function nights() { return S.a && S.b ? D.diffDays(S.a, S.b) : 0; }
  function guests() { return S.adults + S.kids; }
  function guestTxt() { return D.plural(S.adults, 'adulte', 'adultes') + (S.kids ? ', ' + D.plural(S.kids, 'enfant', 'enfants') : ''); }
  function optCost(o, n) {
    if (o.per === 'pn') return o.price * guests() * n;
    if (o.per === 'an') return o.price * S.adults * n;
    if (o.per === 'night') return o.price * n;
    return o.price;
  }
  function totals() {
    var n = nights(), r = byId(ROOMS, S.room), sc = stayCost(r, n), opt = 0, picked = [];
    OPTS.forEach(function (o) { if (S.opts[o.id]) { var c = n ? optCost(o, n) : 0; opt += c; picked.push({ o: o, c: c }); } });
    return { n: n, r: r, room: sc.c, parts: sc.parts, opt: opt, tot: sc.c + opt, picked: picked, long: !!(sc.parts && (sc.parts.w || sc.parts.m)) };
  }

  /* ---------- Feuille de réservation ---------- */
  var sheet = $('#bookSheet'), form = $('#bookForm');
  var cal = null, phone = null, mail = null;
  var val = function (n) { return D.fieldVal(form, n); };
  function waText(t) {
    var L = ['*' + (C.waTitle || 'Réservation') + ' · ' + C.name + '*'];
    L.push(t.r ? t.r.name : 'Chambre : à choisir');
    L.push(t.n ? 'Du ' + D.dayShort(S.a) + ' au ' + D.dayShort(S.b) + ' (' + D.plural(t.n, 'nuit', 'nuits') + ')' : 'Dates : à choisir');
    L.push(guestTxt());
    if (t.picked.length) L.push('Options : ' + t.picked.map(function (p) { return p.o.short; }).join(', '));
    if (t.r && t.n) L.push('*Total estimé : ' + fmt(t.tot) + '*' + (t.long ? ' (tarif long séjour)' : ''));
    var co = val('company');
    L.push('👤 ' + (val('name') || 'Votre nom') + (co ? ', ' + co : ''));
    if (val('note')) L.push('📝 ' + val('note'));
    return L.join('\n');
  }
  function mailSubject(t) {
    if (!t.n) return 'Demande de réservation';
    var du = S.a.m === S.b.m ? (S.a.d === 1 ? '1er' : S.a.d) : dLong(S.a);
    return 'Réservation du ' + du + ' au ' + dLong(S.b) + (t.r ? ', ' + lower1(t.r.name) : '');
  }
  function mailText(t) {
    var L = ['Bonjour,', ''];
    L.push('Je souhaite réserver ' + (t.r ? t.r.art : 'une chambre') + (t.n ? ' du ' + D.dayFull(S.a) + ' au ' + D.dayFull(S.b) + ' (' + D.plural(t.n, 'nuit', 'nuits') + ')' : '') + ', pour ' + guestTxt() + '.');
    if (t.picked.length) L.push('Options : ' + t.picked.map(function (p) { return p.o.short; }).join(', ') + '.');
    if (t.r && t.n) L.push('Total estimé sur votre site : ' + fmt(t.tot) + '.');
    if (val('company')) L.push('Merci d’établir la facture au nom de ' + val('company') + '.');
    if (val('note')) L.push(val('note'));
    L.push('', 'Merci de me confirmer la disponibilité.', val('name') || 'Votre nom');
    if (val('email')) L.push(val('email'));
    return L.join('\n');
  }

  function paintRooms() {
    var g = guests();
    $$('.rp', form).forEach(function (lab) {
      var inp = $('input', lab), r = byId(ROOMS, inp.value), full = r.cap < g;
      lab.classList.toggle('is-full', full);
      inp.disabled = full;
      $('.rp-full', lab).textContent = 'Trop petite pour ' + g + ' personnes (' + r.cap + ' au plus)';
      if (full && S.room === r.id) S.room = null;
      inp.checked = S.room === r.id;
    });
    var big = ROOMS.reduce(function (m, r) { return Math.max(m, r.cap); }, 0);
    var hint = $('[data-room-hint]', form);
    if (hint) hint.hidden = g <= big;
  }
  function paintSteppers() {
    $$('[data-stepper]').forEach(function (sp) {
      var k = sp.getAttribute('data-stepper'), min = +sp.getAttribute('data-min'), max = +sp.getAttribute('data-max');
      $('output', sp).textContent = S[k];
      $('[data-d="-1"]', sp).disabled = S[k] <= min;
      $('[data-d="1"]', sp).disabled = S[k] >= max;
    });
  }
  function paintSum(t) {
    var sum = $('[data-sum]', form);
    if (!sum) return;
    $('[data-sum-room-l]', sum).textContent = t.r ? t.r.name + (t.n ? ', ' + D.plural(t.n, 'nuit', 'nuits') : '') : 'Chambre';
    $('[data-sum-room]', sum).textContent = t.r && t.n ? fmt(t.room) : t.r ? 'choisissez les dates' : 'à choisir';
    var lr = $('[data-sum-long]', sum);
    lr.hidden = !t.long;
    if (t.long) lr.textContent = 'Tarif long séjour : ' + partsTxt(t.parts);
    $('[data-sum-opt-row]', sum).hidden = !t.picked.length;
    $('[data-sum-opt]', sum).textContent = fmt(t.opt);
    $('[data-sum-tot]', sum).textContent = t.r && t.n ? fmt(t.tot) : '…';
    $$('[data-opt-px]', form).forEach(function (el) {
      var o = byId(OPTS, el.getAttribute('data-opt-px'));
      var c = t.n ? optCost(o, t.n) : 0;
      el.textContent = o.price === 0 ? 'offert' : t.n ? '+' + fmtS(c) : '';
    });
  }
  function paintBookbar() {
    $$('[data-bb-a]').forEach(function (el) { el.textContent = S.a ? D.cap(D.dayShort(S.a)) : 'Choisir'; });
    $$('[data-bb-b]').forEach(function (el) { el.textContent = S.b ? D.cap(D.dayShort(S.b)) : 'Choisir'; });
    $$('[data-bb-g]').forEach(function (el) { el.textContent = guestTxt(); });
  }
  function paintChan() {
    $$('[data-chan-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-chan-pane') !== S.chan; });
    $$('[data-if-mail]', form).forEach(function (f) { f.hidden = S.chan !== 'mail'; });
    var btn = $('[data-send]', form);
    btn.className = 'btn btn-block send ' + (S.chan === 'wa' ? 'btn-wa' : 'btn-mail');
    btn.innerHTML = ico(S.chan === 'wa' ? 'wa' : 'mail') + '<span>' + (S.chan === 'wa' ? 'Envoyer la demande sur WhatsApp' : 'Envoyer la demande par e-mail') + '</span>';
    var note = $('[data-send-note]', form);
    if (note) note.textContent = 'Démo : rien n’est envoyé. Le téléphone montre ' + (S.chan === 'wa' ? 'le message WhatsApp' : 'l’e-mail') + ' que reçoit l’hôtel.';
    $$('input[name="chan"]', form).forEach(function (i) { i.checked = i.value === S.chan; });
  }
  function refresh() {
    paintSteppers();
    if (form) {
      paintRooms();
      $$('input[name="opt"]', form).forEach(function (i) { i.checked = !!S.opts[i.value]; });
    }
    var t = totals();
    if (form) {
      paintSum(t);
      if (phone && !phone.busy) phone.setDraft(waText(t));
      if (mail && !mail.busy) mail.setDraft(mailSubject(t), mailText(t));
    }
    paintBookbar();
    if (cal && (cal.sel.a !== S.a || cal.sel.b !== S.b)) cal.set(S.a, S.b, true);
  }

  function openBook(part, chan) {
    if (!sheet) return;
    if (chan && chan !== S.chan) { S.chan = chan; cancelSims(); paintChan(); }
    refresh();
    D.openSheet(sheet);
    var target = part && $('#bk-' + part, sheet);
    setTimeout(function () {
      if (target && part !== 'dates') target.scrollIntoView({ block: 'start' });
      else sheet.scrollTop = 0;
      var f = target && $('button:not(:disabled), input:not(:disabled)', target);
      if (f) f.focus({ preventScroll: true });
    }, 60);
  }
  function cancelSims() { if (phone) phone.cancel(); if (mail) mail.cancel(); }

  if (sheet && form) {
    var wp = $('[data-chan-pane="wa"] .phone', sheet), mp = $('[data-chan-pane="mail"] .phone', sheet);
    if (wp) phone = new D.Phone(wp);
    if (mp) mail = new D.MailPhone(mp);
    var calEl = $('[data-cal]', form);
    cal = new D.Calendar(calEl, {
      mode: 'range', months: 7,
      onChange: function (sel) { S.a = sel.a; S.b = sel.b; $('#bk-dates').classList.remove('is-bad'); refresh(); }
    });
    cal.set(S.a, S.b, true);
    $$('input[name="room"]', form).forEach(function (i) {
      i.addEventListener('change', function () { S.room = i.value; $('#bk-room').classList.remove('is-bad'); refresh(); });
    });
    $$('input[name="opt"]', form).forEach(function (i) {
      i.addEventListener('change', function () { S.opts[i.value] = i.checked; refresh(); });
    });
    $$('input[name="chan"]', form).forEach(function (i) {
      i.addEventListener('change', function () { if (i.checked) { S.chan = i.value; cancelSims(); paintChan(); refresh(); } });
    });
    form.addEventListener('input', function (e) {
      if (e.target.name === 'name' || e.target.name === 'email' || e.target.name === 'note' || e.target.name === 'company') {
        var f = e.target.closest('.field'); if (f) f.classList.remove('is-bad');
        refresh();
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = totals(), first = null;
      var mark = function (cond, el) { el.classList.toggle('is-bad', !!cond); if (cond && !first) first = el; };
      mark(!t.n, $('#bk-dates'));
      mark(!t.r, $('#bk-room'));
      mark(!val('name'), form.elements.name.closest('.field'));
      if (S.chan === 'mail') mark(!D.mailOk(val('email')), form.elements.email.closest('.field'));
      if (first) {
        first.scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'center' });
        var f = $('input:not([type="hidden"]):not(:disabled), button', first); if (f) f.focus({ preventScroll: true });
        return;
      }
      var nm = val('name'), r = t.r;
      var o = {
        prenom: D.firstName(nm), nom: nm, chambre: D.cap(r.art), du: dLong(S.a), au: dLong(S.b), total: fmt(t.tot),
        salut: D.greet(), nuits: D.plural(t.n, 'nuit', 'nuits')
      };
      var side = $('.sheet-side', sheet);
      if (window.innerWidth < 900 && side) setTimeout(function () { side.scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'start' }); }, 80);
      var run;
      if (S.chan === 'wa') {
        run = phone.run({ text: waText(t), client: nm, notifTitle: nm, notifText: r.name + ', ' + o.nuits + ', ' + fmt(t.tot), reply: D.fill(C.replyWa, o) });
      } else {
        run = mail.run({
          subject: mailSubject(t), text: mailText(t), from: nm, fromShort: nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(),
          notifTitle: nm, notifText: mailSubject(t), reply: D.fill(C.replyMail, o), replyFrom: 'Votre réponse', hue: 150
        });
      }
      run.then(function (done) {
        if (!done || !sheet.open) return;
        sheet.classList.add('has-pop');
        D.showPop(S.chan === 'wa' ? 'book' : 'mail', sheet);
        D.liftAbovePop($('[data-chan-pane="' + S.chan + '"] .phone', sheet), sheet);
      });
    });
    paintChan();
  }
  $$('[data-stepper]').forEach(function (sp) {
    var k = sp.getAttribute('data-stepper'), min = +sp.getAttribute('data-min'), max = +sp.getAttribute('data-max');
    $$('[data-d]', sp).forEach(function (b) {
      b.addEventListener('click', function () { S[k] = Math.max(min, Math.min(max, S[k] + +b.getAttribute('data-d'))); refresh(); });
    });
  });

  /* ---------- Portes d'entrée vers la réservation ---------- */
  $$('[data-bookbar]').forEach(function (bb) {
    bb.addEventListener('submit', function (e) { e.preventDefault(); openBook('room'); });
    $$('[data-bb-open]', bb).forEach(function (b) { b.addEventListener('click', function () { openBook(b.getAttribute('data-bb-open')); }); });
  });
  $$('[data-open-book]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); openBook(b.getAttribute('data-open-book') || 'dates', b.getAttribute('data-chan')); });
  });
  function fitRoom(r) {
    if (r.cap < guests()) { S.adults = Math.min(S.adults, r.cap); S.kids = Math.max(0, Math.min(S.kids, r.cap - S.adults)); }
  }
  $$('[data-pick-room]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = byId(ROOMS, b.getAttribute('data-pick-room'));
      fitRoom(r);
      S.room = r.id;
      openBook('dates');
    });
  });

  /* ---------- Galeries des chambres (on glisse, ou les points, ou les flèches) ---------- */
  $$('[data-gal]').forEach(function (g) {
    var track = $('.rg-track', g), figs = $$('figure', track), dots = $$('.rg-dots button', g);
    var prev = $('.rg-prev', g), next = $('.rg-next', g), cur = -1, raf = 0;
    if (figs.length < 2) return;
    function go(i) {
      i = Math.max(0, Math.min(figs.length - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: D.RM ? 'auto' : 'smooth' });
    }
    function paint() {
      raf = 0;
      var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i === cur) return;
      cur = i;
      dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === figs.length - 1;
    }
    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
    paint();
  });

  /* ---------- Les Palmiers : l'heure d'ici et la piscine, en direct ---------- */
  function livePool() {
    var box = $('[data-pool]');
    if (!box || !C.pool) return;
    var t = D.now(), s = sched(C.pool, t), day = t.min >= 6 * 60 && t.min < 19 * 60;
    $('[data-pool-time]', box).textContent = t.hhmm;
    $('[data-pool-greet]', box).textContent = D.greet();
    var txt;
    if (s.open) txt = 'la piscine est ouverte jusqu’à ' + D.hLabel(s.close) + '.';
    else if (s.at != null) txt = 'la piscine rouvre ' + (s.day === 0 ? 'à ' : s.day === 1 ? 'demain à ' : D.DAYS[s.dow] + ' à ') + D.hLabel(s.at) + '.';
    else txt = 'la piscine est fermée.';
    $('[data-pool-txt]', box).textContent = txt;
    var u = $('[data-pool-ico] use', box);
    if (u) u.setAttribute('href', day ? '#i-sun' : '#i-moon');
  }
  livePool();
  setInterval(livePool, 30000);

  /* ---------- Les Palmiers : forfaits qui remplissent la réservation ---------- */
  $$('[data-pack]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = JSON.parse(b.getAttribute('data-pack'));
      var a = defaultDates()[0];
      if (C.defaultStay !== 'weekend') a = D.addDays(today(), 1);
      S.a = a; S.b = D.addDays(a, p.n);
      S.adults = p.ad; S.kids = p.ki || 0; S.room = p.room;
      S.opts = {};
      (p.opts || []).forEach(function (id) { S.opts[id] = true; });
      openBook('dates');
    });
  });

  /* ---------- Le Bon Repos : longs séjours ---------- */
  $$('[data-calc]').forEach(function (box) {
    var range = $('[data-calc-n]', box), out = $('[data-calc-n-out]', box);
    var totEl = $('[data-calc-tot]', box), det = $('[data-calc-detail]', box), save = $('[data-calc-save]', box);
    function room() { var i = $('input[name="calcRoom"]:checked', box); return byId(ROOMS, i ? i.value : ROOMS[0].id); }
    function paint() {
      var r = room(), n = +range.value, sc = stayCost(r, n), plain = r.price * n;
      out.textContent = D.plural(n, 'nuit', 'nuits');
      totEl.textContent = fmt(sc.c);
      det.textContent = sc.parts ? (n > 1 ? 'Soit ' + fmtS(Math.round(sc.c / n)) + ' la nuit · ' : '') + partsTxt(sc.parts) : '';
      save.hidden = plain - sc.c <= 0;
      save.innerHTML = ico('check') + '<span>' + fmtS(plain - sc.c) + ' de moins qu’au prix de la nuit</span>';
      var bars = [['n', r.price], ['w', Math.round(r.w / 7)], ['m', Math.round(r.m / 30)]];
      bars.forEach(function (b) {
        var row = $('[data-cb="' + b[0] + '"]', box);
        if (!row) return;
        $('i', row).style.transform = 'scaleX(' + (b[1] / r.price).toFixed(3) + ')';
        $('b', row).textContent = fmtS(b[1]);
        row.classList.toggle('is-on', !!(sc.parts && sc.parts[b[0]]));
      });
    }
    range.addEventListener('input', paint);
    $$('input[name="calcRoom"]', box).forEach(function (i) { i.addEventListener('change', paint); });
    var go = $('[data-calc-book]', box);
    if (go) go.addEventListener('click', function () {
      var r = room();
      fitRoom(r);
      S.room = r.id;
      S.a = D.addDays(today(), 1);
      S.b = D.addDays(S.a, +range.value);
      openBook('dates');
    });
    paint();
  });

  /* ---------- Le Moabi : salle de séminaire (disposition, participants, plan) ---------- */
  var SEATS = {
    theatre: function () {
      var s = [];
      for (var r = 0; r < 8; r++) for (var c = 0; c < 10; c++) s.push([c < 5 ? 70 + c * 24 : 234 + (c - 5) * 24, 62 + r * 27]);
      return { seats: s, deco: '' };
    },
    classe: function () {
      var s = [], deco = '';
      for (var r = 0; r < 6; r++) {
        var y = 56 + r * 38;
        [55, 235].forEach(function (x0) {
          deco += '<rect class="sp-table" x="' + x0 + '" y="' + y + '" width="110" height="11" rx="2"/>';
          for (var c = 0; c < 4; c++) s.push([x0 + 14 + c * 27.3, y + 22]);
        });
      }
      return { seats: s, deco: deco };
    },
    u: function () {
      var s = [], deco = '<path class="sp-table" d="M88 78h14v158h196V78h14v172H88Z"/>', i;
      for (i = 0; i < 9; i++) s.push([75, 86 + i * 18.5]);
      for (i = 0; i < 10; i++) s.push([110 + i * 20, 264]);
      for (i = 8; i >= 0; i--) s.push([325, 86 + i * 18.5]);
      return { seats: s, deco: deco };
    },
    banquet: function () {
      var s = [], deco = '', T = [[75, 108], [158, 108], [242, 108], [325, 108], [117, 218], [200, 218], [283, 218]];
      T.forEach(function (p) {
        deco += '<circle class="sp-table" cx="' + p[0] + '" cy="' + p[1] + '" r="21"/>';
        for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 - Math.PI / 2; s.push([p[0] + Math.cos(a) * 33, p[1] + Math.sin(a) * 33]); }
      });
      return { seats: s, deco: deco };
    }
  };
  $$('[data-semi]').forEach(function (box) {
    var svg = $('[data-semi-svg]', box), range = $('[data-semi-n]', box), out = $('[data-semi-n-out]', box), capEl = $('[data-semi-cap]', box);
    var leg = $('[data-semi-leg]', box), cfg = C.semi;
    var cur = null, seats = [];
    function lay() { var i = $('input[name="lay"]:checked', box); return byId(cfg.layouts, i ? i.value : cfg.layouts[0].id); }
    function draw(L) {
      var g = SEATS[L.id]();
      seats = g.seats;
      svg.innerHTML = '<rect class="sp-room" x="8" y="8" width="384" height="284" rx="10"/>' +
        '<rect class="sp-screen" x="140" y="16" width="120" height="6" rx="3"/><text class="sp-screen-t" x="200" y="38" text-anchor="middle">Écran</text>' +
        '<path class="sp-door" d="M392 250a26 26 0 0 0-26 26"/>' + g.deco +
        seats.map(function (p) { return '<circle class="sp-seat" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="6"/>'; }).join('');
      cur = L.id;
    }
    function paint() {
      var L = lay(), n = +range.value;
      if (cur !== L.id) draw(L);
      out.textContent = D.plural(n, 'personne', 'personnes');
      var on = Math.min(n, seats.length);
      $$('.sp-seat', svg).forEach(function (c, k) { c.classList.toggle('is-on', k < on); });
      var over = n > L.cap;
      capEl.classList.toggle('is-over', over);
      capEl.textContent = over
        ? 'En ' + L.label + ', la salle reçoit ' + L.cap + ' personnes au plus. Il manque ' + D.plural(n - L.cap, 'place', 'places') + ' : choisissez ' + cfg.layouts.filter(function (x) { return x.cap >= n; }).map(function (x) { return x.name.toLowerCase(); }).join(' ou ') + '.'
        : 'En ' + L.label + ' : ' + L.cap + ' places, ' + D.plural(L.cap - n, 'place libre', 'places libres') + '.';
      if (over && !cfg.layouts.some(function (x) { return x.cap >= n; })) capEl.textContent = 'Au-delà de ' + cfg.max + ' personnes, nous proposons deux salles voisines.';
      if (leg) leg.innerHTML = '<span class="on"><i></i>' + D.plural(on, 'place occupée', 'places occupées') + '</span><span class="off"><i></i>' + D.plural(seats.length - on, 'place libre', 'places libres') + '</span>';
      box.dispatchEvent(new CustomEvent('semi:change', { bubbles: true, detail: { lay: L, n: n } }));
    }
    range.addEventListener('input', paint);
    $$('input[name="lay"]', box).forEach(function (i) { i.addEventListener('change', paint); });
    paint();
  });

  /* ---------- Le Moabi : demande de devis de séminaire par e-mail ---------- */
  $$('[data-semi-form]').forEach(function (f) {
    var cfg = C.semi, mp = $('.phone', f.closest('.semi-form-wrap'));
    var mphone = mp ? new D.MailPhone(mp) : null;
    var st = { lay: cfg.layouts[0], n: 40 };
    var sel = f.elements.sdate;
    // les dix prochains jours ouvrables
    if (sel) {
      var opts = [], d = D.addDays(today(), 7);
      while (opts.length < 10) { if (d.dow > 0 && d.dow < 6) opts.push(d); d = D.addDays(d, 1); }
      sel.innerHTML = opts.map(function (x, i) { return '<option value="' + i + '">' + D.cap(D.dayFull(x)) + '</option>'; }).join('');
      sel._dates = opts;
    }
    var v = function (n) { return D.fieldVal(f, n); };
    function est() {
      var days = +v('days') || 1, formula = v('formula'), eq = 0;
      $$('input[name="eq"]:checked', f).forEach(function (i) { eq += +i.getAttribute('data-price') || 0; });
      var base = formula === 'etude' ? cfg.perPerson * st.n * days : cfg.roomDay * days;
      return { days: days, formula: formula, tot: base + eq * days };
    }
    function subject() { var dt = sel ? sel._dates[+sel.value] : null; return 'Devis séminaire : ' + D.plural(st.n, 'personne', 'personnes') + (dt ? ', ' + D.dayFull(dt) : ''); }
    function text() {
      var e = est(), dt = sel ? sel._dates[+sel.value] : null;
      var eqs = $$('input[name="eq"]:checked', f).map(function (i) { return i.getAttribute('data-short'); });
      var L = ['Bonjour,', ''];
      L.push('Nous organisons un séminaire pour ' + D.plural(st.n, 'personne', 'personnes') + (dt ? ' le ' + D.dayFull(dt) : '') + ' (' + (e.days === 1 ? 'une journée' : D.plural(e.days, 'jour', 'jours')) + ').');
      L.push('Disposition souhaitée : ' + st.lay.label + '.');
      L.push('Formule : ' + (e.formula === 'etude' ? cfg.etudeTxt : cfg.salleTxt) + '.');
      if (eqs.length) L.push('Équipement : ' + eqs.join(', ') + '.');
      L.push('Estimation affichée sur votre site : ' + fmt(e.tot) + '.');
      L.push('', 'Merci de nous envoyer un devis' + (v('company') ? ' au nom de ' + v('company') : '') + '.', v('name') || 'Votre nom');
      if (v('email')) L.push(v('email'));
      return L.join('\n');
    }
    function paint() {
      var e = est();
      var out = $('[data-semi-est]', f);
      if (out) out.textContent = fmt(e.tot);
      var nOut = $('[data-semi-sum-n]', f);
      if (nOut) nOut.textContent = D.plural(st.n, 'personne', 'personnes') + ', ' + st.lay.label;
      if (mphone && !mphone.busy) mphone.setDraft(subject(), text());
    }
    document.addEventListener('semi:change', function (e) { st = e.detail; paint(); });
    f.addEventListener('input', paint);
    f.addEventListener('change', paint);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      var mark = function (cond, name) { var fl = f.elements[name].closest('.field'); fl.classList.toggle('is-bad', !!cond); if (cond && !first) first = fl; };
      mark(!v('company'), 'company');
      mark(!v('name'), 'name');
      mark(!D.mailOk(v('email')), 'email');
      if (first) { first.scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'center' }); $('input', first).focus({ preventScroll: true }); return; }
      if (st.n > st.lay.cap) {
        var cap = $('[data-semi-cap]');
        if (cap) { cap.scrollIntoView({ behavior: D.RM ? 'auto' : 'smooth', block: 'center' }); D.restart(cap, 'is-tap'); }
        return;
      }
      var dt = sel ? sel._dates[+sel.value] : null, nm = v('name');
      if (window.innerWidth < 900 && mp) setTimeout(function () { D.scrollTo(mp.closest('.phone-wrap'), 'start'); }, 60);
      mphone.run({
        subject: subject(), text: text(), from: v('company') || nm, fromShort: (v('company') || nm).slice(0, 2).toUpperCase(),
        notifTitle: v('company') || nm, notifText: subject(),
        reply: D.fill(cfg.reply, { nom: nm, date: dt ? D.dayFull(dt) : 'la date choisie', dispo: st.lay.label, societe: v('company') }),
        replyFrom: 'Votre réponse', hue: 25
      }).then(function (done) {
        if (!done) return;
        D.showPop('semi');
        D.liftAbovePop(mp);
      });
    });
    paint();
  });

  /* ---------- Scène : réserver en trois gestes ---------- */
  var stageSec = $('[data-stage]');
  if (stageSec && C.stage) {
    var SG = C.stage, room0 = byId(ROOMS, SG.room), opt0 = byId(OPTS, SG.opt);
    var grid = $('[data-spc-grid]', stageSec), cells = [], A = null, B = null;
    var t0 = D.now(), ny = t0.m === 12 ? t0.y + 1 : t0.y, nm0 = t0.m === 12 ? 1 : t0.m + 1;
    var first = D.mk(ny, nm0, 1), lead = (first.dow + 6) % 7, ndays = new Date(Date.UTC(ny, nm0, 0)).getUTCDate();
    var html = '';
    for (var i = 0; i < lead; i++) html += '<span class="off"></span>';
    for (var d = 1; d <= ndays; d++) html += '<span data-d="' + d + '">' + d + '</span>';
    grid.innerHTML = html;
    cells = $$('[data-d]', grid);
    var fri = 8; while (D.mk(ny, nm0, fri).dow !== 5) fri++;
    A = D.mk(ny, nm0, fri); B = D.addDays(A, 2);
    $('[data-spc-month]', stageSec).textContent = D.MONTHS[nm0 - 1] + ' ' + ny;
    var n0 = 2, roomTot = room0.price * n0, optTot = opt0 ? opt0.price * (SG.adults || 2) * n0 : 0, tot0 = roomTot + optTot;
    var datesTxt = 'Du ' + D.dayShort(A) + ' au ' + D.dayShort(B) + ' (2 nuits)';
    var msgEl = $('[data-sp-msg] p', stageSec), repEl = $('[data-sp-reply] p', stageSec);
    msgEl.innerHTML = D.bubbleHTML(['*' + (C.waTitle || 'Réservation') + ' · ' + C.name + '*', room0.name, datesTxt, D.plural(SG.adults || 2, 'adulte', 'adultes'), opt0 ? 'Options : ' + opt0.short : '', '*Total estimé : ' + fmt(tot0) + '*', '👤 ' + SG.client].filter(Boolean).join('\n'));
    repEl.innerHTML = D.bubbleHTML(D.fill(C.replyWa, { salut: 'Bonjour', prenom: SG.client.split(' ')[0], chambre: D.cap(room0.art), du: dLong(A), au: dLong(B), total: fmt(tot0), nuits: '2 nuits' }));
    $$('[data-spr-dates]', stageSec).forEach(function (el) { el.textContent = D.cap(D.dayShort(A)) + ' → ' + D.dayShort(B); });
    var pt = $('[data-stp-t]', stageSec); if (pt) pt.textContent = fmt(tot0);
    var cA = cells[A.d - 1], cB = cells[B.d - 1];
    var selEl = $('[data-spc-sel]', stageSec), nEl = $('[data-spc-n]', stageSec), go = $('[data-spc-go]', stageSec);
    var rowEl = $('[data-spr="' + SG.room + '"]', stageSec), optEl = $('[data-spr-opt]', stageSec), totEl = $('[data-spr-tot]', stageSec), send = $('[data-spr-send]', stageSec);
    var msg = $('[data-sp-msg]', stageSec), rep = $('[data-sp-reply]', stageSec), typing = $('.sp-wa .ph-typing', stageSec), pop = $('.st-pop', stageSec);
    var reset = function (api) {
      api.clearSteps(); api.hideFinger(); api.setView(0, true);
      cells.forEach(function (c) { c.classList.remove('a', 'b', 'in'); });
      selEl.textContent = 'Choisissez l’arrivée'; nEl.textContent = '';
      $$('.spr-row', stageSec).forEach(function (r) { r.classList.remove('on'); });
      optEl.classList.remove('on'); totEl.textContent = '…';
      msg.classList.remove('is-on'); rep.classList.remove('is-on'); typing.classList.remove('is-on'); pop.classList.remove('is-on');
    };
    var play = async function (api) {
      api.setStep(0, 4300);
      await api.sleep(350);
      await api.press(cA); cA.classList.add('a');
      selEl.textContent = 'Arrivée ' + D.dayShort(A);
      await api.sleep(320);
      await api.press(cB); cB.classList.add('b');
      cells.slice(A.d, B.d - 1).forEach(function (c) { c.classList.add('in'); });
      selEl.textContent = D.cap(D.dayShort(A)) + ' → ' + D.dayShort(B); nEl.textContent = '2 nuits';
      await api.sleep(650);
      await api.press(go); api.setView(1);
      await api.sleep(750);
      api.setStep(1, 4600);
      await api.press(rowEl); rowEl.classList.add('on');
      api.countTo(totEl, 0, roomTot, 700, fmtS);
      await api.sleep(600);
      if (opt0) { await api.press(optEl); optEl.classList.add('on'); api.countTo(totEl, roomTot, tot0, 700, fmtS); await api.sleep(700); }
      await api.press(send); api.setView(2); api.hideFinger();
      await api.sleep(700);
      api.setStep(2, 4200);
      msg.classList.add('is-on');
      await api.sleep(900);
      typing.classList.add('is-on');
      await api.sleep(1500);
      typing.classList.remove('is-on'); rep.classList.add('is-on');
      await api.sleep(500);
      pop.classList.add('is-on');
      await api.sleep(2600);
    };
    D.Stage(stageSec, { reset: reset, play: play, pause: 2400 });
  }

  refresh();
})();
