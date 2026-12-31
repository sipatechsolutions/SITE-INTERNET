/* Animations des démos SIPA Tech (hôtels, entreprises) : GSAP, ScrollTrigger, SplitText et Lenis.
   Sans JavaScript, ou avec « réduire les animations », la page reste complète et lisible :
   la classe « motion » n'est posée sur <html> que si les animations peuvent tourner. */
(function () {
  'use strict';
  var root = document.documentElement;
  var gsap = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  if (!gsap || !ST || !root.classList.contains('motion')) { root.classList.remove('motion'); return; }
  window.__motion = true;
  gsap.registerPlugin(ST);
  if (Split) gsap.registerPlugin(Split);
  ST.config({ ignoreMobileResize: true });

  var page = document.body.getAttribute('data-page');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia(q).matches; };
  var fine = mq('(hover: hover) and (pointer: fine)');
  var EASE = 'expo.out';
  var introDelay = root.classList.contains('from-veil') ? .55 : .12;

  /* ------------------------------------------------ défilement doux (souris) */
  var lenis = null;
  if (fine && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      autoRaf: false,
      lerp: .11,
      prevent: function (node) { return !!(node && node.closest && node.closest('dialog, .mnav, textarea, .rg-track, [data-lenis-prevent]')); }
    });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    ST.addEventListener('refresh', function () { if (lenis.dimensions) lenis.dimensions.resize(); });
    document.addEventListener('demo:lock', function (e) { if (e.detail) lenis.stop(); else lenis.start(); });
  }
  function topPad() { return parseFloat(getComputedStyle(root).scrollPaddingTop) || 0; }
  function goTo(el) {
    var y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - topPad());
    if (lenis) {
      if (lenis.dimensions) lenis.dimensions.resize();
      lenis.scrollTo(y, { duration: Math.min(1.8, .8 + Math.abs(y - window.scrollY) / 5000) });
    } else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  if (window.Demo) {
    window.Demo.scrollTo = function (el, block) {
      if (block === 'center') { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      goTo(el);
    };
    window.Demo.scrollToY = function (y) {
      if (lenis) lenis.scrollTo(Math.max(0, y), { duration: .9 });
      else window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    };
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.closest('dialog')) return;
    var id = a.getAttribute('href').slice(1);
    var t = id && document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    goTo(t);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });

  /* ------------------------------------------------------------- outils */
  function waitFonts(ms) {
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([ready, new Promise(function (r) { setTimeout(r, ms); })]);
  }
  var pending = [];
  function onView(el, fn, start) {
    var it = { el: el, done: false };
    it.run = function () { if (it.done) return; it.done = true; fn(); };
    pending.push(it);
    ST.create({ trigger: el, start: start || 'top 86%', once: true, onEnter: it.run });
  }
  function flush() {
    pending.forEach(function (it) { if (!it.done && it.el.getBoundingClientRect().top < window.innerHeight) it.run(); });
  }
  function rand(a, b) { return function () { return gsap.utils.random(a, b); }; }
  // lettres regroupées par mot : une ligne ne se coupe qu'entre deux mots
  function chars(el) { return Split ? new Split(el, { type: 'words,chars', wordsClass: 'wd', charsClass: 'ch', reduceWhiteSpace: false }).chars : [el]; }

  /* ------------------------------------------------------ effets communs */
  function reveals() {
    $$('[data-split]').forEach(function (el) {
      if (!Split) return;
      var split = new Split(el, { type: 'lines', mask: 'lines', linesClass: 'ln', reduceWhiteSpace: false });
      gsap.set(split.lines, { yPercent: 108 });
      onView(el, function () {
        gsap.to(split.lines, { yPercent: 0, duration: 1.15, ease: EASE, stagger: .085, onComplete: function () { split.revert(); } });
      });
    });
    $$('[data-reveal]').forEach(function (el) {
      gsap.set(el, { autoAlpha: 0, y: 34 });
      onView(el, function () { gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, ease: EASE, clearProps: 'transform' }); });
    });
    $$('[data-stagger]').forEach(function (box) {
      var kids = Array.prototype.slice.call(box.children);
      gsap.set(kids, { autoAlpha: 0, y: 38 });
      onView(box, function () { gsap.to(kids, { autoAlpha: 1, y: 0, duration: .9, ease: EASE, stagger: .08, clearProps: 'transform' }); });
    });
    $$('[data-clip]').forEach(function (fig) {
      var im = $('img', fig);
      gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)' });
      onView(fig, function () {
        gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' });
        if (im) gsap.fromTo(im, { scale: 1.3 }, { scale: 1, duration: 2.1, ease: EASE, clearProps: 'scale' });
      }, 'top 90%');
    });
    $$('[data-boxwords]').forEach(function (box) {
      var words = $$('.bw', box);
      gsap.set(words, { autoAlpha: 0, scale: .4, y: 30 });
      onView(box, function () {
        gsap.fromTo(words, { rotation: rand(-14, 14) }, { autoAlpha: 1, scale: 1, y: 0, rotation: 0, duration: .7, ease: 'back.out(2.3)', stagger: .12 });
      });
    });
  }

  // photos de fond : elles glissent un peu moins vite que la page (profondeur)
  function bgParallax() {
    $$('.sec-bg picture').forEach(function (pic) {
      var sec = pic.closest('.sec') || pic.parentNode;
      gsap.fromTo(pic, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  // bande de mots qui défile ; elle accélère et s'incline avec la vitesse du défilement
  function marquees() {
    $$('.marquee').forEach(function (m) {
      var track = $('.mq-track', m);
      if (!track) return;
      var loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: +m.getAttribute('data-duration') || 26, repeat: -1 });
      var skew = gsap.quickSetter(track, 'skewX', 'deg');
      var vel = 0, cur = 0, on = false;
      ST.create({
        trigger: m, start: 'top bottom', end: 'bottom top',
        onUpdate: function (self) { vel = self.getVelocity(); },
        onToggle: function (self) { on = self.isActive; if (on) loop.play(); else loop.pause(); }
      });
      gsap.ticker.add(function () {
        if (!on) return;
        vel *= .88;
        var k = gsap.utils.clamp(-1, 1, vel / 2400);
        cur += (k - cur) * .12;
        loop.timeScale(1 + Math.abs(cur) * 4);
        skew(-cur * 9);
      });
    });
  }

  // inclinaison 3D qui suit la souris
  function tilts() {
    if (!fine) return;
    $$('[data-tilt]').forEach(function (el) {
      gsap.set(el, { transformPerspective: 900 });
      var rx = gsap.quickTo(el, 'rotationX', { duration: .6, ease: 'power3' });
      var ry = gsap.quickTo(el, 'rotationY', { duration: .6, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 12);
        rx(-((e.clientY - r.top) / r.height - .5) * 10);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  // galerie : la bande de photos défile à l'horizontale pendant qu'on descend
  function tracks() {
    $$('.track-sec').forEach(function (sec) {
      var track = $('.track', sec);
      if (!track) return;
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var tw = gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 }
      });
      $$('.panel', track).forEach(function (p, i) {
        var words = $$('.bw', p), im = $('img', p);
        var st = i === 0 ? { trigger: sec, start: 'top 55%' } : { trigger: p, containerAnimation: tw, start: 'left 72%' };
        if (words.length) gsap.from(words, { autoAlpha: 0, scale: .35, y: 40, rotation: rand(-16, 16), duration: .7, ease: 'back.out(2.4)', stagger: .1, scrollTrigger: st });
        if (im) gsap.fromTo(im, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
    });
  }

  // la feuille et les choix répondent au geste
  function interactions() {
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('.rp input')) gsap.fromTo(t.nextElementSibling, { scale: .97 }, { scale: 1, duration: .45, ease: 'back.out(3)', clearProps: 'scale' });
      if (t.matches('.lay input')) gsap.fromTo('[data-semi-svg] .sp-seat', { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .45, ease: 'back.out(2.6)', stagger: { each: .006, from: 'start' }, clearProps: 'scale' });
    });
  }

  /* ------------------------------------------------------- héros, hôtels */
  // Les Palmiers : la photo recule, le nom monte lettre par lettre, la réservation se pose
  function loisirs() {
    var hero = $('.hero');
    var h1 = $('h1', hero);
    var letters = chars($$('.h1-line', h1));
    var tl = gsap.timeline({ delay: introDelay });
    tl.fromTo($('.slides', hero), { scale: 1.2 }, { scale: 1, duration: 2.6, ease: 'power3.out' }, 0)
      .from(letters, { autoAlpha: 0, yPercent: 110, rotation: rand(-8, 8), duration: 1, ease: 'back.out(1.9)', stagger: .035 }, .3)
      .from($$('.hero-live, .hero-sub', hero), { autoAlpha: 0, y: 24, duration: .9, ease: EASE, stagger: .1 }, .6)
      .from($('.bookbar', hero), { autoAlpha: 0, y: 60, scale: .94, duration: 1.1, ease: 'back.out(1.6)' }, .85)
      .from($('.hero-foot', hero), { autoAlpha: 0, duration: .8, ease: EASE }, 1.2);
    gsap.set(h1, { autoAlpha: 1 });
    gsap.to($('.hero-media', hero), { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  // Le Bon Repos : les photos sont distribuées comme des cartes, le porte-clés tombe et se balance
  function familial() {
    var hero = $('.hero');
    var h1 = $('h1', hero), pics = $$('.hp', hero), tag = $('.keytag', hero);
    var letters = chars(h1);
    var tl = gsap.timeline({ delay: introDelay });
    tl.from(letters, { autoAlpha: 0, y: 50, scale: .6, rotation: rand(-14, 14), duration: .8, ease: 'back.out(2.4)', stagger: .04 }, .15)
      .from($$('.hero-copy > :not(h1)', hero), { autoAlpha: 0, y: 26, duration: .85, ease: EASE, stagger: .08 }, .45);
    pics.forEach(function (p, i) {
      tl.fromTo(p, { autoAlpha: 0, y: 160, x: -60 + i * 40, rotation: -18 + i * 16, scale: .8 }, { autoAlpha: 1, y: 0, x: 0, rotation: 0, scale: 1, duration: 1.1, ease: 'back.out(1.4)', clearProps: 'transform' }, .35 + i * .14);
    });
    if (tag) tl.fromTo(tag, { autoAlpha: 0, y: -220 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'bounce.out', clearProps: 'transform' }, .95);
    gsap.set(h1, { autoAlpha: 1 });
    pics.forEach(function (p, i) {
      gsap.to(p, { yPercent: -6 - i * 5, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    });
  }

  // Le Moabi : l'ascenseur arrive au rez-de-chaussée, les portes s'ouvrent sur le hall
  function affaires() {
    var hero = $('.hero');
    var h1 = $('h1', hero), floor = $('[data-floor]', hero), l = $('.lift-door.l', hero), r = $('.lift-door.r', hero), panel = $('.lift-panel', hero);
    var img = $('.lift-scene img', hero);
    var letters = chars(h1);
    var tl = gsap.timeline({ delay: introDelay });
    var f = { v: 4 };
    tl.to(f, { v: 0, duration: 1.1, ease: 'power1.inOut', onUpdate: function () { var n = Math.round(f.v); floor.textContent = n === 0 ? 'RDC' : String(n); } }, 0)
      .to(l, { xPercent: -100, duration: 1.3, ease: 'power3.inOut' }, 1.15)
      .to(r, { xPercent: 100, duration: 1.3, ease: 'power3.inOut' }, 1.15)
      .to(panel, { autoAlpha: 0, y: -10, duration: .5 }, 1.6)
      .fromTo(img, { scale: 1.18 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 1.15)
      .from(letters, { autoAlpha: 0, yPercent: 60, duration: 1, ease: 'power3.out', stagger: .06 }, 1.7)
      .from($$('.hero-in > :not(h1)', hero), { autoAlpha: 0, y: 24, duration: .9, ease: EASE, stagger: .09 }, 1.9)
      .set([l, r], { display: 'none' });
    gsap.set(h1, { autoAlpha: 1 });
    gsap.to($('.lift-scene', hero), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ----------------------------------------------------- page de choix */
  function choix() {
    var doors = $$('.door');
    var h1 = $('.choix-head h1');
    var tl = gsap.timeline({ delay: introDelay });
    if (h1 && Split) {
      var sp = new Split(h1, { type: 'lines', mask: 'lines', linesClass: 'ln', reduceWhiteSpace: false });
      tl.from(sp.lines, { yPercent: 110, duration: 1.2, ease: EASE, stagger: .09, onComplete: function () { sp.revert(); } }, 0);
    }
    if (h1) gsap.set(h1, { visibility: 'inherit' });
    tl.from($$('.choix-head > :not(h1)'), { autoAlpha: 0, y: 22, duration: .9, ease: EASE, stagger: .1 }, .12);
    function doorIn(d) {
      return gsap.timeline()
        .fromTo(d, { clipPath: 'inset(100% 0% 0% 0% round 22px)', visibility: 'inherit' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.25, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
        .fromTo($('.door-media img', d), { scale: 1.4 }, { scale: 1, duration: 2, ease: EASE, clearProps: 'transform' }, 0)
        .from($('.door-name', d), { yPercent: 70, autoAlpha: 0, duration: 1, ease: EASE }, .55)
        .from($$('.door-kind, .door-for, .door-go', d), { autoAlpha: 0, y: 16, duration: .8, ease: EASE, stagger: .07 }, .72);
    }
    var vh = window.innerHeight, k = 0;
    doors.forEach(function (d) {
      if (d.getBoundingClientRect().top < vh * .88) { tl.add(doorIn(d), .22 + k * .13); k++; }
      else { var t = doorIn(d).pause(); onView(d, function () { t.play(); }, 'top 92%'); }
    });
    if (!mq('(min-width: 900px)')) {
      doors.forEach(function (d, i) {
        var next = doors[i + 1];
        if (!next) return;
        gsap.fromTo(d, { scale: 1, '--dim': 0 }, { scale: .9, '--dim': .55, ease: 'none', immediateRender: false, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 18%', scrub: true } });
      });
    }
    if (fine) doors.forEach(function (d) {
      d.addEventListener('pointermove', function (e) {
        var r = d.getBoundingClientRect();
        d.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        d.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ------------------------------------------------------------ départ */
  var INTROS = { loisirs: loisirs, familial: familial, affaires: affaires, choix: choix };
  function fail(err) {
    if (window.console) console.warn('Animations désactivées :', err);
    ST.getAll().forEach(function (t) { t.kill(true); });
    gsap.globalTimeline.getChildren(true, true, true).forEach(function (t) { t.progress(1).kill(); });
    root.classList.remove('motion');
  }
  function init() {
    var intro = INTROS[page] || (window.DemoIntros && window.DemoIntros[page]);
    if (intro) intro({ gsap: gsap, ST: ST, chars: chars, rand: rand, introDelay: introDelay, EASE: EASE, onView: onView, $: $, $$: $$, fine: fine });
    reveals();
    bgParallax();
    marquees();
    tilts();
    tracks();
    interactions();
    ST.refresh();
    flush();
    setTimeout(flush, 2500);
    window.addEventListener('load', function () { ST.refresh(); flush(); });
  }
  waitFonts(1200).then(function () { try { init(); } catch (err) { fail(err); } });
})();
