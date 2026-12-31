/* Démos SIPA Tech (hôtels, entreprises) : outils communs.
   - heure de Douala, statut d'ouverture en direct ;
   - téléphones simulés : WhatsApp (Phone) et e-mail (MailPhone) ; rien n'est envoyé ;
   - appel simulé (aucun appel n'est passé), carte de conversion, liens « Je veux ce site » ;
   - calendrier (séjour ou rendez-vous), diaporama du héros, scène « téléphone qui se sert du site tout seul »,
     plan d'accès avec trajet, en-tête, menu mobile, rideau entre ambiances.
   La configuration de la page est dans <script type="application/json" id="demo-config">. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cfgEl = document.getElementById('demo-config');
  var C = cfgEl ? JSON.parse(cfgEl.textContent) : {};
  var root = document.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IO = 'IntersectionObserver' in window;
  var LIVE = !RM && IO;
  var STOP = {};
  var nf = new Intl.NumberFormat('fr-FR');
  var fmt = function (n) { return nf.format(n) + ' FCFA'; };
  var fmtS = function (n) { return nf.format(n) + ' F'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 150) : ms); }); };
  var lock = function (on) { document.dispatchEvent(new CustomEvent('demo:lock', { detail: on })); };
  var DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var DAYS_S = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var MONTHS_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var ICO = function (n) { return '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var TICKS = '<svg class="ticks" viewBox="0 0 16 11" aria-hidden="true"><path fill="currentColor" d="M11.07.65 5.38 7.33 2.98 5.1 2 6.13l3.43 3.21L12.12 1.6zM14.6.65 8.9 7.33l-.6-.56-.96 1.03 1.62 1.54L15.64 1.6z"/></svg>';

  var Demo = window.Demo = {
    C: C, RM: RM, LIVE: LIVE, STOP: STOP, $: $, $$: $$, fmt: fmt, fmtS: fmtS, esc: esc, wait: wait, lock: lock, ICO: ico,
    DAYS: DAYS, DAYS_S: DAYS_S, MONTHS: MONTHS, MONTHS_S: MONTHS_S,
    scrollTo: function (el, block) { el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: block || 'start' }); },
    scrollToY: function (y) { window.scrollTo({ top: Math.max(0, y), behavior: RM ? 'auto' : 'smooth' }); }
  };
  function ico(n) { return ICO(n); }

  /* ---------- Heure de Douala ---------- */
  var dtf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Douala', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
  function now() {
    var p = {};
    dtf.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
    var h = +p.hour % 24;
    return { y: +p.year, m: +p.month, d: +p.day, dow: wd, min: h * 60 + +p.minute, hhmm: (h < 10 ? '0' : '') + h + ':' + p.minute };
  }
  function mk(y, m, d) { var t = new Date(Date.UTC(y, m - 1, d)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() }; }
  function addDays(t, n) { return mk(t.y, t.m, t.d + n); }
  function key(t) { return t ? t.y * 10000 + t.m * 100 + t.d : 0; }
  function diffDays(a, b) { return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5); }
  function hLabel(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''); }
  function hLabel2(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return h + ' h ' + (m < 10 ? '0' : '') + m; }
  function dayFull(d) { return DAYS[d.dow] + ' ' + (d.d === 1 ? '1er' : d.d) + ' ' + MONTHS[d.m - 1]; }
  function dayShort(d) { return DAYS_S[d.dow] + ' ' + (d.d === 1 ? '1er' : d.d) + ' ' + MONTHS_S[d.m - 1]; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function greet() { var m = now().min; return m >= 4 * 60 && m < 18 * 60 ? 'Bonjour' : 'Bonsoir'; }
  function firstName(n) { return (n || '').trim().split(/\s+/)[0] || ''; }
  function phoneOk(v) { return /^(\+?237)?[62]\d{8}$/.test(String(v).replace(/[\s.\-]/g, '')); }
  function mailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()); }
  function fill(tpl, o) { return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  function fieldVal(f, name) {
    if (!f) return '';
    var el = f.elements[name];
    if (!el) return '';
    if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ''; }
    if (el.type === 'checkbox') return el.checked ? el.value : '';
    return (el.value || '').trim();
  }
  function markBad(f, name, bad) {
    var el = f.elements[name];
    var host = el && (el.closest ? el.closest('.field') : el[0] && el[0].closest('.field'));
    if (host) host.classList.toggle('is-bad', !!bad);
    return !bad;
  }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }

  /* ---------- Statut d'ouverture (réception, bureaux) ---------- */
  var H = C.hours || null;
  function ranges(dow) { return (H && H[dow]) || []; }
  function allDay() { if (!H) return false; for (var d = 0; d < 7; d++) { var r = ranges(d); if (!(r.length && r[0][0] <= 0 && r[0][1] >= 1440)) return false; } return true; }
  function openState(t) {
    var i, r, today = ranges(t.dow);
    for (i = 0; i < today.length; i++) { r = today[i]; if (t.min >= r[0] && t.min < r[1]) return { open: true, close: r[1] }; }
    for (var k = 0; k < 8; k++) {
      var dow = (t.dow + k) % 7, rs = ranges(dow);
      for (i = 0; i < rs.length; i++) {
        if (k === 0 && rs[i][0] <= t.min) continue;
        return { open: false, day: k, dow: dow, at: rs[i][0] };
      }
    }
    return { open: false };
  }
  function statusText(s) {
    if (allDay()) return C.status24 || 'Ouvert 24 h/24';
    if (s.open) return (C.statusOpen || 'Ouvert') + ' jusqu’à ' + hLabel(s.close);
    if (s.at == null) return 'Fermé';
    var when = s.day === 0 ? 'aujourd’hui' : s.day === 1 ? 'demain' : DAYS[s.dow];
    return (C.statusClosed || 'Fermé') + ', ouvre ' + when + ' à ' + hLabel(s.at);
  }
  function paintStatus() {
    if (!H) return null;
    var t = now(), s = allDay() ? { open: true } : openState(t);
    $$('[data-status]').forEach(function (el) {
      el.textContent = el.getAttribute('data-status') === 'short' ? (s.open ? 'Ouvert' : 'Fermé') : statusText(s);
      el.classList.toggle('is-open', !!s.open);
      el.classList.toggle('is-closed', !s.open);
    });
    $$('[data-hours] [data-day]').forEach(function (row) {
      var on = +row.getAttribute('data-day') === t.dow;
      row.classList.toggle('is-today', on);
      if (on) row.setAttribute('aria-current', 'date'); else row.removeAttribute('aria-current');
    });
    return s;
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- Heure affichée sur les téléphones ---------- */
  function clocks() { var t = now().hhmm; $$('[data-clock]').forEach(function (el) { if (el.textContent !== t) el.textContent = t; }); }
  clocks();
  setInterval(clocks, 15000);

  // cb(true) quand el entre à l'écran, cb(false) quand il en sort
  function watch(el, cb, margin) {
    if (!IO) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[es.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }
  var onVis = [];
  document.addEventListener('visibilitychange', function () { onVis.forEach(function (f) { f(); }); });
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  if (LIVE) $$('.sec-bg').forEach(function (bg) { watch(bg, function (on) { bg.classList.toggle('is-vis', on); }); });

  function bubbleHTML(text) { return esc(text).replace(/\*([^*\n]+)\*/g, '<b>$1</b>'); }

  /* ---------- Téléphone WhatsApp : brouillon du client, puis ce que reçoit l'établissement ---------- */
  function Phone(rootEl) {
    this.root = rootEl;
    this.front = $('.ph-front', rootEl);
    this.back = $('.ph-back', rootEl);
    this.draft = $('[data-draft]', this.front);
    this.busy = false; this.done = false; this.gen = 0; this.lines = [];
  }
  Phone.prototype.setDraft = function (text) {
    if (this.busy) return;
    if (this.done) this.reset();
    var prev = this.lines, lines = String(text).split('\n');
    $('p', this.draft).innerHTML = lines.map(function (l) {
      return '<span class="ln' + (prev.length && prev.indexOf(l) < 0 ? ' ln-new' : '') + '">' + bubbleHTML(l) + '</span>';
    }).join('\n');
    this.lines = lines;
  };
  Phone.prototype.cancel = function () { this.gen++; this.busy = false; this.reset(); };
  Phone.prototype.reset = function () {
    this.done = false;
    this.root.classList.remove('is-flipped');
    this.draft.classList.add('is-draft');
    this.draft.classList.remove('is-read', 'pop-in', 'is-typing');
    $$('.sim', this.root).forEach(function (n) { n.remove(); });
    $('.t', this.draft).innerHTML = '';
    var notif = $('.ph-notif', this.root); if (notif) notif.classList.remove('is-on');
    var typing = $('.ph-typing', this.back); if (typing) typing.classList.remove('is-on');
  };
  // o : { text, client, notifTitle, notifText, reply } ; rend true à la fin, false si arrêté
  Phone.prototype.run = function (o) {
    var self = this;
    if (self.busy) return Promise.resolve(false);
    self.busy = true;
    var gen = ++self.gen;
    var alive = function () { if (gen !== self.gen) throw STOP; };
    var t = now().hhmm, dr = self.draft;
    $('p', dr).innerHTML = bubbleHTML(o.text);
    dr.classList.remove('is-draft', 'is-typing');
    dr.classList.add('pop-in');
    $('.t', dr).innerHTML = t + ' ' + TICKS;
    var bt = $('.ph-thread', self.back);
    var who = $('[data-ph-who]', self.back); if (who) who.textContent = o.client;
    var av = $('.ph-bar .ph-av', self.back); if (av) av.textContent = (o.client || '?').charAt(0).toUpperCase();
    var notif = $('.ph-notif', self.root), typing = $('.ph-typing', bt);
    return wait(800).then(function () {
      alive(); dr.classList.add('is-read'); return wait(700);
    }).then(function () {
      alive();
      var inc = document.createElement('div');
      inc.className = 'bub in sim';
      inc.innerHTML = '<p>' + bubbleHTML(o.text) + '</p><span class="t">' + t + '</span>';
      bt.insertBefore(inc, typing);
      if (notif) { $('[data-n-title]', notif).textContent = o.notifTitle; $('[data-n-text]', notif).textContent = o.notifText; }
      self.root.classList.add('is-flipped');
      return wait(950);
    }).then(function () {
      alive(); if (notif) notif.classList.add('is-on'); return wait(2200);
    }).then(function () {
      alive(); if (notif) notif.classList.remove('is-on');
      bt.appendChild(typing); typing.classList.add('is-on');
      return wait(1500);
    }).then(function () {
      alive(); typing.classList.remove('is-on');
      var rep = document.createElement('div');
      rep.className = 'bub out is-read pop-in sim';
      rep.innerHTML = '<p>' + bubbleHTML(o.reply) + '</p><span class="t">' + now().hhmm + ' ' + TICKS + '</span>';
      bt.insertBefore(rep, typing);
      return wait(1400);
    }).then(function () {
      alive(); self.busy = false; self.done = true; return true;
    }, function (e) {
      if (e === STOP) return false;
      self.busy = false; throw e;
    });
  };

  /* ---------- Téléphone e-mail : le client écrit, l'établissement reçoit et répond ---------- */
  function MailPhone(rootEl) {
    this.root = rootEl;
    this.body = $('[data-mc-body]', rootEl);
    this.subj = $('[data-mc-subj]', rootEl);
    this.rows = $('[data-ml-rows]', rootEl);
    this.open = $('[data-ml-open]', rootEl);
    this.busy = false; this.done = false; this.gen = 0; this.lines = [];
  }
  MailPhone.prototype.setDraft = function (subject, text) {
    if (this.busy) return;
    if (this.done) this.reset();
    if (this.subj) this.subj.textContent = subject;
    var prev = this.lines, lines = String(text).split('\n');
    this.body.innerHTML = lines.map(function (l) {
      return '<span class="ln' + (prev.length && prev.indexOf(l) < 0 ? ' ln-new' : '') + '">' + bubbleHTML(l) + '</span>';
    }).join('\n');
    this.lines = lines;
  };
  MailPhone.prototype.cancel = function () { this.gen++; this.busy = false; this.reset(); };
  MailPhone.prototype.reset = function () {
    this.done = false;
    this.root.classList.remove('is-flipped');
    $$('.sim', this.root).forEach(function (n) { n.remove(); });
    if (this.open) { this.open.classList.remove('is-on'); var r = $('[data-mo-reply]', this.open); if (r) r.classList.remove('is-on'); }
    var notif = $('.ph-notif', this.root); if (notif) notif.classList.remove('is-on');
    var send = $('.mc-send', this.root); if (send) send.classList.remove('is-tap');
  };
  // o : { subject, text, from, fromShort, notifTitle, notifText, reply, replyFrom }
  MailPhone.prototype.run = function (o) {
    var self = this;
    if (self.busy) return Promise.resolve(false);
    self.busy = true;
    var gen = ++self.gen;
    var alive = function () { if (gen !== self.gen) throw STOP; };
    var notif = $('.ph-notif', self.root), send = $('.mc-send', self.root);
    if (send) restart(send, 'is-tap');
    return wait(650).then(function () {
      alive();
      if (notif) { $('[data-n-title]', notif).textContent = o.notifTitle; $('[data-n-text]', notif).textContent = o.notifText; }
      self.root.classList.add('is-flipped');
      return wait(950);
    }).then(function () {
      alive(); if (notif) notif.classList.add('is-on'); return wait(1500);
    }).then(function () {
      alive(); if (notif) notif.classList.remove('is-on');
      var row = document.createElement('div');
      row.className = 'ml-row is-new pop-in sim';
      row.innerHTML = '<span class="ml-av" style="--h:' + (o.hue || 150) + '">' + esc(o.fromShort || '?') + '</span><span><b>' + esc(o.from) + '</b><span>' + esc(o.subject) + '</span></span><time>' + now().hhmm + '</time>';
      self.rows.insertBefore(row, self.rows.firstChild);
      return wait(1300);
    }).then(function () {
      alive();
      if (self.open) {
        $('[data-mo-subj]', self.open).textContent = o.subject;
        $('[data-mo-from]', self.open).textContent = o.from + ', à ' + now().hhmm;
        $('[data-mo-body]', self.open).innerHTML = bubbleHTML(o.text);
        self.open.classList.add('is-on');
      }
      return wait(1700);
    }).then(function () {
      alive();
      var r = self.open && $('[data-mo-reply]', self.open);
      if (r) { $('span', r).innerHTML = bubbleHTML(o.reply); if (o.replyFrom) $('small', r).textContent = o.replyFrom; r.classList.add('is-on'); }
      return wait(1400);
    }).then(function () {
      alive(); self.busy = false; self.done = true; return true;
    }, function (e) {
      if (e === STOP) return false;
      self.busy = false; throw e;
    });
  };

  /* ---------- Liens « Je veux ce site » et carte de conversion ---------- */
  function waLink(msg) { return 'https://wa.me/' + (C.sipa || '237655282559') + '?text=' + encodeURIComponent(msg); }
  $$('[data-lead]').forEach(function (a) { a.href = waLink(a.getAttribute('data-lead') || C.leadMsg || 'Bonjour SIPA, je veux un site.'); a.target = '_blank'; a.rel = 'noopener'; });
  var pop = $('#pop');
  // kind : clé dans C.pops = { titre, texte, test } ; host : boîte de dialogue ouverte (sinon la page)
  function showPop(kind, host) {
    if (!pop) return;
    var P = (C.pops || {})[kind] || {};
    host = host || document.body;
    if (pop.parentNode !== host) { pop.hidden = true; host.appendChild(pop); void pop.offsetWidth; }
    $('[data-pop-title]', pop).textContent = P.title || 'Vos clients pourraient faire pareil.';
    $('[data-pop-text]', pop).textContent = P.text || '';
    var a = $('[data-pop-cta]', pop);
    a.href = waLink((C.leadMsg || '') + (P.test ? ' ' + P.test : ''));
    a.target = '_blank'; a.rel = 'noopener';
    requestAnimationFrame(function () { pop.hidden = false; });
    setTimeout(function () { a.focus({ preventScroll: true }); }, 450);
  }
  function hidePop() { if (pop) pop.hidden = true; }
  if (pop) $('[data-pop-close]', pop).addEventListener('click', hidePop);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop && !pop.hidden) hidePop(); });
  // remet la carte dans la page quand une boîte de dialogue se ferme
  function popHome() { if (pop && pop.parentNode !== document.body) { pop.hidden = true; document.body.appendChild(pop); } }
  /* Sur téléphone, la carte couvre le bas de l'écran : on remonte le téléphone pour garder la réponse lisible. */
  function liftAbovePop(el, scroller) {
    if (!el || window.innerWidth >= 900 || !pop) return;
    setTimeout(function () {
      var room = window.innerHeight - pop.offsetHeight - 28;
      var delta = el.getBoundingClientRect().bottom - room;
      if (delta <= 2) return;
      if (scroller) scroller.scrollBy({ top: delta, behavior: RM ? 'auto' : 'smooth' });
      else Demo.scrollToY(window.scrollY + delta);
    }, 140);
  }

  /* ---------- Appel simulé : aucun appel n'est passé ---------- */
  var callDlg = null, callT = 0;
  function callBox() {
    if (callDlg) return callDlg;
    var d = document.createElement('dialog');
    d.className = 'callsim';
    d.setAttribute('aria-labelledby', 'csName');
    d.innerHTML = '<div class="cs-in"><span class="cs-av" aria-hidden="true"></span><p class="cs-name" id="csName"></p><p class="cs-state" aria-live="polite"></p>' +
      '<p class="cs-msg" hidden></p><div class="cs-actions" hidden><a class="btn btn-wa btn-block" data-cs-lead>' + ico('wa') + '<span></span></a>' +
      '<button type="button" class="btn btn-ghost btn-block" data-cs-close>Fermer</button></div>' +
      '<button type="button" class="cs-hang" data-cs-close aria-label="Raccrocher">' + ico('phone') + '</button></div>';
    document.body.appendChild(d);
    $$('[data-cs-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    d.addEventListener('close', function () { clearInterval(callT); root.classList.remove('has-sheet'); lock(false); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    callDlg = d;
    return d;
  }
  function call(o) {
    var d = callBox();
    o = o || {};
    $('.cs-av', d).textContent = C.initials || '';
    $('.cs-name', d).textContent = o.name || C.callName || C.name;
    var st = $('.cs-state', d), msg = $('.cs-msg', d), act = $('.cs-actions', d);
    msg.hidden = true; act.hidden = true; d.classList.remove('is-done');
    st.textContent = 'Appel en cours…';
    var lead = $('[data-cs-lead]', d);
    lead.href = waLink((C.leadMsg || '') + ' J’ai testé le bouton « Appeler ».');
    lead.target = '_blank'; lead.rel = 'noopener';
    $('span', lead).textContent = C.leadShort || 'Je veux ce site';
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    root.classList.add('has-sheet'); lock(true);
    var s = 0;
    clearInterval(callT);
    callT = setInterval(function () {
      s++;
      if (s < 3) { st.textContent = 'Ça sonne…'; return; }
      clearInterval(callT);
      d.classList.add('is-done');
      st.textContent = 'Démo : aucun appel n’est passé.';
      msg.textContent = C.callText || 'Sur votre site, ce bouton appelle directement votre numéro. Le client n’a rien à chercher ni à recopier.';
      msg.hidden = false; act.hidden = false;
    }, RM ? 400 : 900);
  }
  $$('[data-call]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); call({ name: b.getAttribute('data-call') || '' }); }); });

  /* ---------- Calendrier : un séjour (deux dates) ou un jour ---------- */
  // o : { mode: 'range'|'single', months: 6, minOffset: 0, isOff: function(date) -> true si indisponible, onChange: function(sel) }
  function Calendar(el, o) {
    o = o || {};
    var self = this;
    var t0 = now();
    var min = addDays(t0, o.minOffset || 0);
    var view = { y: min.y, m: min.m };
    var maxM = (o.months || 6) - 1;
    self.sel = { a: null, b: null };
    el.classList.add('cal');
    el.innerHTML = '<div class="cal-head"><button type="button" class="cal-nav" data-cal-prev aria-label="Mois précédent">' + ico('left') + '</button>' +
      '<b aria-live="polite" data-cal-title></b><button type="button" class="cal-nav" data-cal-next aria-label="Mois suivant">' + ico('right') + '</button></div>' +
      '<div class="cal-dow" aria-hidden="true"><span>lun</span><span>mar</span><span>mer</span><span>jeu</span><span>ven</span><span>sam</span><span>dim</span></div>' +
      '<div class="cal-grid" role="group" data-cal-grid></div>' + (o.foot === false ? '' : '<div class="cal-foot" data-cal-foot></div>');
    var grid = $('[data-cal-grid]', el), title = $('[data-cal-title]', el), foot = $('[data-cal-foot]', el);
    var prev = $('[data-cal-prev]', el), next = $('[data-cal-next]', el);
    function monthsFromMin(y, m) { return (y - min.y) * 12 + (m - min.m); }
    function render() {
      title.textContent = MONTHS[view.m - 1] + ' ' + view.y;
      prev.disabled = monthsFromMin(view.y, view.m) <= 0;
      next.disabled = monthsFromMin(view.y, view.m) >= maxM;
      var first = mk(view.y, view.m, 1), lead = (first.dow + 6) % 7;
      var days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
      var a = key(self.sel.a), b = key(self.sel.b), kmin = key(min), ktoday = key(t0);
      var html = [];
      for (var i = 0; i < lead; i++) html.push('<span></span>');
      for (var d = 1; d <= days; d++) {
        var dt = mk(view.y, view.m, d), k = key(dt);
        var off = k < kmin || (o.isOff && o.isOff(dt));
        var cls = [];
        if (k === ktoday) cls.push('is-today');
        if (o.mode === 'range') {
          if (a && k === a) cls.push('is-start');
          if (b && k === b) cls.push('is-end');
          if (a && b && k > a && k < b) cls.push('in-range');
        } else if (a && k === a) cls.push('is-pick');
        var pressed = (a && k === a) || (b && k === b);
        html.push('<button type="button" data-k="' + k + '" class="' + cls.join(' ') + '"' + (off ? ' disabled' : '') +
          ' aria-pressed="' + (pressed ? 'true' : 'false') + '" aria-label="' + cap(dayFull(dt)) + (off && k >= kmin ? ', indisponible' : '') + '"><span>' + d + '</span></button>');
      }
      grid.innerHTML = html.join('');
      paintFoot();
    }
    function paintFoot() {
      if (!foot) return;
      var s = self.sel;
      if (o.mode === 'range') {
        if (s.a && s.b) foot.innerHTML = '<span>' + cap(dayShort(s.a)) + ' → ' + dayShort(s.b) + '</span><b>' + plural(diffDays(s.a, s.b), 'nuit', 'nuits') + '</b>';
        else if (s.a) foot.innerHTML = '<span class="cal-hint">Arrivée le ' + dayShort(s.a) + '. Choisissez le jour du départ.</span>';
        else foot.innerHTML = '<span class="cal-hint">Choisissez le jour d’arrivée.</span>';
      } else {
        foot.innerHTML = s.a ? '<span>' + cap(dayFull(s.a)) + '</span>' : '<span class="cal-hint">Choisissez un jour.</span>';
      }
    }
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-k]');
      if (!btn || btn.disabled) return;
      var k = +btn.getAttribute('data-k');
      var dt = mk(Math.floor(k / 10000), Math.floor(k / 100) % 100, k % 100);
      var s = self.sel;
      if (o.mode === 'range') {
        if (!s.a || (s.a && s.b) || k <= key(s.a)) { s.a = dt; s.b = null; }
        else {
          // une nuit indisponible au milieu du séjour : on recommence depuis ce jour
          var blocked = false;
          for (var x = addDays(s.a, 1); key(x) < k; x = addDays(x, 1)) if (o.isOff && o.isOff(x)) { blocked = true; break; }
          if (blocked) { s.a = dt; s.b = null; } else s.b = dt;
        }
      } else s.a = dt;
      render();
      var again = $('button[data-k="' + k + '"]', grid);
      if (again) again.focus({ preventScroll: true });
      if (o.onChange) o.onChange(self.sel);
    });
    prev.addEventListener('click', function () { if (monthsFromMin(view.y, view.m) > 0) { var t = mk(view.y, view.m - 1, 1); view = { y: t.y, m: t.m }; render(); } });
    next.addEventListener('click', function () { if (monthsFromMin(view.y, view.m) < maxM) { var t = mk(view.y, view.m + 1, 1); view = { y: t.y, m: t.m }; render(); } });
    self.set = function (a, b, silent) {
      self.sel = { a: a, b: b || null };
      if (a) view = { y: a.y, m: a.m };
      render();
      if (!silent && o.onChange) o.onChange(self.sel);
    };
    self.nights = function () { return self.sel.a && self.sel.b ? diffDays(self.sel.a, self.sel.b) : 0; };
    render();
  }

  /* ---------- Diaporama du héros ---------- */
  function slideshow(box) {
    var hero = box.closest('.hero') || document.body;
    var slides = $$('.slide', box), n = slides.length;
    if (n < 2) return;
    var bars = $$('.sl-bar', hero), pauseBtn = $('[data-sl-pause]', hero), capEl = $('[data-sl-cap]', hero);
    var cur = 0, shown = 0, userPaused = false, vis = true, prevT = 0;
    function hydrate(s) {
      if (!s) return;
      $$('[data-srcset]', s).forEach(function (el) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); });
      $$('[data-src]', s).forEach(function (el) { el.setAttribute('src', el.getAttribute('data-src')); el.removeAttribute('data-src'); });
    }
    function ready(s, cb) {
      hydrate(s);
      var im = $('img', s), done = false;
      var go = function () { if (!done) { done = true; cb(); } };
      if (!im || (im.complete && im.naturalWidth)) { go(); return; }
      im.addEventListener('load', go, { once: true });
      im.addEventListener('error', go, { once: true });
      setTimeout(go, 1500);
    }
    function paint() {
      bars.forEach(function (b, k) {
        b.classList.toggle('is-done', k < shown);
        b.classList.toggle('is-on', k === shown);
        if (k === shown) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      if (capEl) capEl.textContent = slides[shown].getAttribute('data-label') || '';
      box.dispatchEvent(new CustomEvent('demo:slide', { bubbles: true, detail: { i: shown, el: slides[shown] } }));
    }
    function show(i) {
      i = (i + n) % n;
      if (i === cur && i === shown) return;
      cur = i;
      ready(slides[i], function () {
        if (cur !== i || i === shown) return;
        var old = shown;
        shown = i;
        slides.forEach(function (s, k) {
          s.classList.toggle('is-on', k === i);
          s.classList.toggle('is-prev', k === old);
          s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
        });
        clearTimeout(prevT);
        prevT = setTimeout(function () { slides[old].classList.remove('is-prev'); }, 1300);
        paint();
        hydrate(slides[(i + 1) % n]);
      });
    }
    function hold() { hero.classList.toggle('sl-hold', userPaused || !vis || document.hidden); }
    slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === 0 ? 'false' : 'true'); });
    paint();
    var first = $('img', slides[0]);
    var pre = function () { hydrate(slides[1]); };
    if (first && first.complete && first.naturalWidth) setTimeout(pre, 400);
    else { if (first) first.addEventListener('load', function () { setTimeout(pre, 400); }, { once: true }); setTimeout(pre, 5000); }
    bars.forEach(function (b, k) {
      b.addEventListener('click', function () { show(k); });
      if (LIVE) $('i', b).addEventListener('animationend', function () { if (b.classList.contains('is-on')) show(shown + 1); });
    });
    if (pauseBtn) {
      if (!LIVE) pauseBtn.hidden = true;
      pauseBtn.addEventListener('click', function () {
        userPaused = !userPaused;
        pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        pauseBtn.setAttribute('aria-label', userPaused ? 'Relancer le diaporama' : 'Mettre le diaporama en pause');
        $('use', pauseBtn).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
        hold();
      });
    }
    var sx = 0, sy = 0, st = 0;
    hero.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; st = Date.now(); }, { passive: true });
    hero.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse') return;
      if (e.target.closest('a, button, input, label, select, h1, p, .bookbar, .sl-nav, .hero-card')) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(shown + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - st < 450) {
        var r = hero.getBoundingClientRect();
        show(shown + (e.clientX - r.left < r.width * .3 ? -1 : 1));
      }
    });
    if (LIVE) {
      hero.classList.add('sl-auto');
      watch(hero, function (on) { vis = on; hold(); });
      onVis.push(hold);
    }
    return { show: show };
  }
  $$('[data-slides]').forEach(slideshow);

  /* ---------- Scène : un téléphone qui se sert du site tout seul ----------
     play(api) est un scénario asynchrone ; il tourne en boucle tant que la scène est à l'écran.
     L'horloge est virtuelle : tout s'arrête net hors écran ou en pause. */
  function Stage(sec, o) {
    var sp = $('.sp', sec);
    if (!sp || !LIVE) return null;
    var scr = $('.sp-scr', sp), views = $('.sp-views', sp), tap = $('.sp-tap', sp);
    var steps = $$('.st-step', sec), ctrl = $('[data-st-ctrl]', sec);
    sec.classList.add('is-live');
    if (ctrl) ctrl.hidden = false;
    var vt = 0, last = 0, raf = 0, timers = [], tweens = [], gen = 0, barAnim = null, userPaused = false, vis = false, started = false;
    function running() { return vis && !userPaused && !document.hidden; }
    function frame(ts) {
      raf = 0;
      if (!running()) { last = 0; return; }
      if (last) vt += Math.min(64, ts - last);
      last = ts;
      var due = timers.filter(function (t) { return t.at <= vt; });
      timers = timers.filter(function (t) { return t.at > vt; });
      due.forEach(function (t) { t.fn(); });
      tweens = tweens.filter(function (tw) { var k = Math.min(1, (vt - tw.t0) / tw.dur); tw.fn(k, 1 - Math.pow(1 - k, 3)); return k < 1; });
      raf = requestAnimationFrame(frame);
    }
    function wake() {
      var on = running();
      sec.classList.toggle('st-hold', !on);
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (barAnim) { if (on) barAnim.play(); else barAnim.pause(); }
    }
    function sleep(ms) { var g = gen; return new Promise(function (res, rej) { timers.push({ at: vt + ms, fn: function () { if (g !== gen) rej(STOP); else res(); } }); }); }
    function tween(dur, fn) { tweens.push({ t0: vt, dur: dur, fn: fn }); }
    function countTo(el, from, to, dur, f) { tween(dur, function (k, e) { el.textContent = f(k >= 1 ? to : Math.round((from + (to - from) * e) / 50) * 50); }); }
    function pos(el) {
      var x = 0, y = 0, node = el;
      while (node && node !== scr && !(node.classList && node.classList.contains('sp-v'))) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
      return { x: x + el.offsetWidth * .62, y: y + el.offsetHeight / 2 };
    }
    function moveFinger(p) { tap.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)'; }
    async function press(el) {
      if (!el) return;
      var p = pos(el);
      if (!tap.classList.contains('is-on')) {
        tap.classList.add('no-anim'); moveFinger({ x: p.x + 46, y: p.y + 70 }); void tap.offsetWidth;
        tap.classList.remove('no-anim'); tap.classList.add('is-on');
        await sleep(60);
      }
      moveFinger(p);
      await sleep(620);
      tap.classList.add('is-down');
      restart(el, 'is-tap');
      await sleep(170);
      tap.classList.remove('is-down');
    }
    async function type(el, text) {
      var f = el.parentNode;
      f.classList.add('is-typing');
      el.textContent = '';
      for (var i = 1; i <= text.length; i++) { el.textContent = text.slice(0, i); await sleep(text.charAt(i - 1) === ' ' ? 85 : 40); }
      f.classList.remove('is-typing');
    }
    function setStep(k, dur) {
      steps.forEach(function (s, i) { s.classList.toggle('is-on', i === k); s.classList.toggle('is-done', i < k); });
      if (barAnim) { barAnim.cancel(); barAnim = null; }
      var bar = steps[k] && $('.st-bar', steps[k]);
      if (bar && bar.animate && dur) {
        barAnim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur, easing: 'linear', fill: 'forwards' });
        if (!running()) barAnim.pause();
      }
    }
    function setView(v, instant) {
      if (instant) views.classList.add('no-anim');
      views.setAttribute('data-view', v);
      scr.setAttribute('data-view', v);
      if (instant) { void views.offsetWidth; views.classList.remove('no-anim'); }
    }
    function hideFinger() { tap.classList.remove('is-on', 'is-down'); }
    function clearSteps() { steps.forEach(function (s) { s.classList.remove('is-on', 'is-done'); }); if (barAnim) { barAnim.cancel(); barAnim = null; } }
    var api = { sec: sec, sp: sp, scr: scr, sleep: sleep, tween: tween, countTo: countTo, press: press, type: type, setStep: setStep, setView: setView, hideFinger: hideFinger, clearSteps: clearSteps, restart: restart };
    async function loop() {
      var g = gen;
      try {
        for (;;) {
          if (o.reset) o.reset(api);
          await sleep(650);
          await o.play(api);
          await sleep(o.pause || 3400);
          if (g !== gen) return;
        }
      } catch (e) { if (e !== STOP) throw e; }
    }
    watch(sec, function (on) {
      vis = on;
      if (on && !started) { started = true; loop(); }
      wake();
    }, '-10% 0px');
    onVis.push(wake);
    if (ctrl) ctrl.addEventListener('click', function () {
      userPaused = !userPaused;
      ctrl.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      $('span', ctrl).textContent = userPaused ? 'Reprendre' : 'Mettre en pause';
      $('use', ctrl).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      wake();
    });
    return api;
  }

  /* ---------- Plan d'accès : le trajet se dessine, la voiture le suit ---------- */
  function amap(box) {
    var spots = $$('.am-spot', box), routes = $$('.am-route', box), nodes = $$('.am-node', box);
    var car = $('.am-car', box), cName = $('[data-am-name]', box), cTime = $('[data-am-time]', box), cHow = $('[data-am-how]', box);
    if (!spots.length) return;
    var home = car ? car.getAttribute('data-home').split(' ').map(Number) : [0, 0];
    var cur = -1, user = false, vis = false, auto = 0, anim = 0;
    function drive(path) {
      if (!car || !path || !path.getTotalLength) return;
      cancelAnimationFrame(anim);
      var L = path.getTotalLength(), t0 = 0, dur = RM ? 1 : 1700;
      function step(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var p = path.getPointAtLength(L * e);
        car.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
        if (k < 1) anim = requestAnimationFrame(step);
      }
      car.setAttribute('transform', 'translate(' + home[0] + ' ' + home[1] + ')');
      anim = requestAnimationFrame(step);
    }
    function pick(i) {
      if (i === cur) return;
      cur = i;
      spots.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      routes.forEach(function (r, k) { r.classList.toggle('is-on', k === i); });
      nodes.forEach(function (n, k) { n.classList.toggle('is-on', k === i); });
      var b = spots[i];
      if (cName) cName.textContent = b.getAttribute('data-name');
      if (cTime) cTime.textContent = b.getAttribute('data-time');
      if (cHow) cHow.textContent = b.getAttribute('data-how') || '';
      drive(routes[i]);
    }
    spots.forEach(function (b, k) { b.addEventListener('click', function () { user = true; clearInterval(auto); pick(k); }); });
    var start = 0;
    spots.forEach(function (b, k) { if (b.getAttribute('aria-pressed') === 'true') start = k; });
    pick(start);
    if (!LIVE) return;
    box.classList.add('is-live');
    function tick() { if (!user && vis && !document.hidden) pick((cur + 1) % spots.length); }
    watch(box, function (on) { vis = on; clearInterval(auto); if (on && !user) auto = setInterval(tick, 4200); });
  }
  $$('[data-amap]').forEach(amap);

  /* ---------- En-tête, menu mobile ---------- */
  var top = $('.top');
  var onScroll = function () { if (top) top.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  var mnav = $('#mnav'), burger = $('[data-burger]');
  function setNav(open) {
    if (!mnav) return;
    mnav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    root.classList.toggle('nav-open', open);
    lock(open);
    if (open) setTimeout(function () { var a = $('nav a', mnav); if (a) a.focus(); }, 250);
    else burger.focus({ preventScroll: true });
  }
  if (burger && mnav) {
    burger.addEventListener('click', function () { setNav(!mnav.classList.contains('is-open')); });
    $$('a, button:not([data-burger])', mnav).forEach(function (a) { a.addEventListener('click', function () { if (mnav.classList.contains('is-open')) setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.classList.contains('is-open')) setNav(false); });
  }

  /* ---------- Changement d'ambiance (rideau) ---------- */
  var veil = $('.veil');
  $$('[data-switch]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (a.getAttribute('aria-current') === 'page') { e.preventDefault(); return; }
      if (RM || !veil || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      veil.style.setProperty('--veil', a.getAttribute('data-veil') || '#0e1530');
      veil.style.setProperty('--veil-font', a.getAttribute('data-font') || 'inherit');
      $('b', veil).textContent = a.getAttribute('data-name') || '';
      veil.className = 'veil is-in';
      try { sessionStorage.setItem('demo-veil', JSON.stringify({ c: a.getAttribute('data-veil'), n: a.getAttribute('data-name'), f: a.getAttribute('data-font') })); } catch (x) { /* navigation privée */ }
      setTimeout(function () { location.href = a.href; }, 620);
    });
  });
  if (veil) {
    var v = null;
    try { v = JSON.parse(sessionStorage.getItem('demo-veil') || 'null'); sessionStorage.removeItem('demo-veil'); } catch (x) { v = null; }
    if (v && !RM) {
      veil.style.setProperty('--veil', v.c || '#0e1530');
      veil.style.setProperty('--veil-font', v.f || 'inherit');
      $('b', veil).textContent = v.n || '';
      veil.className = 'veil is-out';
      root.classList.add('from-veil');
      setTimeout(function () { veil.className = 'veil'; }, 1100);
    }
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted && veil) { veil.className = 'veil'; veil.style.clipPath = ''; } });

  /* ---------- Feuilles (boîtes de dialogue) ---------- */
  function openSheet(d) {
    if (!d) return;
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    root.classList.add('has-sheet');
    lock(true);
  }
  function closeSheet(d) { if (!d) return; if (d.close) d.close(); else { d.removeAttribute('open'); d.dispatchEvent(new Event('close')); } }
  $$('dialog.sheet').forEach(function (d) {
    d.addEventListener('close', function () { root.classList.remove('has-sheet'); lock(false); d.classList.remove('has-pop'); popHome(); });
    d.addEventListener('click', function (e) { if (e.target === d) closeSheet(d); });
    $$('[data-close-sheet]', d).forEach(function (b) { b.addEventListener('click', function () { closeSheet(d); }); });
  });

  Object.assign(Demo, {
    now: now, mk: mk, addDays: addDays, key: key, diffDays: diffDays, hLabel: hLabel, hLabel2: hLabel2, dayFull: dayFull, dayShort: dayShort,
    cap: cap, greet: greet, firstName: firstName, phoneOk: phoneOk, mailOk: mailOk, fill: fill, fieldVal: fieldVal, markBad: markBad, plural: plural,
    openState: openState, Phone: Phone, MailPhone: MailPhone, waLink: waLink, showPop: showPop, hidePop: hidePop, liftAbovePop: liftAbovePop,
    call: call, Calendar: Calendar, Stage: Stage, watch: watch, onVis: onVis, restart: restart, openSheet: openSheet, closeSheet: closeSheet,
    bubbleHTML: bubbleHTML, TICKS: TICKS
  });
  root.classList.add('demo-ready');
})();
