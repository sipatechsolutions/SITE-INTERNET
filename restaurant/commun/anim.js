/* Animations des démos restaurant SIPA Tech : GSAP, ScrollTrigger, SplitText et Lenis.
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
      prevent: function (node) { return !!(node && node.closest && node.closest('dialog, .mnav, textarea, [data-lenis-prevent]')); }
    });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    ST.addEventListener('refresh', function () { if (lenis.dimensions) lenis.dimensions.resize(); });
    document.addEventListener('resto:lock', function (e) { if (e.detail) lenis.stop(); else lenis.start(); });
  }

  function topPad() { return parseFloat(getComputedStyle(root).scrollPaddingTop) || 0; }
  function goTo(el) {
    var y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - topPad());
    if (lenis) {
      if (lenis.dimensions) lenis.dimensions.resize();
      lenis.scrollTo(y, { duration: Math.min(1.8, .8 + Math.abs(y - window.scrollY) / 5000) });
    } else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  if (window.Resto) {
    window.Resto.scrollTo = goTo;
    window.Resto.scrollToY = function (y) {
      if (lenis) lenis.scrollTo(Math.max(0, y), { duration: .9 });
      else window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    };
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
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
  // joue fn une seule fois quand el entre à l'écran
  function onView(el, fn, start) {
    var it = { el: el, done: false };
    it.run = function () { if (it.done) return; it.done = true; fn(); };
    pending.push(it);
    ST.create({ trigger: el, start: start || 'top 86%', once: true, onEnter: it.run });
  }
  // filet de sécurité : tout ce qui est déjà passé au-dessus du bas de l'écran s'affiche
  function flush() {
    pending.forEach(function (it) { if (!it.done && it.el.getBoundingClientRect().top < window.innerHeight) it.run(); });
  }
  function rand(a, b) { return function () { return gsap.utils.random(a, b); }; }
  // lettres regroupées par mot : la ligne ne peut se couper qu'entre deux mots (« Le / Manguier », jamais « Le Ma / nguier »)
  function chars(el) { return Split ? new Split(el, { type: 'words,chars', wordsClass: 'wd', charsClass: 'ch' }).chars : [el]; }

  /* ------------------------------------------------------ effets communs */
  function reveals() {
    $$('[data-split]').forEach(function (el) {
      if (!Split) return;
      // reduceWhiteSpace: false garde les espaces insécables (« 10 h », « 3 000 FCFA ») pendant l'animation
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
      onView(box, function () { gsap.to(kids, { autoAlpha: 1, y: 0, duration: .9, ease: EASE, stagger: .07, clearProps: 'transform' }); });
    });
    $$('[data-clip]').forEach(function (fig) {
      var im = $('img', fig);
      gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)' });
      onView(fig, function () {
        gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' });
        if (im) gsap.fromTo(im, { scale: 1.3 }, { scale: 1, duration: 2.1, ease: EASE, clearProps: 'scale' });
      }, 'top 90%');
    });
    $$('[data-speed]').forEach(function (fig) {
      var im = $('img', fig);
      if (!im) return;
      var sp = parseFloat(fig.getAttribute('data-speed')) || .12;
      gsap.fromTo(im, { yPercent: -sp * 50 }, { yPercent: sp * 50, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('[data-draw]').forEach(function (box) {
      var shapes = $$('[pathLength]', box);
      gsap.set(shapes, { strokeDashoffset: 1 });
      onView(box, function () { gsap.to(shapes, { strokeDashoffset: 0, duration: 1.9, ease: 'power2.inOut', stagger: .06 }); }, 'top 92%');
    });
    $$('[data-boxwords]').forEach(function (box) {
      var words = $$('.bw', box);
      gsap.set(words, { autoAlpha: 0, scale: .4, y: 30 });
      onView(box, function () {
        gsap.fromTo(words, { rotation: rand(-16, 16) }, { autoAlpha: 1, scale: 1, y: 0, rotation: 0, duration: .7, ease: 'back.out(2.3)', stagger: .12 });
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
        ry(((e.clientX - r.left) / r.width - .5) * 14);
        rx(-((e.clientY - r.top) / r.height - .5) * 12);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  // l'interface répond à chaque geste
  function interactions() {
    document.addEventListener('resto:tab', function () {
      var vis = $$('.dishes .dish:not([hidden])');
      gsap.fromTo(vis, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .55, ease: 'power3.out', stagger: .05, clearProps: 'transform' });
      ST.refresh();
    });
    document.addEventListener('resto:cart', function (e) {
      if (!(e.detail.delta > 0 && e.detail.qty === 1) || !window.CSS || !CSS.escape) return;
      var q = $('.dish[data-id="' + CSS.escape(e.detail.id) + '"] .qty');
      if (q) gsap.fromTo(q, { scale: .6 }, { scale: 1, duration: .5, ease: 'back.out(3)', clearProps: 'scale' });
    });
  }

  /* ----------------------------------------------------------- braiserie */
  function braiserie() {
    var hero = $('.hero');
    var h1 = $('h1', hero);
    var letters = chars($$('.h1-line', h1));
    var tl = gsap.timeline({ delay: introDelay });
    tl.fromTo($('.slides', hero), { scale: 1.22 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0)
      // lettres peintes : elles tombent et se plaquent comme sur une enseigne
      .from(letters, { autoAlpha: 0, yPercent: -90, scale: 1.9, rotation: rand(-28, 28), duration: .55, ease: 'back.out(2.6)', stagger: .045 }, .25)
      .from($$('.hero-sub, .hero .status, .hero-cta > *', hero), { autoAlpha: 0, y: 26, duration: .8, ease: EASE, stagger: .08 }, '-=.3')
      // l'étiquette « sur la braise » arrive en dernier, comme posée sur la photo
      .from($$('.hero > .sl-nav', hero), { autoAlpha: 0, y: -12, duration: .8, ease: EASE }, .7)
      .from($$('.hero-chip', hero), { autoAlpha: 0, x: 40, rotation: 6, duration: .9, ease: 'back.out(1.8)' }, 1.1);
    gsap.set(h1, { autoAlpha: 1 });
    gsap.to($('.hero-media', hero), { yPercent: 16, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    embers($('.embers', hero), hero);
    fireTrack();
    fishBoard();
  }

  // braises qui montent sur la photo du héros ; s'arrête hors écran
  function embers(cv, host) {
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    var W = 0, Hh = 0, parts = [], running = false, visible = true;
    var N = window.innerWidth < 760 ? 34 : 72;
    function size() {
      var r = host.getBoundingClientRect();
      W = r.width; Hh = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(p, first) {
      p.x = Math.random() * W;
      p.y = first ? Hh * (.35 + Math.random() * .65) : Hh + 8;
      p.vy = .35 + Math.random() * 1.15;
      p.vx = (Math.random() - .5) * .4;
      p.r = .7 + Math.random() * 2.1;
      p.life = first ? Math.random() * 200 : 0;
      p.max = 220 + Math.random() * 280;
      p.ph = Math.random() * 6.28;
      return p;
    }
    size();
    for (var i = 0; i < N; i++) parts.push(spawn({}, true));
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, Hh);
      ctx.globalCompositeOperation = 'lighter';
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        p.life++;
        p.ph += .05;
        p.x += p.vx + Math.sin(p.ph) * .35;
        p.y -= p.vy;
        var k = p.life / p.max;
        if (k >= 1 || p.y < -10) { spawn(p); continue; }
        var a = (k < .1 ? k * 10 : 1 - k) * (.72 + Math.random() * .28);
        ctx.fillStyle = 'rgba(255,' + Math.round(150 - k * 90) + ',40,' + (a * .16) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,' + Math.round(225 - k * 140) + ',' + Math.round(120 - k * 100) + ',' + a + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    function setRun(on) { if (on === running) return; running = on; if (on) requestAnimationFrame(frame); }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; setRun(visible && !document.hidden); }).observe(host);
    document.addEventListener('visibilitychange', function () { setRun(visible && !document.hidden); });
    window.addEventListener('resize', size);
  }

  // « Le feu » : la bande de photos défile à l'horizontale pendant qu'on descend
  function fireTrack() {
    var sec = $('.fire'), track = sec && $('.fire-track', sec);
    if (!track) return;
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    var tw = gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    $$('.fire-panel', track).forEach(function (p, i) {
      var words = $$('.bw', p), im = $('img', p);
      var st = i === 0
        ? { trigger: sec, start: 'top 55%' }
        : { trigger: p, containerAnimation: tw, start: 'left 72%' };
      gsap.from(words, { autoAlpha: 0, scale: .35, y: 40, rotation: rand(-18, 18), duration: .7, ease: 'back.out(2.4)', stagger: .1, scrollTrigger: st });
      if (im) gsap.fromTo(im, { scale: 1.22 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
    });
  }

  // l'ardoise du prix bascule en place, puis « claque » à chaque choix
  function fishBoard() {
    var fish = $('[data-fish]');
    if (!fish) return;
    var board = $('.board', fish);
    gsap.from(board, { rotationX: -75, transformPerspective: 800, transformOrigin: '50% 0%', autoAlpha: 0, duration: 1.1, ease: 'back.out(1.6)', scrollTrigger: { trigger: fish, start: 'top 55%' } });
    document.addEventListener('resto:fish', function () {
      gsap.fromTo(board, { scale: .93, rotation: -3 }, { scale: 1, rotation: 0, duration: .6, ease: 'back.out(3)' });
    });
  }

  /* ------------------------------------------------------------- maison */
  // la photo s'ouvre de haut en bas, le nom arrive lettre par lettre, la carte du jour se pose
  function maison() {
    var hero = $('.hero');
    var h1 = $('h1', hero), photo = $('.hero-photo', hero), img = photo && $('img', photo), card = $('.today-card', hero);
    var letters = chars(h1);
    var tl = gsap.timeline({ delay: introDelay });
    if (photo) tl.fromTo(photo, { clipPath: 'inset(0% 0% 100% 0%)', visibility: 'inherit' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, 0);
    if (img) tl.fromTo(img, { scale: 1.28 }, { scale: 1, duration: 2.3, ease: 'power3.out' }, 0);
    tl.from(letters, { autoAlpha: 0, yPercent: 70, rotation: rand(-10, 10), duration: .9, ease: 'back.out(1.8)', stagger: .045 }, .4)
      .from($$('.hero-sub, .hero .status, .hero-cta > *', hero), { autoAlpha: 0, y: 24, duration: .8, ease: EASE, stagger: .08 }, .7);
    if (card) tl.fromTo(card, { autoAlpha: 0, y: 34, scale: .72, rotation: -7 }, { autoAlpha: 1, y: 0, scale: 1, rotation: 0, duration: 1, ease: 'back.out(2)' }, 1.05);
    gsap.set(h1, { autoAlpha: 1 });
    if (img) gsap.to(img, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    weekCards();
    var cd = $('[data-countdown]');
    if (cd) gsap.from($('[data-cd-clock]', cd), { autoAlpha: 0, scale: .6, duration: .8, ease: 'back.out(2.5)', scrollTrigger: { trigger: cd, start: 'top 82%' } });
  }

  // les sept plats de la semaine se posent l'un après l'autre ; celui du jour reçoit son étiquette
  function weekCards() {
    var wk = $('[data-week]');
    if (!wk) return;
    var cards = $$('.plate', wk);
    gsap.set(cards, { autoAlpha: 0, y: 70, rotation: function (i) { return i % 2 ? 4 : -4; } });
    onView(wk, function () {
      var tl = gsap.timeline();
      tl.to(cards, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.05, ease: 'power3.out', stagger: .075, clearProps: 'transform' }, 0);
      var tag = $('.plate.is-today .plate-tag', wk);
      if (tag) tl.fromTo(tag, { scale: 0, rotation: -40 }, { scale: 1, rotation: -4, duration: .65, ease: 'back.out(3)' }, '-=.45');
    }, 'top 86%');
  }

  /* ----------------------------------------------------------- prestige */
  function prestige() {
    var hero = $('.hero');
    var arch = $('.arch', hero), im = $('.slides', arch) || $('img', arch);
    var h1 = $('h1', hero);
    var letters = chars(h1);
    var side = window.innerWidth < 760 ? 9 : 25;
    var topIn = window.innerWidth < 760 ? 10 : 9;
    var r = (100 - side * 2) / 2;
    var archClip = 'inset(' + topIn + '% ' + side + '% 0% ' + side + '% round ' + r + 'vw ' + r + 'vw 0vw 0vw)';
    var tl = gsap.timeline({ delay: introDelay });
    tl.fromTo(arch, { clipPath: 'inset(100% ' + side + '% 0% ' + side + '% round ' + r + 'vw ' + r + 'vw 0vw 0vw)' }, { clipPath: archClip, duration: 1.7, ease: 'expo.inOut' }, 0)
      // mise au point : la photo et le nom passent du flou au net
      .fromTo(im, { scale: 1.3, filter: fine ? 'blur(14px)' : 'none' }, { scale: 1, filter: 'blur(0px)', duration: 2.2, ease: 'power3.out', clearProps: 'filter' }, .2)
      .from(letters, { autoAlpha: 0, yPercent: 40, filter: fine ? 'blur(10px)' : 'none', duration: 1.2, ease: 'power3.out', stagger: .07 }, .7)
      .from($$('.hero-sub, .hero .status, .hero-cta > *, .hero-in .sl-nav', hero), { autoAlpha: 0, y: 22, duration: .9, ease: EASE, stagger: .08 }, 1.2);
    gsap.set(h1, { autoAlpha: 1 });
    // au défilement, l'arche s'ouvre jusqu'à remplir l'écran
    gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=75%', pin: true, scrub: .8, anticipatePin: 1 } })
      .fromTo(arch, { clipPath: archClip }, { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0vw 0vw)', ease: 'none', immediateRender: false }, 0)
      .to($('.hero-in', hero), { yPercent: -18, ease: 'none' }, 0)
      .to($('.hero-shade', hero), { opacity: 1, ease: 'none' }, 0);
    tasting();
  }

  // menu dégustation : la section reste fixe et les cinq temps se succèdent
  function tasting() {
    var sec = $('.taste');
    if (!sec) return;
    var courses = $$('.course', sec);
    var n = courses.length, cur = -1;
    var prog = $('.taste-progress i', sec);
    var num = $('[data-taste-n]', sec);
    var amb = $$('.taste-amb img', sec), ambOn = 0;
    sec.classList.add('is-live');
    // derrière le plat, sa propre lumière : la photo du temps en cours, très floue
    function ambient(i) {
      if (amb.length < 2 || !mq('(min-width: 900px)')) return;
      var src = $('.course-fig img', courses[i]);
      if (!src) return;
      var next = amb[1 - ambOn];
      next.src = (src.getAttribute('src') || '').replace('-960.', '-560.');
      next.classList.add('is-on');
      amb[ambOn].classList.remove('is-on');
      ambOn = 1 - ambOn;
    }
    function set(i) {
      if (i === cur) return;
      courses.forEach(function (c, k) { c.classList.toggle('is-on', k === i); c.classList.toggle('is-past', k < i); });
      if (num) num.textContent = (i + 1) + ' / ' + n;
      ambient(i);
      cur = i;
    }
    set(0);
    ST.create({
      trigger: sec, start: 'top top', end: function () { return '+=' + Math.round(window.innerHeight * .75 * (n - 1)); },
      pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) {
        set(Math.min(n - 1, Math.floor(self.progress * n * .999)));
        if (prog) gsap.set(prog, { scaleX: self.progress });
      }
    });
  }

  /* ----------------------------------------------------- page de choix */
  // trois portes : elles s'ouvrent de bas en haut, la photo recule, le nom monte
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

    // téléphone : les portes s'empilent ; celle du dessous recule et s'assombrit quand la suivante arrive
    if (!mq('(min-width: 900px)')) {
      doors.forEach(function (d, i) {
        var next = doors[i + 1];
        if (!next) return;
        gsap.fromTo(d, { scale: 1, '--dim': 0 }, { scale: .9, '--dim': .55, ease: 'none', immediateRender: false, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 18%', scrub: true } });
      });
    }
    // souris : la lueur suit le pointeur
    if (fine) doors.forEach(function (d) {
      d.addEventListener('pointermove', function (e) {
        var r = d.getBoundingClientRect();
        d.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        d.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ------------------------------------------------------------ départ */
  function fail(err) {
    if (window.console) console.warn('Animations désactivées :', err);
    ST.getAll().forEach(function (t) { t.kill(true); });
    gsap.globalTimeline.getChildren(true, true, true).forEach(function (t) { t.progress(1).kill(); });
    root.classList.remove('motion');
  }
  function init() {
    if (page === 'braiserie') braiserie();
    else if (page === 'maison') maison();
    else if (page === 'prestige') prestige();
    else if (page === 'choix') choix();
    reveals();
    bgParallax();
    marquees();
    tilts();
    interactions();
    ST.refresh();
    flush();
    setTimeout(flush, 2500);
    window.addEventListener('load', function () { ST.refresh(); flush(); });
  }
  waitFonts(1200).then(function () { try { init(); } catch (err) { fail(err); } });
})();
