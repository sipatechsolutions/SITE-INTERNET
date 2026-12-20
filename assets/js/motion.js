/* ==========================================================================
   SIPA Tech Solutions — mouvement (v5)
   GSAP 3 (ScrollTrigger, SplitText) et défilement doux Lenis sur ordinateur.

   - Sans ce fichier, ou si une bibliothèque manque, le site reste complet et
     immobile : la classe .motion est retirée et tout s'affiche.
   - « Réduire les animations » activé : aucun effet ; seule la barre de
     lecture suit le défilement.
   - Rien n'est retiré aux lecteurs d'écran ni au clavier : les apparitions
     jouent sur l'opacité, et un élément qui reçoit le focus s'affiche aussitôt.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  // false si le filet de sécurité du <head> a déjà tout affiché (chargement très lent)
  var heroPending = root.classList.contains('motion');
  window.__motion = true;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var SplitText = window.SplitText || null;

  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  function $(s, ctx) { return (ctx || document).querySelector(s); }
  function $$(s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); }
  function one(el) { return el ? [el] : []; }
  function report(err) { if (window.console && console.error) console.error('[motion]', err); }

  var progressBar = $('.scroll-progress');

  if (!gsap || !ScrollTrigger || mq('(prefers-reduced-motion: reduce)')) {
    root.classList.remove('motion');
    if (progressBar) {
      var paint = function () {
        var max = root.scrollHeight - window.innerHeight;
        progressBar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
      };
      window.addEventListener('scroll', paint, { passive: true });
      window.addEventListener('resize', paint);
      paint();
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });

  var EASE = 'expo.out';
  var fine = mq('(hover: hover) and (pointer: fine)');
  var lenis = null;
  var heroTl = null;
  var pending = new Map(); // élément pas encore apparu -> fonction qui le fait apparaître
  var courses = new WeakMap(); // capture d'une démo -> sa course dans son écran (voir course())

  var failed = false;
  [smooth, hero, marquee, statement, gallery, sectors, headings, groups, blocks, photos,
    backgrounds, footerMark, progress, anchors, pointer, upkeep].forEach(function (fn) {
    try { fn(); } catch (err) { failed = true; report(err); }
  });
  if (failed) revealAll();

  // Un élément encore invisible qui reçoit le focus (clavier) apparaît tout de suite
  document.addEventListener('focusin', function (e) {
    for (var n = e.target; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      var run = pending.get(n);
      if (run) run();
    }
  });
  // Impression : tout est montré, sans attendre les animations
  window.addEventListener('beforeprint', function () {
    if (heroTl) heroTl.progress(1);
    var els = Array.from(pending.keys());
    pending.clear();
    gsap.set(els, { opacity: 1, y: 0, clipPath: 'none' });
    gsap.set('.sw', { opacity: 1 });
  });

  /* ------------------------------------------------------------------ outils */

  function revealAll() {
    root.classList.remove('motion');
    Array.from(pending.values()).forEach(function (run) { run(); });
  }

  // Coupe les transitions CSS d'un élément le temps que GSAP l'anime
  function freeze(els) { els.forEach(function (el) { el.style.transition = 'none'; }); }
  function thaw(els) { els.forEach(function (el) { el.style.transition = ''; }); }

  // Prépare un élément à apparaître (opacité seulement : il reste lisible et focusable)
  function prime(el, vars) {
    gsap.set(el, vars);
    if (!pending.has(el)) pending.set(el, function () { rise([el], 0); });
  }

  function rise(els, stagger) {
    els = els.filter(function (el) { return pending.has(el); });
    if (!els.length) return;
    els.forEach(function (el) { pending.delete(el); });
    freeze(els);
    gsap.to(els, {
      opacity: 1, y: 0, duration: 1.15, ease: EASE, stagger: stagger || 0, overwrite: 'auto',
      onComplete: function () { gsap.set(els, { clearProps: 'opacity,transform' }); thaw(els); }
    });
  }

  function onView(el, run, start) {
    pending.set(el, run);
    ScrollTrigger.create({
      trigger: el, start: start || 'top 88%', once: true,
      onEnter: function () { if (pending.get(el) === run) run(); }
    });
  }

  // Volet qui s'ouvre de bas en haut sur une photo, l'image se resserre dedans
  function wipe(fig, delay, start, target, from) {
    var im = target || $('img', fig);
    gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)', boxShadow: 'none' });
    var run = function () {
      pending.delete(fig);
      gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', delay: delay || 0, clearProps: 'clipPath,boxShadow' });
      if (im) gsap.fromTo(im, { scale: from || 1.3 }, { scale: 1, duration: 2.1, ease: EASE, delay: delay || 0, clearProps: 'transform' });
    };
    onView(fig, run, start);
  }

  // Titre découpé en lignes, chaque ligne monte depuis son masque
  function splitLines(el) {
    if (!SplitText) return null;
    var split = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'tl' });
    el.classList.add('tl-split');
    return {
      lines: split.lines,
      revert: function () { split.revert(); el.classList.remove('tl-split'); }
    };
  }

  function waitFonts(ms) {
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([ready, new Promise(function (r) { setTimeout(r, ms); })]);
  }

  function nbsp(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  function scrollPad() { return parseFloat(getComputedStyle(root).scrollPaddingTop) || 0; }

  function targetY(target) {
    var y = target.getBoundingClientRect().top + window.scrollY;
    // en remontant, l'en-tête réapparaît : on garde sa place
    if (y < window.scrollY) y -= scrollPad();
    return Math.max(0, Math.round(y));
  }

  function inOut(t) { return t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }

  // Lenis garde la hauteur de la page en mémoire (remesurée avec un délai) : on la remesure avant chaque saut,
  // sinon il s'arrête sur l'ancienne fin de page
  function measure() { if (lenis && lenis.dimensions) lenis.dimensions.resize(); }

  function scrollToY(y, done) {
    if (lenis) {
      measure();
      var d = Math.abs(y - window.scrollY);
      lenis.scrollTo(y, { duration: Math.min(1.9, .85 + d / 5200), easing: inOut, onComplete: done });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
      if (done) done();
    }
  }

  /* ------------------------------------------------------- défilement doux */

  function smooth() {
    if (!fine || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ autoRaf: false, lerp: .1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
    // les épinglages changent la hauteur de la page : Lenis la remesure à chaque recalcul des repères
    ScrollTrigger.addEventListener('refresh', measure);
    // les zones de saisie gardent leur propre défilement
    $$('textarea').forEach(function (t) { t.setAttribute('data-lenis-prevent', ''); });
    // fiche ouverte : la page ne défile plus derrière
    var open = false;
    new MutationObserver(function () {
      var now = root.classList.contains('sheet-open');
      if (now === open) return;
      open = now;
      if (now) lenis.stop(); else lenis.start();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  /* --------------------------------------------------------------- héros */

  function hero() {
    var sec = $('.hero');
    if (!sec) return;
    var photo = $('.hero-photo', sec);
    var img = photo && $('img', photo);
    var phone = $('.frame-phone', sec);
    var narrow = mq('(max-width: 1080px)');

    // Au défilement : la photo glisse moins vite que la page, le téléphone un peu plus vite
    var leaving = function () { return { trigger: sec, start: 'top top', end: 'bottom top', scrub: true }; };
    if (img) gsap.to(img, { yPercent: 12, ease: 'none', scrollTrigger: leaving() });
    if (phone && !narrow) gsap.to(phone, { yPercent: -16, ease: 'none', scrollTrigger: leaving() });

    if (!heroPending) return;

    var p = {
      eyebrow: $('.hero-eyebrow', sec),
      title: $('.hero-title', sec),
      lead: $('.hero-lead', sec),
      ctas: $$('.hero-cta > *', sec),
      browser: $('.frame-browser', sec),
      tryBtn: $('.sc-try', sec),
      notif: $('.hero-notif', sec),
      facts: $('.hero-facts', sec),
      marquee: $('.marquee', sec)
    };
    // l'en-tête entre avec la scène : logo, puis liens (ou bouton du menu sur petit écran)
    var head = $('#header');
    var headItems = head ? [$('.brand', head)].concat(mq('(max-width: 1160px)') ? [$('.menu-toggle', head)] : $$('.nav > a', head))
      .filter(Boolean) : [];
    var all = [photo, img, phone, p.eyebrow, p.title, p.lead, p.browser, p.tryBtn, p.notif, p.facts, p.marquee]
      .filter(Boolean).concat(p.ctas, headItems);
    var split = null;

    var fail = function (err) {
      if (heroTl) heroTl.kill();
      if (split) split.revert();
      gsap.killTweensOf(all);
      gsap.set(all, { clearProps: 'opacity,visibility,transform,clipPath' });
      root.classList.remove('motion');
      report(err);
    };

    waitFonts(900).then(function () {
      try { intro(); } catch (err) { fail(err); }
    });

    function intro() {
      split = splitLines(p.title);
      freeze(p.ctas);
      var tl = heroTl = gsap.timeline({ defaults: { ease: EASE }, onComplete: finish });

      tl.fromTo(one(photo), { clipPath: narrow ? 'inset(0% 0% 100% 0%)' : 'inset(0% 0% 0% 100%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0);
      // l'image reste légèrement agrandie : marge pour la parallaxe au pointeur
      tl.fromTo(one(img), { scale: 1.32 }, { scale: 1.04, duration: 2.4 }, 0);
      if (headItems.length) tl.fromTo(headItems, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 1, stagger: .045 }, .12);
      tl.fromTo(one(p.eyebrow), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .9 }, .3);
      if (split) {
        tl.set(p.title, { autoAlpha: 1 }, .36);
        tl.from(split.lines, { yPercent: 118, duration: 1.25, stagger: .085 }, .36);
      } else {
        tl.fromTo(one(p.title), { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 1.1 }, .36);
      }
      tl.fromTo(one(p.lead), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1 }, .74);
      tl.fromTo(p.ctas, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .9, stagger: .08 }, .86);
      tl.fromTo(one(p.browser), { autoAlpha: 0, y: 70, scale: .95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.4 }, .55);
      tl.fromTo(one(phone), { autoAlpha: 0, y: 110 }, { autoAlpha: 1, y: 0, duration: 1.4 }, .8);
      tl.fromTo(one(p.tryBtn), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .9 }, 1.2);
      tl.fromTo(one(p.facts), { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 1.2 }, .98);
      tl.fromTo(one(p.marquee), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 1.2);
      tl.fromTo(one(p.notif), { autoAlpha: 0, y: -16, scale: .9 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.6)' }, 1.55);
      counts(tl, 1.02);

      // rotation de l'écran pendant l'entrée : on termine aussitôt
      var w0 = window.innerWidth;
      var onResize = function () { if (Math.abs(window.innerWidth - w0) > 40) tl.progress(1); };
      window.addEventListener('resize', onResize);

      function finish() {
        window.removeEventListener('resize', onResize);
        if (split) { split.revert(); split = null; }
        root.classList.remove('motion');
        gsap.set(one(photo), { clearProps: 'clipPath' });
        gsap.set(p.ctas.concat(one(p.eyebrow), one(p.lead), one(p.tryBtn), one(p.facts)), { clearProps: 'transform' });
        gsap.set(headItems, { clearProps: 'opacity,transform' });
        thaw(p.ctas);
        heroTl = null;
        if (p.notif) gsap.to(p.notif, { y: -7, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
    }
  }

  // Les chiffres clés défilent jusqu'à leur valeur (les petits nombres apparaissent tels quels)
  function counts(tl, at) {
    $$('.hero-facts [data-count]').forEach(function (el) {
      var end = parseInt(el.getAttribute('data-count'), 10);
      if (!(end >= 10)) return;
      var step = end >= 10000 ? 1000 : 1;
      var o = { v: 0 };
      // largeur finale réservée : le texte voisin ne bouge pas pendant le décompte
      el.style.display = 'inline-block';
      el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px';
      el.style.textAlign = 'right';
      el.textContent = '0';
      tl.to(o, {
        v: end, duration: 1.9, ease: 'power3.out',
        onUpdate: function () { el.textContent = nbsp(Math.round(o.v / step) * step); },
        onComplete: function () {
          el.textContent = nbsp(end);
          el.style.display = el.style.minWidth = el.style.textAlign = '';
        }
      }, at);
    });
  }

  /* ------------------------------------------------- bandeau des services */

  function marquee() {
    var wrap = $('.marquee');
    var track = wrap && $('.marquee-track', wrap);
    if (!track) return;
    var loop = gsap.to(track, {
      xPercent: -50, ease: 'none', repeat: -1, paused: true,
      duration: Math.max(22, track.scrollWidth / 2 / 52)
    });
    ScrollTrigger.create({
      trigger: wrap, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) { if (self.isActive) loop.play(); else loop.pause(); },
      onUpdate: function (self) {
        // il accélère avec le défilement, puis reprend son allure
        var boost = Math.min(Math.abs(self.getVelocity()) / 260, 5);
        if (boost < .2) return;
        gsap.to(loop, {
          timeScale: 1 + boost, duration: .3, overwrite: true,
          onComplete: function () { gsap.to(loop, { timeScale: 1, duration: 1.4, ease: 'power2.out', overwrite: true }); }
        });
      }
    });
  }

  /* ------------------------------- promesse : le parcours d'un client en trois scènes */

  function statement() {
    var sec = $('.statement');
    if (!sec) return;
    var text = $('.statement-text', sec);
    if (text && SplitText) {
      // les mots s'éclairent au fil de la lecture
      var words = new SplitText(text, { type: 'words', tag: 'span', aria: 'none', wordsClass: 'sw' }).words;
      gsap.fromTo(words, { opacity: .14 }, {
        opacity: 1, ease: 'none', stagger: .1,
        scrollTrigger: { trigger: text, start: 'top 80%', end: 'bottom 45%', scrub: .5 }
      });
    }
    var list = $('.journey', sec);
    if (!list) return;
    var steps = $$('.jr', list);

    var copy = [];
    steps.forEach(function (s) { copy = copy.concat($$('.jr-copy > *', s)); });
    copy.forEach(function (el) { prime(el, { opacity: 0, y: 24 }); });
    ScrollTrigger.batch(copy, { start: 'top 90%', once: true, onEnter: function (batch) { rise(batch, .08); } });

    thread(list, steps);
    steps.forEach(scene);

    // ordinateur : les scènes flottent à des vitesses différentes, celle du milieu davantage
    gsap.matchMedia().add('(min-width: 1081px)', function () {
      $$('.jr-scene', list).forEach(function (s, k) {
        var a = k === 1 ? 44 : 18;
        gsap.fromTo(s, { y: a }, { y: -a, ease: 'none', scrollTrigger: { trigger: list, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });
  }

  // Le fil se coud d'un numéro au suivant pendant le défilement ; chaque numéro s'allume quand le fil l'atteint
  function thread(list, steps) {
    var nums = steps.map(function (s) { return $('.jr-num', s); });
    var links = $$('.jr-link', list);
    if (!links.length) return;
    var done = [];
    var paint = function () {
      links.forEach(function (l, k) { if (nums[k + 1]) nums[k + 1].classList.toggle('is-dim', !(done[k] > .995)); });
    };
    gsap.matchMedia().add({ wide: '(min-width: 901px)', tall: '(max-width: 900px)' }, function (ctx) {
      var wide = ctx.conditions.wide;
      done = links.map(function () { return 0; });
      links.forEach(function (l, k) {
        // en colonnes, les fils se suivent sur la rangée des numéros ; à la verticale, la pointe du fil suit le bas de l'écran
        var st = wide
          ? { trigger: list, start: 'top ' + (86 - k * 20) + '%', end: 'top ' + (66 - k * 20) + '%' }
          : { trigger: l, start: 'top 74%', end: 'bottom 74%' };
        st.scrub = .5;
        gsap.fromTo(l, { '--p': 0 }, {
          '--p': 1, ease: 'none', scrollTrigger: st,
          onUpdate: function () { done[k] = this.progress(); paint(); }
        });
      });
      paint();
      return function () { nums.forEach(function (n) { if (n) n.classList.remove('is-dim'); }); };
    });
  }

  // Une scène : la photo s'ouvre, puis le morceau d'écran se pose dessus et s'anime
  function scene(step, k) {
    var fig = $('.jr-photo', step);
    if (!fig) return;
    var im = $('img', fig);
    var ui = $('.jr-ui', step);
    gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)', boxShadow: 'none' });
    if (ui) gsap.set(ui, { opacity: 0, y: 28 });
    var run = function () {
      pending.delete(fig);
      if (ui) pending.delete(ui);
      var tl = gsap.timeline({ delay: k * .14 });
      tl.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath,boxShadow' }, 0);
      if (im) tl.fromTo(im, { scale: 1.3 }, { scale: 1, duration: 2.1, ease: EASE, clearProps: 'transform' }, 0);
      if (!ui) return;
      tl.fromTo(ui, { opacity: 0, y: 28, scale: .96 },
        { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'back.out(1.4)', clearProps: 'opacity,transform' }, 1);
      if (ui.classList.contains('jr-search')) typing(tl, ui, 1.35);
      else if (ui.classList.contains('jr-site')) page(tl, ui, 1.2);
      else if (ui.classList.contains('jr-chat')) message(tl, ui, 1.2);
    };
    pending.set(fig, run);
    if (ui) pending.set(ui, run);
    ScrollTrigger.create({
      trigger: fig, start: 'top 86%', once: true,
      onEnter: function () { if (pending.get(fig) === run) run(); }
    });
  }

  // 1. la recherche se tape lettre à lettre, à un rythme irrégulier, puis le résultat apparaît
  function typing(tl, ui, at) {
    var q = $('.jr-q-text', ui);
    var caret = $('.jr-caret', ui);
    var hit = $('.jr-hit', ui);
    if (!q) return;
    var full = q.textContent;
    var type = function (i) { q.textContent = full.slice(0, i); };
    tl.call(type, [0], 0);
    if (hit) tl.set(hit, { opacity: 0, y: -10 }, 0);
    if (caret) tl.call(function () { caret.classList.add('is-typing'); }, null, at);
    var t = at;
    for (var i = 1; i <= full.length; i++) {
      t += .04 + (i * 7 % 5) * .014 + (full.charAt(i - 1) === ' ' ? .05 : 0);
      tl.call(type, [i], t);
    }
    if (caret) tl.call(function () { caret.classList.remove('is-typing'); }, null, t + .05);
    if (hit) tl.to(hit, { opacity: 1, y: 0, duration: .8, ease: EASE, clearProps: 'opacity,transform' }, t + .35);
  }

  // 2. la page de la boutique se remplit, le bouton WhatsApp lance une onde
  function page(tl, ui, at) {
    var rows = $$('.jr-name, .jr-row', ui);
    var btn = $('.jr-btn', ui);
    if (rows.length) tl.fromTo(rows, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .7, ease: EASE, stagger: .09, clearProps: 'opacity,transform' }, at);
    if (!btn) return;
    tl.fromTo(btn, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .7, ease: EASE, clearProps: 'opacity,transform' }, at + .3);
    tl.fromTo(btn, { boxShadow: '0 0 0 0 rgba(37,211,102,.55)' },
      { boxShadow: '0 0 0 14px rgba(37,211,102,0)', duration: 1.3, ease: 'power2.out', clearProps: 'boxShadow' }, at + .95);
  }

  // 3. « en train d'écrire… », puis le message arrive
  function message(tl, ui, at) {
    var dots = $('.jr-dots', ui);
    var msg = $('.jr-msg', ui);
    if (!dots || !msg) return;
    tl.set(dots, { display: 'flex' }, 0);
    tl.set(dots, { display: 'none' }, at + 1.1);
    tl.fromTo(msg, { opacity: 0, scale: .92, transformOrigin: '0% 0%' },
      { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', clearProps: 'opacity,transform,transformOrigin' }, at + 1.1);
  }

  /* --------------------------- réalisations : les démos défilent dans leurs écrans */

  // Course d'une capture dans son écran, en % de sa hauteur. Écran et image gardent leurs
  // proportions à toutes les tailles : la valeur, mesurée une fois l'image affichée, ne change plus.
  function course(img) {
    var c = courses.get(img);
    if (c != null) return c;
    var ih = img.offsetHeight;
    if (!ih) return 0; // panneau caché : on mesurera quand il s'affichera
    c = Math.max(0, (1 - img.parentElement.clientHeight / ih) * 100);
    courses.set(img, c);
    return c;
  }

  function gallery() {
    var demos = $('#demos');
    var explorer = $('#explorer');
    if (!demos || !explorer || !explorer.sipa) return;
    var sipa = explorer.sipa;
    var stage = $('.ex-stage', explorer);
    var list = $('.ex-list', explorer);
    var tabs = $$('.ex-tab', explorer);
    var panels = sipa.panels;
    var n = panels.length;
    if (!stage || n < 2) return;
    var screens = panels.map(function (p) { return $$('.ex-screen img', p); });
    // durées relatives : la pause sur une démo (sa page défile), puis le passage à la suivante
    var DWELL = 1, SLIDE = .9, CYCLE = DWELL + SLIDE;

    gsap.matchMedia().add({ wide: '(min-width: 1080px) and (min-height: 700px)', any: 'all' }, function (ctx) {
      return ctx.conditions.wide ? showroom() : browse();
    });

    // Grand écran : la vitrine se fige sous le titre. La page de chaque démo défile dans
    // l'ordinateur et le téléphone, puis la démo suivante glisse à sa place.
    function showroom() {
      demos.classList.add('has-gallery');
      explorer.classList.add('is-gallery');
      if (list) list.setAttribute('aria-orientation', 'horizontal');
      panels.forEach(function (p) { p.hidden = false; p.classList.remove('is-shown'); });
      // venue d'un écran plus étroit : l'entrée en fondu ne doit pas fausser l'épinglage
      if (pending.has(explorer)) { pending.delete(explorer); gsap.set(explorer, { clearProps: 'opacity,transform' }); }

      // les captures se chargent à l'approche de la section, pas au chargement de la page
      ScrollTrigger.create({
        trigger: demos, start: 'top 250%', once: true,
        onEnter: function () { screens.forEach(function (s) { s.forEach(function (im) { im.loading = 'eager'; }); }); }
      });

      var offset = function (k) { return panels[k].offsetLeft - panels[0].offsetLeft; };
      var tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: follow });
      panels.forEach(function (p, k) {
        var at = k * CYCLE;
        tl.addLabel('demo' + k, at);
        // la page défile dans l'ordinateur ; le téléphone suit avec un léger retard
        screens[k].forEach(function (im, j) {
          tl.fromTo(im, { yPercent: 0 }, {
            yPercent: function () { return -course(im); }, duration: DWELL * (j ? .84 : 1), immediateRender: false
          }, at + (j ? DWELL * .16 : 0));
        });
        if (k === n - 1) return;
        // passage à la suivante : le texte s'efface, les écrans glissent, le nouveau texte arrive
        var t = at + DWELL;
        var next = panels[k + 1];
        tl.fromTo(stage, { x: function () { return -offset(k); } }, {
          x: function () { return -offset(k + 1); }, duration: SLIDE, ease: 'power2.inOut', immediateRender: !k
        }, t);
        tl.fromTo($('.ex-copy', p), { opacity: 1, x: 0 }, { opacity: 0, x: -60, duration: SLIDE * .45, ease: 'power1.in', immediateRender: false }, t);
        tl.fromTo($('.ex-media', p), { opacity: 1, scale: 1 }, { opacity: .3, scale: .92, duration: SLIDE, immediateRender: false }, t);
        tl.fromTo($('.ex-media', next), { opacity: .3, scale: .92 }, { opacity: 1, scale: 1, duration: SLIDE }, t);
        tl.fromTo($('.ex-copy', next), { opacity: 0, x: 80 }, { opacity: 1, x: 0, duration: SLIDE * .55, ease: 'power2.out' }, t + SLIDE * .45);
      });

      var st = ScrollTrigger.create({
        animation: tl, trigger: explorer, pin: true, start: 'center center', // la vitrine se fige au milieu de l'écran
        end: function () { return '+=' + Math.round(tl.duration() * window.innerHeight * .66); },
        scrub: lenis ? .5 : 1, invalidateOnRefresh: true, anticipatePin: 1,
        refreshPriority: 1 // calculé avant tout ce qui suit la section
      });
      ScrollTrigger.sort();

      // onglet de la démo en cours ; sa barre se remplit pendant que sa page défile
      function follow() {
        if (!tl) return;
        var t = tl.time();
        var i = Math.min(n - 1, Math.floor((t + SLIDE / 2) / CYCLE));
        if (i !== sipa.index()) sipa.mark(i);
        tabs.forEach(function (tab, k) {
          tab.style.setProperty('--fill', Math.min(1, Math.max(0, (t - k * CYCLE) / DWELL)).toFixed(3));
        });
      }
      follow();

      // la première démo entre en scène : les écrans montent, puis le texte
      var intro = $$('.frame-browser, .frame-phone', panels[0]).concat($$('.ex-copy > *', panels[0]));
      intro.forEach(function (el, k) { prime(el, { opacity: 0, y: k < 2 ? 70 : 24 }); });
      ScrollTrigger.create({ trigger: explorer, start: 'top 72%', once: true, onEnter: function () { rise(intro, .07); } });

      var yFor = function (i) {
        return Math.round(st.start + (st.end - st.start) * tl.labels['demo' + i] / tl.duration());
      };
      // onglet choisi : on fait défiler jusqu'au début de sa démo
      var onSelect = function (e) { scrollToY(yFor(e.detail.index)); };
      // au clavier, une démo hors champ qui reçoit le focus vient se placer
      var onFocus = function (e) {
        var p = e.target.closest && e.target.closest('.ex-panel');
        if (!p) return;
        var visible = false;
        try { visible = e.target.matches(':focus-visible'); } catch (x) { visible = true; }
        if (!visible) return;
        var y = yFor(panels.indexOf(p));
        if (Math.abs(window.scrollY - y) > 4) scrollToY(y);
      };
      explorer.addEventListener('ex:select', onSelect);
      explorer.addEventListener('focusin', onFocus);

      return function () {
        explorer.removeEventListener('ex:select', onSelect);
        explorer.removeEventListener('focusin', onFocus);
        demos.classList.remove('has-gallery');
        explorer.classList.remove('is-gallery');
        tabs.forEach(function (tab) { tab.style.removeProperty('--fill'); });
        if (list) list.setAttribute('aria-orientation', mq('(min-width: 901px)') ? 'vertical' : 'horizontal');
        sipa.select(sipa.index(), false);
      };
    }

    // Tablette et téléphone : une démo à la fois ; sa page défile dans les écrans
    // pendant qu'on fait défiler la nôtre
    function browse() {
      var p = 0;
      var paint = function () {
        screens[sipa.index()].forEach(function (im) { gsap.set(im, { yPercent: -p * course(im) }); });
      };
      ScrollTrigger.create({
        trigger: stage, start: 'top 92%', end: 'top 8%',
        onUpdate: function (self) { p = self.progress; paint(); }
      });
      explorer.addEventListener('ex:select', paint);
      return function () { explorer.removeEventListener('ex:select', paint); };
    }
  }

  /* ------------------------------------------------------- votre activité */

  function sectors() {
    var panel = $('#sectorPanel');
    if (!panel) return;
    var pics = $('.sm-photos', panel);
    gsap.set(panel, { opacity: 0, y: 50 });
    if (pics) gsap.set(pics, { clipPath: 'inset(100% 0% 0% 0%)' });
    onView(panel, function () {
      pending.delete(panel);
      panel.style.transition = 'none';
      gsap.to(panel, {
        opacity: 1, y: 0, duration: 1.2, ease: EASE,
        onComplete: function () { gsap.set(panel, { clearProps: 'opacity,transform' }); panel.style.transition = ''; }
      });
      // une fois le panneau posé : chaque question arrive, le fil se tend, la page répond (animations CSS .is-shown)
      gsap.delayedCall(.35, function () { panel.classList.add('is-shown'); });
      if (!pics) return;
      gsap.to(pics, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', delay: .1, clearProps: 'clipPath' });
      var active = $('img.is-active', pics);
      if (active) gsap.fromTo(active, { scale: 1.25 }, { scale: 1, duration: 2.2, ease: EASE, delay: .1, clearProps: 'transform' });
    }, 'top 80%');
  }

  /* ------------------------------------------------------ titres de section */

  function headings() {
    $$('.sec-head h2, .contact-copy h2').forEach(function (h) {
      var followers = $$(':scope > p, :scope > .btn', h.parentElement);
      gsap.set(h, { opacity: 0 });
      followers.forEach(function (f) { prime(f, { opacity: 0, y: 22 }); });
      onView(h, function () {
        pending.delete(h);
        var split = splitLines(h);
        gsap.set(h, { opacity: 1 });
        var tl = gsap.timeline({
          onComplete: function () { if (split) split.revert(); gsap.set(h, { clearProps: 'opacity' }); }
        });
        if (split) tl.from(split.lines, { yPercent: 118, duration: 1.2, ease: EASE, stagger: .09 });
        else tl.fromTo(h, { y: 30 }, { y: 0, duration: 1.1, ease: EASE, clearProps: 'transform' });
        tl.add(function () { rise(followers, .08); }, .22);
      }, 'top 87%');
    });
  }

  /* ------------------------------------------- listes qui arrivent en cascade */

  function groups() {
    [
      ['.ex-list .ex-tab', 26, .06],
      ['.sector-tabs .sector-tab', 22, .05],
      ['.svc-list > .svc', 40, .07],
      ['.pricing > .plan', 80, .1],
      ['.assure li', 26, .07],
      ['.faq > details', 26, .06],
      ['.contact-methods > li', 22, .07]
    ].forEach(function (g) {
      var items = $$(g[0]);
      if (!items.length) return;
      items.forEach(function (el) { prime(el, { opacity: 0, y: g[1] }); });
      ScrollTrigger.batch(items, {
        start: 'top 90%', once: true,
        onEnter: function (batch) { rise(batch, g[2]); }
      });
    });
  }

  function blocks() {
    ['.explorer', '.process', '.finder', '.assure h3', '.pay-note', '.contact'].forEach(function (sel) {
      $$(sel).forEach(function (el) {
        if (el.classList.contains('is-gallery')) return; // vitrine épinglée : sa première démo a sa propre entrée
        prime(el, { opacity: 0, y: 46 });
        onView(el, function () { rise([el], 0); }, 'top 90%');
      });
    });
  }

  function photos() {
    $$('.side-photo').forEach(function (fig) { wipe(fig, 0, 'top 88%'); });
    // la scène des services : chaque scène a sa photo, le rideau agrandit l'ensemble
    $$('.svc-stage').forEach(function (fig) { wipe(fig, 0, 'top 88%', $('.svc-scenes', fig), 1.12); });
  }

  /* ------------------------------------------------- fonds photo en parallaxe */

  function backgrounds() {
    $$('.sec-bg').forEach(function (bg) {
      var im = $('img', bg);
      if (!im) return;
      var host = bg.parentElement;
      if (host.id === 'demos') {
        // la photo ne couvre que le haut de cette longue section : elle se cale pendant l'approche
        gsap.fromTo(im, { yPercent: -6 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'top top', scrub: true } });
      } else {
        gsap.fromTo(im, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    });
  }

  function footerMark() {
    var span = $('.footer-mark span');
    if (!span) return;
    gsap.fromTo(span, { yPercent: 100 }, {
      yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: span.parentElement, start: 'top bottom', end: 'bottom bottom', scrub: .6 }
    });
  }

  function progress() {
    if (!progressBar) return;
    gsap.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  }

  /* --------------------------------------------------- liens vers une section */

  function anchors() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip-link') || a.closest('dialog')) return;
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      var target = id && document.getElementById(id);
      if (!target || target.closest('dialog')) return;
      e.preventDefault();
      var keyboard = e.detail === 0;
      scrollToY(targetY(target), function () {
        if (!keyboard) return;
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
      if (history.replaceState) history.replaceState(history.state, '', '#' + id);
    });
  }

  /* ------------------------------------------- pointeur (ordinateur seulement) */

  function pointer() {
    if (!fine) return;
    chip();
    $$('.hero-cta .btn, .nav-cta').forEach(function (el) { magnet(el, .3); });
    // halo qui suit le pointeur sur les formules
    $$('.plan').forEach(function (plan) {
      plan.addEventListener('pointermove', function (e) {
        var r = plan.getBoundingClientRect();
        plan.style.setProperty('--mx', Math.round(e.clientX - r.left) + 'px');
        plan.style.setProperty('--my', Math.round(e.clientY - r.top) + 'px');
      });
    });
    depth();
  }

  // Pastille « Essayer », « Ouvrir la démo » qui suit le pointeur sur les aperçus
  function chip() {
    var el = document.createElement('div');
    el.className = 'cursor-chip';
    el.setAttribute('aria-hidden', 'true');
    var label = el.appendChild(document.createElement('span'));
    document.body.appendChild(el);
    gsap.set(el, { x: -200, y: -200, scale: 0 });
    var xTo = gsap.quickTo(el, 'x', { duration: .55, ease: 'power3' });
    var yTo = gsap.quickTo(el, 'y', { duration: .55, ease: 'power3' });
    var current = null, px = -1, py = -1, raf = 0;

    function set(t) {
      if (root.classList.contains('sheet-open')) t = null;
      if (t === current) return;
      current = t;
      if (t) label.textContent = t.getAttribute('data-cursor');
      gsap.to(el, { scale: t ? 1 : 0, duration: t ? .5 : .3, ease: t ? EASE : 'power3.out', overwrite: 'auto' });
    }
    function under(x, y) {
      var node = document.elementFromPoint(x, y);
      return node && node.closest ? node.closest('[data-cursor]') : null;
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (px < 0) gsap.set(el, { x: e.clientX, y: e.clientY });
      px = e.clientX; py = e.clientY;
      xTo(px); yTo(py);
      set(e.target.closest ? e.target.closest('[data-cursor]') : null);
    }, { passive: true });
    // la galerie glisse sous un pointeur immobile : on revérifie au défilement
    window.addEventListener('scroll', function () {
      if (px < 0 || raf) return;
      raf = requestAnimationFrame(function () { raf = 0; set(under(px, py)); });
    }, { passive: true });
    root.addEventListener('mouseleave', function () { set(null); });
    document.addEventListener('click', function () { set(null); }, true);
  }

  // Bouton qui se laisse attirer par le pointeur (propriété translate : n'interfère pas avec les transitions)
  function magnet(el, strength) {
    var p = { x: 0, y: 0 };
    var paint = function () { el.style.translate = p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px'; };
    var to = function (x, y, d, ease) { gsap.to(p, { x: x, y: y, duration: d, ease: ease, overwrite: true, onUpdate: paint }); };
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      to((e.clientX - (r.left + r.width / 2)) * strength, (e.clientY - (r.top + r.height / 2)) * strength, .6, 'power3.out');
    });
    el.addEventListener('pointerleave', function () { to(0, 0, 1.1, 'elastic.out(1, .45)'); });
  }

  // Profondeur du héros : photo, site, téléphone et message bougent à des vitesses différentes
  function depth() {
    var sec = $('.hero');
    if (!sec) return;
    var layers = [['.hero-photo img', -10], ['.hero .frame-browser', 8], ['.hero .frame-phone', 18], ['.hero-notif', 12]];
    gsap.matchMedia().add('(min-width: 1081px)', function () {
      var tos = layers.map(function (l) {
        var el = $(l[0]);
        return el ? [gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), l[1]] : null;
      }).filter(Boolean);
      var move = function (e) {
        var nx = e.clientX / window.innerWidth - .5;
        tos.forEach(function (t) { t[0](nx * t[1] * 2); });
      };
      var leave = function () { tos.forEach(function (t) { t[0](0); }); };
      sec.addEventListener('pointermove', move);
      sec.addEventListener('pointerleave', leave);
      return function () {
        sec.removeEventListener('pointermove', move);
        sec.removeEventListener('pointerleave', leave);
      };
    });
  }

  /* ------------------------------------------------------------- entretien */

  function upkeep() {
    var height = function () { return root.scrollHeight; };
    var lastH = height();
    var timer = 0;
    ScrollTrigger.addEventListener('refresh', function () { lastH = height(); });
    // le contenu change de hauteur (FAQ, secteur, formule conseillée) : on recalcule les repères
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (root.classList.contains('sheet-open')) return;
          if (Math.abs(height() - lastH) > 1) ScrollTrigger.refresh();
        }, 220);
      }).observe(document.body);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

    // arrivée par un lien vers une section : on se recale une fois les épinglages en place
    var id = location.hash.slice(1);
    var target = null;
    try { target = id && document.getElementById(decodeURIComponent(id)); } catch (x) { target = null; }
    if (!target || target.closest('dialog') || !target.closest('main')) return;
    var moved = false;
    var stop = function () { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, stop, { once: true, passive: true });
    });
    var fix = function () {
      if (moved) return;
      var y = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - scrollPad()));
      if (lenis) { measure(); lenis.scrollTo(y, { immediate: true, force: true }); }
      else window.scrollTo(0, y);
    };
    ScrollTrigger.refresh();
    fix();
    // chaque recalcul des repères recale la page, pendant les premières secondes et tant que le visiteur n'a pas bougé
    ScrollTrigger.addEventListener('refresh', fix);
    window.addEventListener('load', function () {
      setTimeout(fix, 60);
      setTimeout(function () { ScrollTrigger.removeEventListener('refresh', fix); }, 6000);
    });
  }
})();
