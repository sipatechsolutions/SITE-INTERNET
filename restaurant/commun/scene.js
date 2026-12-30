/* Scènes vivantes des démos restaurant SIPA Tech :
   - l'heure de Douala sur tous les téléphones ;
   - le diaporama du héros (barres de progression, pause, glisser ou toucher pour changer de photo) ;
   - le téléphone qui commande tout seul (section « Commander ») ;
   - le téléphone de réservation qui se remplit seul, jusqu'au premier geste du visiteur ;
   - la carte des quartiers livrés : la moto suit le trajet ;
   - les photos de fond qui bougent doucement, seulement quand elles sont à l'écran.
   Avec « réduire les animations », rien ne bouge tout seul : on montre l'état final. */
(function () {
  'use strict';
  var R = window.Resto;
  if (!R || !R.C) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var IO = 'IntersectionObserver' in window;
  var LIVE = !R.RM && IO;
  var STOP = {};

  // cb(true) quand el entre à l'écran, cb(false) quand il en sort
  function watch(el, cb, margin) {
    if (!IO) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[es.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }
  var onVis = [];
  document.addEventListener('visibilitychange', function () { onVis.forEach(function (f) { f(); }); });
  function easeIO(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function lower1(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* ------------------------------------------------ heure des téléphones */
  function clocks() {
    var t = R.now().hhmm;
    $$('[data-clock]').forEach(function (el) { if (el.textContent !== t) el.textContent = t; });
  }
  clocks();
  setInterval(clocks, 15000);

  /* ------------------------------------------ photos de fond des sections */
  if (LIVE) $$('.sec-bg').forEach(function (bg) { watch(bg, function (on) { bg.classList.toggle('is-vis', on); }); });

  /* ------------------------------------------------- diaporama du héros */
  function slideshow(box) {
    var hero = box.closest('.hero') || document.body;
    var slides = $$('.slide', box);
    var n = slides.length;
    if (n < 2) return;
    var bars = $$('.sl-bar', hero), pauseBtn = $('[data-sl-pause]', hero), chip = $('[data-hero-chip]', hero);
    var cur = 0, shown = 0, userPaused = false, vis = true, prevT = 0;

    // les photos suivantes ne se chargent qu'au moment d'être utiles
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
    function paintBars() {
      bars.forEach(function (b, k) {
        b.classList.toggle('is-done', k < shown);
        b.classList.toggle('is-on', k === shown);
        if (k === shown) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    }
    function paintChip(anim) {
      var s = slides[shown], id = s.getAttribute('data-id');
      chip.classList.toggle('is-gone', !id);
      if (!id) return;
      var name = s.getAttribute('data-name'), price = +s.getAttribute('data-price');
      var nm = $('[data-hc-name]', chip), pr = $('[data-hc-price]', chip), add = $('[data-hc-add]', chip);
      if (anim && LIVE && nm.textContent !== name) restart(chip, 'is-swap');
      nm.textContent = name;
      pr.textContent = R.fmt(price);
      add.setAttribute('data-id', id);
      add.setAttribute('data-name', name);
      add.setAttribute('data-price', price);
      add.setAttribute('aria-label', 'Ajouter ' + name + ' au panier');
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
        paintBars();
        if (chip) paintChip(true);
        hydrate(slides[(i + 1) % n]);
      });
    }
    function hold() { hero.classList.toggle('sl-hold', userPaused || !vis || document.hidden); }

    slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === 0 ? 'false' : 'true'); });
    paintBars();
    if (chip) paintChip(false);
    var first = $('img', slides[0]);
    var pre = function () { hydrate(slides[1]); };
    if (first && first.complete && first.naturalWidth) setTimeout(pre, 400);
    else { if (first) first.addEventListener('load', function () { setTimeout(pre, 400); }, { once: true }); setTimeout(pre, 5000); }

    bars.forEach(function (b, k) {
      b.addEventListener('click', function () { show(k); });
      // la barre se remplit en CSS ; quand elle est pleine, photo suivante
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
    if (chip) $('[data-hc-add]', chip).addEventListener('click', function () {
      var a = this;
      R.add({ id: a.getAttribute('data-id'), name: a.getAttribute('data-name'), price: +a.getAttribute('data-price') }, $('img', slides[shown]), a);
      if (LIVE) restart(chip, 'is-added');
    });
    // au doigt : glisser pour changer de photo, toucher à gauche pour revenir
    var sx = 0, sy = 0, st = 0;
    hero.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; st = Date.now(); }, { passive: true });
    hero.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse') return;
      if (e.target.closest('a, button, input, label, h1, p, .hero-chip, .sl-nav')) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { show(shown + (dx < 0 ? 1 : -1)); return; }
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - st < 450) {
        var r = hero.getBoundingClientRect();
        show(shown + (e.clientX - r.left < r.width * .3 ? -1 : 1));
      }
    });
    if (LIVE) {
      hero.classList.add('sl-auto');
      watch(hero, function (on) { vis = on; hold(); });
      onVis.push(hold);
    }
  }
  $$('[data-slides]').forEach(slideshow);

  /* ------------------------------- scène « commander » : le téléphone seul */
  function stage(sec) {
    var sp = $('.sp', sec);
    if (!sp) return;
    var C = R.C;
    var scr = $('.sp-scr', sp), views = $('.sp-views', sp), tap = $('.sp-tap', sp);
    var rows = $$('.spm-row', sp), cartBar = $('.spm-cart', sp), nEl = $('[data-sp-n]', sp), subEl = $('[data-sp-sub]', sp);
    var lines = $$('.spf-line', sp), typed = $$('.spf-field [data-type]', sp);
    var feeRow = $('.spf-fee', sp), totRow = $('.spf-tot', sp), totEl = $('[data-sp-tot]', sp), send = $('.spf-send', sp);
    var msg = $('[data-sp-msg]', sp), typing = $('.sp-wa .ph-typing', sp), reply = $('[data-sp-reply]', sp);
    var pop = $('.st-pop', sec), steps = $$('.st-step', sec), ctrl = $('[data-st-ctrl]', sec);
    var pick = (sec.getAttribute('data-pick') || '0').split(',').map(Number);
    var fee = +sec.getAttribute('data-fee') || 0;
    var zone = sec.getAttribute('data-zone') || '', spot = sec.getAttribute('data-spot') || '', client = sec.getAttribute('data-client') || '';
    var etaMin = +sec.getAttribute('data-eta-min') || 0;

    // les prix et le plat du jour viennent de la page : le total est toujours juste
    function data() {
      var items = pick.map(function (i) { var r = rows[i]; return { name: r.getAttribute('data-name'), price: +r.getAttribute('data-price') }; });
      var sub = items.reduce(function (a, x) { return a + x.price; }, 0);
      return { items: items, sub: sub, tot: sub + fee };
    }
    function etaText() {
      var t = R.now(), s = R.openState(t);
      var base = s.open ? t.min : (s.at != null ? s.at : t.min);
      return 'vers ' + R.hLabel2(Math.ceil((base + etaMin) / 5) * 5);
    }
    function refresh() {
      var d = data();
      lines.forEach(function (l, k) {
        var it = d.items[k];
        if (!it || l.children.length < 2) return;
        l.children[0].textContent = '1 × ' + it.name;
        l.children[1].textContent = R.fmtS(it.price);
      });
      totEl.textContent = R.fmt(d.tot);
      $$('[data-sp-total]', sec).forEach(function (el) { el.textContent = R.fmt(d.tot); });
      if (etaMin) $$('[data-eta]', sec).forEach(function (el) { el.textContent = etaText(); });
      $$('[data-salut]', sec).forEach(function (el) { el.textContent = R.greet(); });
      var m = ['<b>Commande · ' + R.esc(C.name) + '</b>'];
      d.items.forEach(function (it) { m.push('1 × ' + R.esc(it.name) + ' : ' + R.fmtS(it.price)); });
      m.push('Livraison ' + R.esc(zone) + ' : ' + (fee ? R.fmtS(fee) : 'offerte'));
      m.push('<b>Total : ' + R.fmt(d.tot) + '</b>');
      m.push('📍 ' + R.esc(zone) + ', ' + R.esc(lower1(spot)));
      m.push('⏰ Dès que possible');
      m.push('👤 ' + R.esc(client));
      $('p', msg).innerHTML = m.join('<br>');
      return d;
    }
    refresh();
    if (!LIVE) return;
    sec.classList.add('is-live');
    if (ctrl) ctrl.hidden = false;

    // horloge interne : elle n'avance que si la scène est à l'écran et pas en pause
    var vt = 0, last = 0, raf = 0, timers = [], tweens = [], gen = 0, barAnim = null;
    var userPaused = false, vis = false;
    function running() { return vis && !userPaused && !document.hidden; }
    function frame(ts) {
      raf = 0;
      if (!running()) { last = 0; return; }
      if (last) vt += Math.min(64, ts - last);
      last = ts;
      var due = timers.filter(function (t) { return t.at <= vt; });
      timers = timers.filter(function (t) { return t.at > vt; });
      due.forEach(function (t) { t.fn(); });
      tweens = tweens.filter(function (tw) {
        var k = Math.min(1, (vt - tw.t0) / tw.dur);
        tw.fn(k, tw.ease(k));
        return k < 1;
      });
      raf = requestAnimationFrame(frame);
    }
    function wake() {
      var on = running();
      sec.classList.toggle('st-hold', !on);
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (barAnim) { if (on) barAnim.play(); else barAnim.pause(); }
    }
    function sleep(ms) {
      var g = gen;
      return new Promise(function (res, rej) { timers.push({ at: vt + ms, fn: function () { if (g !== gen) rej(STOP); else res(); } }); });
    }
    function tween(dur, fn) { tweens.push({ t0: vt, dur: dur, fn: fn, ease: easeOut }); }
    function countTo(el, from, to, dur, f) {
      tween(dur, function (k, e) { el.textContent = f(k >= 1 ? to : Math.round((from + (to - from) * e) / 50) * 50); });
    }

    // position d'un élément dans l'écran du téléphone (sans tenir compte de l'inclinaison 3D)
    function pos(el) {
      var x = 0, y = 0, node = el;
      while (node && node !== scr && !node.classList.contains('sp-v')) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
      return { x: x + el.offsetWidth * .62, y: y + el.offsetHeight / 2 };
    }
    function moveFinger(p) { tap.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)'; }
    async function press(el) {
      var p = pos(el);
      if (!tap.classList.contains('is-on')) {
        tap.classList.add('no-anim');
        moveFinger({ x: p.x + 46, y: p.y + 70 });
        void tap.offsetWidth;
        tap.classList.remove('no-anim');
        tap.classList.add('is-on');
        await sleep(60);
      }
      moveFinger(p);
      await sleep(640);
      tap.classList.add('is-down');
      restart(el, 'is-tap');
      await sleep(170);
      tap.classList.remove('is-down');
    }
    async function type(el, text) {
      var f = el.parentNode;
      f.classList.add('is-typing');
      el.textContent = '';
      for (var i = 1; i <= text.length; i++) {
        el.textContent = text.slice(0, i);
        await sleep(text.charAt(i - 1) === ' ' ? 90 : 42);
      }
      f.classList.remove('is-typing');
      f.classList.add('is-done');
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
      sp.setAttribute('data-view', v);
      if (instant) { void views.offsetWidth; views.classList.remove('no-anim'); }
    }
    function reset(d) {
      setView(0, true);
      rows.forEach(function (r) { r.classList.remove('is-in', 'is-tap'); });
      cartBar.classList.remove('is-on', 'is-tap');
      nEl.textContent = '0';
      subEl.textContent = R.fmtS(0);
      typed.forEach(function (el) { el.textContent = ''; el.parentNode.classList.remove('is-typing', 'is-done', 'is-tap'); });
      feeRow.classList.remove('is-on');
      totRow.classList.remove('is-on');
      totEl.textContent = R.fmt(d.sub);
      send.classList.remove('is-tap', 'is-sent');
      msg.classList.remove('is-on', 'is-read', 'pop-in');
      typing.classList.remove('is-on');
      reply.classList.remove('is-on', 'pop-in');
      pop.classList.remove('is-on');
      tap.classList.remove('is-on', 'is-down');
      steps.forEach(function (s) { s.classList.remove('is-on', 'is-done'); });
      if (barAnim) { barAnim.cancel(); barAnim = null; }
    }
    async function play() {
      var d = refresh();
      reset(d);
      await sleep(700);
      // 1. le client choisit ses plats
      setStep(0, 4700);
      var sub = 0;
      for (var j = 0; j < pick.length; j++) {
        var row = rows[pick[j]];
        await press($('.spm-add', row) || row);
        row.classList.add('is-in');
        var price = +row.getAttribute('data-price');
        countTo(subEl, sub, sub + price, 520, R.fmtS);
        sub += price;
        nEl.textContent = j + 1;
        cartBar.classList.add('is-on');
        await sleep(620);
      }
      await press(cartBar);
      await sleep(120);
      // 2. il envoie : quartier, repère, total, bouton WhatsApp
      setStep(1, 6200);
      setView(1);
      await sleep(760);
      await press(typed[0].parentNode);
      await type(typed[0], zone);
      await sleep(200);
      await press(typed[1].parentNode);
      await type(typed[1], spot);
      feeRow.classList.add('is-on');
      totRow.classList.add('is-on');
      countTo(totEl, d.sub, d.tot, 700, R.fmt);
      await sleep(950);
      await press(send);
      send.classList.add('is-sent');
      await sleep(260);
      tap.classList.remove('is-on');
      // 3. le restaurant reçoit et confirme
      setStep(2, 5600);
      setView(2);
      await sleep(700);
      msg.classList.add('is-on', 'pop-in');
      await sleep(950);
      msg.classList.add('is-read');
      await sleep(450);
      typing.classList.add('is-on');
      await sleep(1500);
      typing.classList.remove('is-on');
      reply.classList.add('is-on', 'pop-in');
      await sleep(750);
      pop.classList.add('is-on');
      await sleep(4200);
      // on efface et on recommence
      pop.classList.remove('is-on');
      sp.classList.add('is-fade');
      await sleep(520);
      sp.classList.remove('is-fade');
    }
    async function loop() {
      for (;;) {
        try { await play(); } catch (e) { if (e !== STOP) throw e; return; }
      }
    }
    if (ctrl) ctrl.addEventListener('click', function () {
      userPaused = !userPaused;
      ctrl.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      $('span', ctrl).textContent = userPaused ? 'Reprendre' : 'Mettre en pause';
      $('use', ctrl).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      wake();
    });
    watch(sp, function (on) { vis = on; wake(); }, '0px 0px -18% 0px');
    onVis.push(wake);
    loop();
  }
  $$('[data-stage]').forEach(stage);

  /* --------------------------- réservation : le téléphone se remplit seul */
  function resaDemo() {
    var C = R.C, d = C.resaDemo, ph = R.resaPhone;
    var box = $('[data-resa]');
    if (!box || !ph) return;
    var form = $('#resaForm', box), pp = $('[data-ph-pop]', box);
    var ppT = pp && $('[data-ph-pop-t]', pp), ppS = pp && $('[data-ph-pop-s]', pp);
    var ppTimer = 0;
    function showPP(title, sub, ms) {
      if (!pp) return;
      ppT.textContent = title;
      ppS.textContent = sub;
      pp.classList.add('is-on');
      clearTimeout(ppTimer);
      if (ms) ppTimer = setTimeout(function () { pp.classList.remove('is-on'); }, ms);
    }
    // la vraie réservation du visiteur a aussi sa carte « Table réservée »
    document.addEventListener('resto:resa', function (e) { showPP('Table réservée', e.detail.pers + ', ' + e.detail.when, 6500); });
    if (!LIVE || !d || !form) return;

    var stopped = false, vis = false, gen = 0, waiting = null;
    function canRun() { return vis && !document.hidden && !stopped; }
    function untilRunnable() { return canRun() ? Promise.resolve() : new Promise(function (res) { waiting = res; }); }
    function poke() { if (waiting && canRun()) { var w = waiting; waiting = null; w(); } }
    function sleep(ms) {
      var g = gen;
      return new Promise(function (res, rej) { setTimeout(function () { if (g !== gen) rej(STOP); else res(); }, ms); });
    }
    function demo() {
      var t = R.now();
      var day = R.addDays(t, (6 - t.dow + 7) % 7 || 7); // samedi prochain
      var full = R.dayFull(day), slot = R.hLabel2(d.slot), pers = R.persLabel(d.guests);
      var L = ['*Réservation · ' + C.name + '*', '📅 ' + cap(full) + ' à ' + slot, '👥 ' + pers];
      if (d.occasion) L.push('🎉 ' + d.occasion);
      if (d.area) L.push('🪑 ' + d.area);
      L.push('👤 ' + d.name + ', ' + d.phone);
      return { L: L, full: full, slot: slot, pers: pers };
    }
    async function cycle() {
      var x = demo();
      ph.cancel();
      ph.lines = [];
      ph.draft.classList.add('is-typing');
      for (var i = 1; i <= x.L.length; i++) {
        ph.setDraft(x.L.slice(0, i).join('\n'));
        await sleep(i === 1 ? 650 : 720);
      }
      ph.draft.classList.remove('is-typing');
      await sleep(800);
      await untilRunnable();
      var ok = await ph.run({
        text: x.L.join('\n'),
        client: d.name + ' (client)',
        notifTitle: d.name + ', réservation',
        notifText: x.pers + ', ' + x.full + ' à ' + x.slot,
        reply: R.fill(C.resaReply, { prenom: d.name, date: x.full, heure: x.slot, pers: x.pers, salut: R.greet() })
      });
      if (!ok || stopped) throw STOP;
      showPP('Table réservée', x.pers + ', ' + x.full + ' à ' + x.slot, 0);
      await sleep(3800);
      if (pp) pp.classList.remove('is-on');
      await sleep(1500);
    }
    async function loop() {
      try {
        for (;;) { await untilRunnable(); await cycle(); }
      } catch (e) { if (e !== STOP) throw e; }
    }
    // dès que le visiteur touche le formulaire, le téléphone devient le sien
    function stop() {
      if (stopped) return;
      stopped = true;
      gen++;
      waiting = null;
      ph.cancel();
      ph.draft.classList.remove('is-typing');
      if (pp) pp.classList.remove('is-on');
      R.resaCompose();
    }
    ['pointerdown', 'focusin', 'input'].forEach(function (ev) { form.addEventListener(ev, stop, { passive: true }); });
    watch(ph.root, function (on) { vis = on; poke(); }, '0px 0px -15% 0px');
    onVis.push(poke);
    loop();
  }
  resaDemo();

  /* ------------------------------------------ carte des quartiers livrés */
  function dmap(box) {
    var routes = $$('.dm-route', box), nodes = $$('.dm-node', box), btns = $$('.dm-zone', box);
    var moto = $('.dm-moto', box), ico = $('.dm-moto-ico', box);
    var zoneEl = $('[data-dm-zone]', box), feeEl = $('[data-dm-fee]', box), etaEl = $('[data-dm-eta]', box);
    if (!routes.length || !moto || !btns.length) return;
    var m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(moto.getAttribute('transform') || '');
    var home = m ? { x: +m[1], y: +m[2] } : { x: 0, y: 0 };
    var def = Math.max(0, btns.findIndex ? btns.findIndex(function (b) { return b.getAttribute('aria-pressed') === 'true'; }) : 0);
    var cur = -1, auto = true, vis = false, timer = 0, rid = 0, lastFee = null, lastEta = null;
    function feeTxt(f) { return f ? R.fmt(f) : 'offerte'; }
    function place(p, flip) {
      moto.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
      if (ico) { if (flip) ico.setAttribute('transform', 'scale(-1 1)'); else ico.removeAttribute('transform'); }
    }
    function ride(i) {
      cancelAnimationFrame(rid);
      var road = routes[i].previousElementSibling;
      if (!road || !road.getTotalLength) return;
      var len = road.getTotalLength(), end = road.getPointAtLength(len), flip = end.x < home.x;
      if (!LIVE) { place(end, flip); return; }
      var t0 = performance.now(), dur = 1500;
      (function step(ts) {
        var k = Math.min(1, Math.max(0, (ts - t0) / dur));
        place(road.getPointAtLength(len * easeIO(k)), flip);
        if (k < 1) rid = requestAnimationFrame(step);
      })(t0);
    }
    function count(el, from, to, f) {
      if (!LIVE || from == null || from === to) { el.textContent = f(to); return; }
      var t0 = performance.now(), dur = 700;
      (function step(ts) {
        var k = Math.min(1, Math.max(0, (ts - t0) / dur));
        el.textContent = f(k < 1 ? Math.round((from + (to - from) * easeOut(k)) / 5) * 5 : to);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    function select(i, user) {
      if (user) { auto = false; clearTimeout(timer); }
      if (i === cur) { if (user) ride(i); return; }
      cur = i;
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      nodes.forEach(function (nd, k) { nd.classList.toggle('is-on', k === i); });
      routes.forEach(function (r, k) { r.classList.toggle('is-on', k === i); });
      var b = btns[i], fee = +b.getAttribute('data-fee'), eta = +b.getAttribute('data-eta');
      zoneEl.textContent = $('span', b).textContent;
      count(feeEl, lastFee, fee, feeTxt);
      count(etaEl, lastEta, eta, String);
      lastFee = fee;
      lastEta = eta;
      ride(i);
    }
    function tick() {
      clearTimeout(timer);
      if (!auto || !vis || document.hidden) return;
      timer = setTimeout(function () {
        if (!auto || !vis || document.hidden) return;
        select((cur + 1) % btns.length);
        tick();
      }, 4300);
    }
    btns.forEach(function (b, k) { b.addEventListener('click', function () { select(k, true); }); });
    if (!LIVE) { select(def); return; }
    box.classList.add('is-live');
    routes.forEach(function (r) { r.classList.remove('is-on'); });
    nodes.forEach(function (nd) { nd.classList.remove('is-on'); });
    var started = false;
    watch(box, function (on) {
      vis = on;
      if (on && !started) { started = true; select(def); }
      tick();
    }, '0px 0px -22% 0px');
    onVis.push(tick);
  }
  $$('[data-dmap]').forEach(dmap);
})();
