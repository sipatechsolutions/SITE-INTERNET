/* ==========================================================================
   SIPA Tech Solutions — scènes (v1)
   Le site d'un client, en action dans un téléphone :
   - « Ce que vos clients veulent savoir » : pour chaque métier, une scène par
     question (le catalogue, le prix, le chemin, la réservation, le devis…) ;
   - le parcours en trois étapes : la recherche, le site, puis les demandes
     qui arrivent, pour un hôtel, une boutique ou une entreprise.

   Les scènes sont décoratives (aria-hidden) : le texte de la page dit déjà
   tout. « Réduire les animations » : chaque scène s'affiche terminée, rien
   ne défile tout seul. Toutes les marques, personnes et adresses des
   scènes sont fictives.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SVGNS = 'http://www.w3.org/2000/svg';
  var NB = ' ';
  var IMG = 'assets/img/';
  var U = IMG + 'ui/';
  var R = 'demo-restaurant/img/';
  var E = 'demo-ecole/img/';
  var BEATS = [80, 1150, 2250, 3350]; // les quatre temps d'une scène (ms)
  var DUR = 6800;                     // durée d'une scène en lecture automatique

  /* ------------------------------------------------------------ outils */

  // « ~ » marque une espace insécable dans les textes ci-dessous
  function txt(s) { return String(s).replace(/~/g, NB); }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB); }
  function fcfa(n) { return num(n) + NB + 'FCFA'; }

  function h(tag, cls, kids, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return;
      if (k === 'i') n.style.setProperty('--i', attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    return add(n, kids);
  }
  function add(n, kids) {
    if (kids == null || kids === false) return n;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (k) {
      if (k == null || k === false) return;
      n.appendChild(typeof k === 'object' ? k : document.createTextNode(txt(k)));
    });
    return n;
  }
  function ic(name, cls) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(SVGNS, 'use');
    u.setAttribute('href', '#i-' + name);
    s.appendChild(u);
    return s;
  }
  function pic(src, cls) {
    return h('img', cls, null, { src: src, alt: '', decoding: 'async', loading: 'lazy' });
  }
  function qsa(el, s) { return Array.prototype.slice.call(el.querySelectorAll(s)); }
  function initials(name) {
    return name.replace(/^(Dr|Mme|M\.)\s+/, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
  }

  // Un chiffre qui défile jusqu'à sa valeur
  function countUp(el, to, ms, stopped) {
    var q = to >= 10000 ? 500 : to >= 1000 ? 100 : 1;
    var t0 = 0;
    var step = function (t) {
      if (stopped()) return;
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / ms);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = num(p < 1 ? Math.round(to * e / q) * q : to);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // Un texte qui se tape lettre à lettre, à un rythme un peu irrégulier
  function typeIn(el, s, stopped) {
    s = txt(s);
    var i = 0;
    var field = el.closest('.ps-f, .jx-q');
    if (field) field.classList.add('is-typing');
    var tick = function () {
      if (stopped()) return;
      i++;
      el.textContent = s.slice(0, i);
      if (i < s.length) setTimeout(tick, 26 + (i * 7 % 5) * 9 + (s.charAt(i - 1) === ' ' ? 40 : 0));
      else if (field) setTimeout(function () { if (!stopped()) field.classList.remove('is-typing'); }, 280);
    };
    setTimeout(tick, 30);
  }
  // Durée de frappe d'un texte (pour enchaîner les champs d'un formulaire)
  function typeTime(s) {
    s = String(s);
    return s.length * 44 + (s.split(/[ ~]/).length - 1) * 40 + 100;
  }

  /* -------------------------------------------- lecteur : une scène, ses temps */

  function Player(view) { this.view = view; this.gen = 0; this.timers = []; this.el = null; }
  Player.prototype.clear = function () {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.gen++;
  };
  // Pose une scène (sans la jouer) ; l'ancienne sort vers la gauche
  Player.prototype.mount = function (el, animate) {
    this.clear();
    var old = this.el;
    this.el = el;
    if (old) {
      if (animate) {
        old.classList.add('ps-out');
        setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 520);
      } else if (old.parentNode) old.parentNode.removeChild(old);
    }
    if (animate && old) el.classList.add('ps-enter');
    this.view.appendChild(el);
  };
  // Joue les temps de la scène posée ; instant : tout de suite, dans l'état final
  Player.prototype.run = function (instant, onBeat) {
    var self = this;
    var el = this.el;
    if (!el) return;
    this.clear();
    var g = this.gen;
    var stopped = function () { return g !== self.gen; };
    var fire = function (k) {
      el.classList.add('b' + k);
      qsa(el, '[data-at="' + k + '"]').forEach(function (n) {
        var later = function () {
          if (stopped()) return;
          if (n.hasAttribute('data-to')) {
            var to = +n.getAttribute('data-to');
            if (instant) n.textContent = num(to); else countUp(n, to, 1000, stopped);
          } else if (n.hasAttribute('data-type')) {
            if (instant) n.textContent = txt(n.getAttribute('data-type'));
            else typeIn(n, n.getAttribute('data-type'), stopped);
          }
        };
        var d = +(n.getAttribute('data-delay') || 0);
        if (instant || !d) later(); else self.timers.push(setTimeout(later, d));
      });
      if (onBeat) onBeat(k);
    };
    if (instant) {
      el.classList.add('is-instant');
      for (var k = 1; k <= 4; k++) fire(k);
      return;
    }
    var beats = el.beats || BEATS;
    var lag = el.classList.contains('ps-enter') ? 260 : 0;
    beats.forEach(function (ms, k) {
      self.timers.push(setTimeout(function () { if (!stopped()) fire(k + 1); }, ms + lag));
    });
  };

  /* Minuterie de la lecture automatique : elle s'arrête quand on la retient
     (survol, focus, section hors de l'écran, onglet caché) et reprend là où elle était. */
  function Clock(ms, onDone, onRun) {
    this.ms = ms; this.onDone = onDone; this.onRun = onRun;
    this.holds = {}; this.armed = false; this.on = false; this.left = ms; this.t0 = 0; this.timer = 0;
  }
  Clock.prototype.held = function () {
    var hs = this.holds;
    return Object.keys(hs).some(function (k) { return hs[k]; });
  };
  Clock.prototype.sync = function () {
    var run = this.armed && !this.held();
    if (run === this.on) return;
    this.on = run;
    if (run) {
      this.t0 = Date.now();
      this.timer = setTimeout(this.fire.bind(this), this.left);
    } else {
      clearTimeout(this.timer);
      this.left = Math.max(0, this.left - (Date.now() - this.t0));
    }
    if (this.onRun) this.onRun(run);
  };
  Clock.prototype.fire = function () {
    this.on = false;
    this.left = this.ms;
    if (this.onRun) this.onRun(false);
    this.onDone();
  };
  Clock.prototype.reset = function () {
    clearTimeout(this.timer);
    this.on = false;
    this.left = this.ms;
    if (this.onRun) this.onRun(false);
    this.sync();
  };
  Clock.prototype.hold = function (key, v) { this.holds[key] = !!v; this.sync(); };
  Clock.prototype.arm = function (v) { this.armed = !!v; this.sync(); };

  /* ------------------------------------------------- morceaux d'un écran de site */

  function urlBar(site, path) {
    return h('div', 'ps-url', [ic('lock'), h('span', null, [site.url, path ? h('i', null, path) : null])]);
  }
  function siteHead(site) {
    return h('div', 'ps-head', [h('span', 'ps-logo', site.short), h('b', null, site.name), h('span', 'ps-burger', [h('i'), h('i'), h('i')])]);
  }
  function appBar(app) {
    return h('div', 'ps-app', [h('span', 'ps-app-ic', ic(app.icon)), h('span', null, [h('b', null, app.title), app.sub ? h('small', null, app.sub) : null])]);
  }
  var CH_ICON = { wa: 'whatsapp', mail: 'mail', call: 'phone' };
  function btn(label, opt) {
    opt = opt || {};
    var icon = opt.icon || CH_ICON[opt.ch];
    var b = h('span', 'ps-btn' + (opt.ch ? ' is-' + opt.ch : '') + (opt.cls ? ' ' + opt.cls : ''), [icon ? ic(icon) : null, h('span', null, label)]);
    if (opt.i != null) b.style.setProperty('--i', opt.i);
    return b;
  }
  function okCard(ok, cls) {
    return h('div', 'ps-ok ' + (cls || 'in4'), [h('span', 'ps-ok-ic', ic(ok[2] || 'check')), h('span', null, [h('b', null, ok[0]), h('small', null, ok[1])])]);
  }

  var B = {};

  // Une grille (produits, chambres, cycles, projets) : le client touche celui qui l'intéresse
  B.grid = function (body, sc) {
    var g = body.appendChild(h('div', 'ps-grid'));
    sc.items.forEach(function (it, k) {
      g.appendChild(h('div', 'ps-card in' + (k === sc.focus ? ' tap hl' : ''), [
        h('span', 'ps-ph', [pic(it.img), it.badge ? h('em', 'ps-badge', it.badge) : null]),
        h('b', null, it.name),
        it.price != null ? h('span', 'ps-price', [typeof it.price === 'number' ? fcfa(it.price) : it.price, it.unit ? h('small', null, ' ' + it.unit) : null]) : null
      ], { i: k + 1 }));
    });
  };

  // La fiche d'un produit : le prix s'affiche, le client appuie, son message est prêt
  B.product = function (body, sc, site, el) {
    body.appendChild(h('span', 'ps-pimg in', pic(sc.img), { i: 0 }));
    body.appendChild(h('b', 'ps-pname in', sc.name, { i: 1 }));
    body.appendChild(h('span', 'ps-pprice in', [h('b', null, '0', { 'data-to': sc.price, 'data-at': 1 }), h('span', null, '~FCFA'), sc.unit ? h('small', null, sc.unit) : null], { i: 2 }));
    if (sc.detail) body.appendChild(h('span', 'ps-pdet in', sc.detail, { i: 3 }));
    body.appendChild(btn(sc.cta.label, { ch: sc.cta.ch, cls: 'in tap', i: 4 }));
    var s = sc.sheet;
    var mail = s.ch === 'mail';
    el.appendChild(h('div', 'ps-sheet is-' + s.ch, [
      h('span', 'ps-grab'),
      h('span', 'ps-sh-h', [h('span', 'ps-sh-ic', ic(mail ? 'mail' : 'whatsapp')), h('span', null, [h('b', null, s.to || site.name), h('small', null, mail ? 'Nouveau message' : 'WhatsApp')])]),
      h('span', 'ps-bub', s.msg),
      h('span', 'ps-send tap4', [h('span', null, 'Envoyer'), ic('send')])
    ]));
  };

  // Le plan : l'épingle tombe, l'itinéraire se trace, la fiche du lieu monte
  B.map = function (body, sc, site) {
    var map = body.appendChild(h('div', 'ps-map in', null, { i: 1 }));
    map.innerHTML =
      '<svg viewBox="0 0 200 150" aria-hidden="true">' +
      '<rect width="200" height="150" fill="#eef1e8"/>' +
      '<path d="M-5 120c22-8 44 4 62 16 12 8 20 10 30 19H-5z" fill="#cfe3f3"/>' +
      '<rect x="138" y="96" width="44" height="28" rx="6" fill="#d9ead0"/>' +
      '<g fill="#e3e7de"><rect x="10" y="10" width="44" height="34" rx="4"/><rect x="92" y="8" width="26" height="36" rx="4"/>' +
      '<rect x="150" y="8" width="42" height="30" rx="4"/><rect x="92" y="76" width="34" height="26" rx="4"/><rect x="10" y="66" width="44" height="22" rx="4"/></g>' +
      '<g class="rd"><path d="M-5 62C40 58 80 66 120 56S180 44 205 46"/><path d="M80-5C76 40 70 90 62 155"/><path d="M100 155C110 120 140 96 205 92"/></g>' +
      '<g class="rd2"><path d="M-5 100C30 96 50 104 70 100"/><path d="M124 55C128 30 130 12 132-5"/><path d="M150 51C156 70 162 86 168 96"/><path d="M20-5C24 20 26 40 30 60"/></g>' +
      '<path class="rt" pathLength="1" d="M24 99C38 98 52 103 68 100C70 88 72 74 74 63C96 62 112 60 124 55C134 52 142 51 150 51"/>' +
      '<text x="14" y="84" class="lbl">' + sc.labels[0] + '</text><text x="128" y="78" class="lbl">' + sc.labels[1] + '</text>' +
      '</svg>';
    map.appendChild(h('span', 'ps-me'));
    map.appendChild(h('span', 'ps-pin', ic('map-pin')));
    body.appendChild(h('div', 'ps-mcard in3', [
      h('b', null, site.name),
      h('span', null, [ic('map-pin'), sc.place]),
      h('span', 'is-ok', [ic('clock'), sc.hours]),
      btn('Itinéraire · ' + sc.eta, { icon: 'navigation', cls: 'tap4' })
    ]));
  };

  // Les quartiers livrés, puis le suivi de la commande
  B.delivery = function (body, sc) {
    if (sc.sub) body.appendChild(h('p', 'ps-sub in', sc.sub, { i: 1 }));
    var ul = body.appendChild(h('ul', 'ps-zones'));
    sc.zones.forEach(function (z, k) {
      ul.appendChild(h('li', 'in' + (k === sc.focus ? ' tap hl' : ''), [ic('map-pin'), h('b', null, z[0]), h('span', null, z[1]), h('em', /demain/i.test(z[2]) ? 'is-later' : null, z[2])], { i: k + 2 }));
    });
    body.appendChild(h('div', 'ps-track in3', [h('span', 'ps-tk-ic', ic('truck')), h('span', null, [h('b', null, sc.track[0]), h('small', null, sc.track[1])]), h('i', 'ps-tk-bar', h('i'))]));
  };

  // Le menu en photos, avec les prix
  B.menu = function (body, sc) {
    body.appendChild(h('div', 'ps-cats in', sc.cats.map(function (c, k) { return h('span', k ? null : 'is-on', c); }), { i: 1 }));
    var ul = body.appendChild(h('ul', 'ps-dishes'));
    sc.items.forEach(function (d, k) {
      ul.appendChild(h('li', 'in' + (k === sc.focus ? ' tap hl' : ''), [h('span', 'ps-dish', pic(d.img)), h('span', null, [h('b', null, d.name), h('small', null, d.sub)]), h('span', 'ps-mp', fcfa(d.price))], { i: k + 2 }));
    });
  };

  // Réservation : des dates (hôtel), un jour puis une heure (cabinet, coach), ou une heure (restaurant)
  B.booking = function (body, sc) {
    if (sc.mode === 'range') {
      body.appendChild(h('div', 'ps-cal-h in', [h('b', null, sc.month), h('span', null, [ic('chevron-left'), ic('chevron-right')])], { i: 1 }));
      var grid = body.appendChild(h('div', 'ps-cal in', null, { i: 2 }));
      ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (d) { grid.appendChild(h('span', 'is-dow', d)); });
      for (var k = 0; k < sc.offset; k++) grid.appendChild(h('span', 'is-pad'));
      for (var d = 1; d <= sc.days; d++) {
        var c = 'ps-d';
        if (sc.full.indexOf(d) > -1) c += ' is-full';
        if (d === sc.from) c += ' is-from tap';
        if (d === sc.to) c += ' is-to';
        if (d > sc.from && d < sc.to) c += ' is-mid';
        grid.appendChild(h('span', c, String(d)));
      }
      body.appendChild(h('div', 'ps-sum in3', [h('span', null, [h('b', null, sc.sum[0]), h('small', null, sc.sum[1])]), btn(sc.cta, { cls: 'tap4' })]));
      return;
    }
    if (sc.week) {
      if (sc.sub) body.appendChild(h('p', 'ps-sub in', sc.sub, { i: 1 }));
      var week = body.appendChild(h('div', 'ps-week in', null, { i: 2 }));
      sc.week.forEach(function (w, k) {
        week.appendChild(h('span', 'ps-wd' + (k === sc.day ? ' is-pick tap' : ''), [h('small', null, w[0]), h('b', null, w[1])]));
      });
      body.appendChild(h('p', 'ps-sub2 in2', 'Créneaux libres'));
    } else {
      body.appendChild(h('div', 'ps-chips in', sc.chips.map(function (c) { return h('span', 'ps-chip', [ic(c[0]), c[1]]); }), { i: 1 }));
      body.appendChild(h('p', 'ps-sub2 in', sc.sub, { i: 2 }));
    }
    var slots = body.appendChild(h('div', 'ps-slots'));
    var late = !!sc.week;
    sc.slots.forEach(function (s, k) {
      var c = 'ps-slot ' + (late ? 'in2' : 'in');
      if (sc.taken && sc.taken.indexOf(k) > -1) c += ' is-off';
      if (k === sc.slot) c += ' is-pick ' + (late ? 'tap3' : 'tap');
      slots.appendChild(h('span', c, s, { i: late ? k : k + 3 }));
    });
    if (!late) body.appendChild(btn(sc.cta, { cls: 'in tap3', ch: sc.ch, i: sc.slots.length + 3 }));
    body.appendChild(okCard(sc.ok, 'in4'));
  };

  // Un formulaire qui se remplit, puis la demande part par e-mail
  B.form = function (body, sc, site, el) {
    if (sc.sub) body.appendChild(h('p', 'ps-sub in', sc.sub, { i: 1 }));
    var at = 450;
    sc.fields.forEach(function (f, k) {
      var typed = h('span', 'ps-typed', '', { 'data-type': f[1], 'data-at': 1, 'data-delay': at });
      at += typeTime(f[1]) + 160;
      body.appendChild(h('label', 'ps-f in', [h('small', null, f[0]), h('span', 'ps-in', [typed, h('i', 'ps-caret')])], { i: k + 2 }));
    });
    body.appendChild(btn(sc.cta, { ch: sc.ch, cls: 'in tap3', i: sc.fields.length + 2 }));
    el.appendChild(h('div', 'ps-done', [h('span', 'ps-done-ic', ic(sc.ch === 'mail' ? 'mail' : 'check')), h('b', null, sc.done[0]), h('small', null, sc.done[1])]));
    // les temps suivent la frappe : on n'appuie sur « Envoyer » qu'une fois tout rempli
    var end = BEATS[0] + at;
    el.beats = [BEATS[0], Math.min(BEATS[1], end), Math.max(BEATS[2], end + 250), Math.max(BEATS[3], end + 1050)];
  };

  // La boîte de réception de l'entreprise : la demande arrive, on l'ouvre
  B.inbox = function (body, sc) {
    var ul = body.appendChild(h('ul', 'ps-mails'));
    var f = sc.fresh;
    ul.appendChild(h('li', 'ps-mail is-new tap3', h('span', 'ps-mail-in', [h('span', 'ps-av', f.av), h('span', 'ps-mail-t', [h('b', null, f.from), h('span', null, f.subject), h('small', null, f.preview)]), h('time', null, f.time)])));
    sc.mails.forEach(function (m, k) {
      ul.appendChild(h('li', 'ps-mail in', h('span', 'ps-mail-in', [h('span', 'ps-av', m.av, { style: '--h:' + m.hue }), h('span', 'ps-mail-t', [h('b', null, m.from), h('span', null, m.subject)]), h('time', null, m.time)]), { i: k + 1 }));
    });
    var o = sc.open;
    body.appendChild(h('div', 'ps-open', [
      h('span', 'ps-back', [ic('chevron-left'), 'Réception']),
      h('b', 'ps-open-t', o.title),
      h('dl', null, o.rows.map(function (r) { return h('div', null, [h('dt', null, r[0]), h('dd', null, r[1])]); })),
      btn(o.cta, { ch: 'mail', cls: 'tap4' })
    ]));
  };

  // Une liste (services, spécialités, frais, dates) ; un total qui se calcule
  B.list = function (body, sc) {
    if (sc.sub) body.appendChild(h('p', 'ps-sub in', sc.sub, { i: 1 }));
    var ul = body.appendChild(h('ul', 'ps-list'));
    sc.rows.forEach(function (r, k) {
      var lead = r.date ? h('span', 'ps-date', [h('b', null, r.date[0]), h('small', null, r.date[1])]) : h('span', 'ps-li-ic', ic(r.ic));
      ul.appendChild(h('li', 'in' + (k === sc.focus ? ' tap hl' : ''), [lead, h('span', null, [h('b', null, r.t), r.s ? h('small', null, r.s) : null]), r.v ? h('em', null, r.v) : null], { i: k + 2 }));
    });
    if (sc.total) {
      body.appendChild(h('div', 'ps-total in3', [h('span', null, sc.total[0]), h('b', null, [h('span', null, '0', { 'data-to': sc.total[1], 'data-at': 3 }), '~FCFA'])]));
    }
  };

  // Une équipe (initiales, pas de visages inventés) ou des contacts par service
  B.team = function (body, sc) {
    if (sc.intro) body.appendChild(h('p', 'ps-intro in', sc.intro, { i: 1 }));
    var ul = body.appendChild(h('ul', 'ps-team'));
    sc.people.forEach(function (p, k) {
      ul.appendChild(h('li', 'in' + (k === sc.focus ? ' tap hl' : ''), [
        h('span', 'ps-av', p.av || initials(p.n), { style: '--h:' + (p.hue || 210) }),
        h('span', null, [h('b', null, p.n), h('small', null, p.r), p.mail ? h('span', 'ps-mailto', [ic('mail'), p.mail]) : null]),
        p.chip ? h('em', null, p.chip) : null
      ], { i: k + 2 }));
    });
  };

  // Infos pratiques et urgences : un appui sur le bouton, et l'appel part
  B.call = function (body, sc, site, el) {
    body.appendChild(h('div', 'ps-urg in', [h('span', 'ps-urg-ic', ic('activity')), h('span', null, [h('b', null, sc.urg[0]), h('small', null, sc.urg[1])])], { i: 1 }));
    var ul = body.appendChild(h('ul', 'ps-hours'));
    sc.hours.forEach(function (r, k) { ul.appendChild(h('li', 'in', [h('span', null, r[0]), h('b', null, r[1])], { i: k + 2 })); });
    body.appendChild(btn(sc.cta, { ch: 'call', cls: 'in tap', i: sc.hours.length + 2 }));
    el.appendChild(h('div', 'ps-calling', [h('span', 'ps-av is-big', site.short), h('b', null, site.name), h('small', null, 'Appel en cours…'), h('span', 'ps-hang', ic('phone'))]));
  };

  // Un don : la jauge se remplit, le montant choisi dit ce qu'il finance
  B.donate = function (body, sc) {
    body.appendChild(h('div', 'ps-proj in', [h('span', 'ps-proj-img', pic(sc.img)), h('span', null, [h('b', null, sc.title), h('small', null, sc.goal)])], { i: 1 }));
    body.appendChild(h('div', 'ps-prog in', h('i', null, null, { style: '--p:' + sc.p }), { i: 2 }));
    body.appendChild(h('p', 'ps-prog-l in', [h('b', null, [h('span', null, '0', { 'data-to': sc.raised, 'data-at': 1 }), '~FCFA']), ' collectés sur ' + sc.target], { i: 3 }));
    body.appendChild(h('div', 'ps-amts in', sc.amounts.map(function (a, k) { return h('span', k === sc.pick ? 'is-pick tap' : null, a); }), { i: 4 }));
    body.appendChild(h('p', 'ps-impact in2', [ic('heart'), h('span', null, sc.impact)]));
    body.appendChild(btn(sc.cta, { icon: 'smartphone', cls: 'in3 tap4' }));
  };

  // Les offres et leurs prix ; le client choisit
  B.plans = function (body, sc) {
    var wrap = body.appendChild(h('div', 'ps-plans'));
    sc.plans.forEach(function (p, k) {
      wrap.appendChild(h('div', 'ps-plan in' + (k === sc.focus ? ' tap hl' : ''), [
        h('span', null, [h('b', null, p.n), h('small', null, p.f)]),
        h('span', 'ps-plan-p', [h('b', null, fcfa(p.price)), h('small', null, p.unit)])
      ], { i: k + 1 }));
    });
    if (sc.cta) body.appendChild(btn(sc.cta, { ch: sc.ch, cls: 'in3 tap4' }));
  };

  // Une scène complète : barre d'adresse et en-tête du site (ou d'une application), puis la page
  function build(sc, site) {
    // ps-t-… : le type de la scène (ps-grid, ps-list… sont des blocs à l'intérieur)
    var el = h('div', 'ps pb ps-t-' + sc.type);
    el.style.setProperty('--ac', site.ac);
    if (sc.app) el.appendChild(appBar(sc.app));
    else {
      el.appendChild(urlBar(site, sc.path));
      el.appendChild(siteHead(site));
    }
    var body = el.appendChild(h('div', 'ps-body'));
    if (sc.page) body.appendChild(h('p', 'ps-h in', sc.page, { i: 0 }));
    B[sc.type](body, sc, site, el);
    return el;
  }

  /* ---------------------------------------------- les métiers et leurs scènes */
  // Chaque scène suit, dans l'ordre, une question du modèle <template id="p-secteur-…">.
  // cap : la légende en deux temps (la 2e partie surlignée) ; pop : la carte qui sort du téléphone.

  var JAN = { month: 'Janvier 2027', offset: 4, days: 31 }; // le 1er janvier 2027 est un vendredi
  var WEEK = [['Lun', '11'], ['Mar', '12'], ['Mer', '13'], ['Jeu', '14'], ['Ven', '15']];

  var SECTORS = {
    'secteur-commerce': {
      site: { name: 'Pagnes Élégance', short: 'PE', url: 'pagnes-elegance.cm', ac: '#a3165a' },
      scenes: [
        { type: 'grid', page: 'Catalogue', path: '/catalogue', cap: ['Votre stock,', 'en photos.'],
          items: [
            { img: U + 'pagne-1.webp', name: 'Super wax 6~yards', price: 25000 },
            { img: U + 'pagne-2.webp', name: 'Wax hollandais', price: 18000 },
            { img: U + 'pagne-3.webp', name: 'Pagne 8~Mars', price: 7500, badge: 'Plus que~3' },
            { img: U + 'pagne-4.webp', name: 'Wax java', price: 12000, badge: 'Nouveau' }
          ], focus: 2,
          pop: { img: U + 'pagne-3.webp', t: 'Pagne 8~Mars', s: 'En stock : plus que~3', tag: '7~500~FCFA' } },
        { type: 'product', page: 'Super wax 6~yards', path: '/super-wax', cap: ['Le prix,', 'sans avoir à demander.'],
          img: U + 'pagne-1-480.webp', name: 'Super wax, 6~yards', price: 25000, detail: '100~% coton · 5,5~mètres',
          cta: { ch: 'wa', label: 'Commander sur WhatsApp' },
          sheet: { ch: 'wa', msg: 'Bonjour, je veux le Super wax 6~yards à 25~000~FCFA. Il est disponible~?' },
          pop: { ic: 'whatsapp', ch: 'wa', t: 'Le message est prêt', s: 'Votre client n\'a plus qu\'à l\'envoyer' } },
        { type: 'map', page: 'Plan d\'accès', path: '/acces', cap: ['Le chemin,', 'jusqu\'à votre porte.'],
          labels: ['Bonamoussadi', 'Kotto'], place: 'Carrefour Kotto, Bonamoussadi', hours: 'Ouvert jusqu\'à 19~h', eta: '12~min',
          pop: { ic: 'navigation', t: '12~min en taxi', s: 'Carrefour Kotto, Bonamoussadi' } },
        { type: 'delivery', page: 'Livraison', path: '/livraison', cap: ['La livraison,', 'quartier par quartier.'], sub: 'Livraison à Douala',
          zones: [['Bonamoussadi', '500~FCFA', 'Aujourd\'hui'], ['Akwa', '1~000~FCFA', 'Aujourd\'hui'], ['Makepe', '1~000~FCFA', 'Aujourd\'hui'], ['Bonabéri', '2~000~FCFA', 'Demain']],
          focus: 1, track: ['Commandé avant 18~h', 'livré le jour même'],
          pop: { ic: 'truck', t: 'Akwa : 1~000~FCFA', s: 'Livré aujourd\'hui' } }
      ]
    },

    'secteur-hotel': {
      site: { name: 'Hôtel Les Palmiers', short: 'LP', url: 'hotel-lespalmiers.cm', ac: '#0f6e6a' },
      scenes: [
        { type: 'booking', mode: 'range', page: 'Réservation', path: '/reserver', cap: ['Les chambres libres,', 'date par date.'],
          month: JAN.month, offset: JAN.offset, days: JAN.days, full: [8, 9, 22, 23], from: 12, to: 14,
          sum: ['12 → 14~janvier', '2~nuits · 3~chambres libres'], cta: 'Réserver',
          pop: { ic: 'calendar-check', t: 'Libre du 12 au 14~janvier', s: '3~chambres disponibles', tag: '2~nuits' } },
        { type: 'grid', page: 'Chambres', path: '/chambres', cap: ['Chaque chambre,', 'avec son prix.'],
          items: [
            { img: R + 'ch-standard-480.webp', name: 'Standard', price: 25000, unit: '/ nuit' },
            { img: R + 'ch-confort-480.webp', name: 'Confort', price: 35000, unit: '/ nuit' },
            { img: R + 'ch-suite-480.webp', name: 'Suite vue mer', price: 55000, unit: '/ nuit', badge: 'Vue mer' },
            { img: IMG + 'hero-hotel-360.webp', name: 'Familiale', price: 45000, unit: '/ nuit' }
          ], focus: 2,
          pop: { img: R + 'ch-suite-480.webp', t: 'Suite vue mer', s: 'Petit-déjeuner compris', tag: '55~000~FCFA' } },
        { type: 'list', page: 'Services', path: '/services', cap: ['Navette, piscine, Wi-Fi :', 'tout est écrit.'], sub: 'Compris dans votre séjour',
          rows: [
            { ic: 'car', t: 'Navette aéroport', s: 'Depuis Douala, sur demande' },
            { ic: 'coffee', t: 'Petit-déjeuner', s: 'De 6~h~30 à 10~h' },
            { ic: 'wifi', t: 'Wi-Fi gratuit', s: 'Dans toutes les chambres' },
            { ic: 'waves', t: 'Piscine', s: 'Ouverte de 8~h à 20~h' }
          ], focus: 0,
          pop: { ic: 'car', t: 'Navette depuis Douala', s: 'Réservée avec la chambre' } },
        { type: 'inbox', app: { icon: 'inbox', title: 'Boîte de réception', sub: 'reservation@hotel-lespalmiers.cm' },
          cap: ['La réservation', 'arrive par e-mail.'],
          fresh: { av: 'LP', from: 'Votre site', subject: 'Nouvelle réservation : Confort', preview: '12 → 14~janvier · 2~adultes', time: '14:32' },
          mails: [
            { av: 'OT', hue: 30, from: 'Office du tourisme', subject: 'Salon de Kribi', time: '11:05' },
            { av: 'SB', hue: 280, from: 'Sylvie B.', subject: 'Re : séminaire de mars', time: 'Hier' },
            { av: 'JE', hue: 160, from: 'Jean E.', subject: 'Facture, chambre~12', time: 'Hier' }
          ],
          open: { title: 'Nouvelle réservation : Chambre Confort', rows: [['Arrivée', 'Mardi 12~janvier'], ['Départ', 'Jeudi 14~janvier'], ['Personnes', '2~adultes'], ['Demande', 'Navette depuis l\'aéroport']], cta: 'Confirmer par e-mail' },
          pop: { ic: 'mail', ch: 'mail', t: 'Nouvelle réservation', s: 'Chambre Confort, 12 → 14~janvier' } }
      ]
    },

    'secteur-restaurant': {
      site: { name: 'Le Baobab', short: 'LB', url: 'lebaobab.cm', ac: '#b4530a' },
      scenes: [
        { type: 'menu', page: 'Menu', path: '/menu', cap: ['Le menu et les prix,', 'en photos.'], cats: ['Plats', 'Grillades', 'Boissons'],
          items: [
            { img: R + 'ndole-360.webp', name: 'Ndolè aux crevettes', sub: 'Plantain mûr ou miondo', price: 4500 },
            { img: R + 'poulet-360.webp', name: 'Poulet DG', sub: 'Plantain frit, légumes', price: 6000 },
            { img: R + 'poisson-360.webp', name: 'Poisson braisé', sub: 'Bâton de manioc, piment', price: 5500 },
            { img: R + 'soya-360.webp', name: 'Soya de bœuf', sub: 'Oignons, piment', price: 2000 }
          ], focus: 0,
          pop: { img: R + 'ndole-360.webp', t: 'Ndolè aux crevettes', s: 'Le plat du jour', tag: '4~500~FCFA' } },
        { type: 'booking', mode: 'slots', page: 'Réservation', path: '/reserver', cap: ['Une table ce soir,', 'en deux gestes.'],
          chips: [['calendar', 'Ce soir'], ['users', '4~personnes']], sub: 'Choisissez l\'heure',
          slots: ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30'], taken: [1], slot: 2, cta: 'Réserver la table', ch: 'wa',
          ok: ['Demande envoyée', 'Ce soir à 20~h, 4~personnes', 'whatsapp'],
          pop: { ic: 'calendar-check', t: 'Table pour 4 à 20~h', s: 'La demande arrive sur votre WhatsApp' } },
        { type: 'delivery', page: 'Commande', path: '/commander', cap: ['Livré chez vous,', 'encore chaud.'], sub: 'Livraison à Douala',
          zones: [['Akwa', '1~000~FCFA', '30~min'], ['Bonapriso', '1~000~FCFA', '35~min'], ['Bonamoussadi', '1~500~FCFA', '45~min'], ['Makepe', '1~500~FCFA', '45~min']],
          focus: 0, track: ['Commande reçue à 12~h~10', 'En route, arrivée vers 12~h~40'],
          pop: { ic: 'truck', t: 'Akwa : 30~minutes', s: 'Livraison 1~000~FCFA' } },
        { type: 'form', page: 'Événements', path: '/evenements', cap: ['Anniversaires, mariages :', 'le devis par e-mail.'], sub: 'Demande de devis traiteur',
          fields: [['Événement', 'Anniversaire'], ['Invités', '40~personnes'], ['Date', 'Samedi 23~janvier']],
          ch: 'mail', cta: 'Envoyer la demande', done: ['Demande envoyée', 'par e-mail à evenements@lebaobab.cm'],
          pop: { ic: 'mail', ch: 'mail', t: 'Demande de devis', s: 'Anniversaire, 40~personnes' } }
      ]
    },

    'secteur-sante': {
      site: { name: 'Clinique La Source', short: 'CS', url: 'clinique-lasource.cm', ac: '#0b7285' },
      scenes: [
        { type: 'list', page: 'Spécialités', path: '/specialites', cap: ['Vos soins,', 'expliqués simplement.'],
          rows: [
            { ic: 'stethoscope', t: 'Médecine générale', s: 'Du lundi au samedi' },
            { ic: 'baby', t: 'Pédiatrie', s: 'Consultations le jeudi' },
            { ic: 'heart-pulse', t: 'Gynécologie', s: 'Suivi de grossesse' },
            { ic: 'eye', t: 'Ophtalmologie', s: 'Sur rendez-vous' }
          ], focus: 1,
          pop: { ic: 'baby', t: 'Pédiatrie', s: 'Consultations tous les jeudis' } },
        { type: 'team', page: 'Équipe', path: '/equipe', cap: ['Ceux qui vous soignent,', 'présentés.'], intro: 'Une équipe de 12 soignants, présents 7~jours sur~7.',
          people: [
            { n: 'Dr~A.~Nkoulou', r: 'Médecin généraliste', chip: 'Lun–sam', hue: 200 },
            { n: 'Dr~M.~Fotso', r: 'Pédiatre', chip: 'Jeudi', hue: 330 },
            { n: 'Dr~P.~Ekotto', r: 'Gynécologue', chip: 'Mar, ven', hue: 150 }
          ], focus: 1,
          pop: { av: 'MF', hue: 330, t: 'Dr~M.~Fotso', s: 'Pédiatre, consulte le jeudi' } },
        { type: 'booking', mode: 'day', page: 'Rendez-vous', path: '/rendez-vous', cap: ['Le rendez-vous,', 'pris en ligne.'], sub: 'Pédiatrie · Dr~M.~Fotso',
          week: WEEK, day: 3, slots: ['08:30', '09:15', '10:00', '11:30', '15:00', '16:30'], taken: [1, 4], slot: 2,
          ok: ['Rendez-vous confirmé', 'Jeudi 14~janvier à 10~h, par e-mail'],
          pop: { ic: 'calendar-check', t: 'Jeudi 14~janvier, 10~h', s: 'Confirmé par e-mail' } },
        { type: 'call', page: 'Infos pratiques', path: '/infos', cap: ['Une urgence~?', 'Un seul geste.'],
          urg: ['Urgences 24~h/24', '7~jours sur~7'],
          hours: [['Consultations', '7~h~30 – 18~h'], ['Samedi', '8~h – 13~h'], ['Laboratoire', '7~h – 15~h'], ['Pharmacie', '24~h/24']],
          cta: 'Appeler les urgences',
          pop: { ic: 'phone', ch: 'call', t: 'Un appui, l\'appel part', s: 'Depuis le bouton du site' } }
      ]
    },

    'secteur-ecole': {
      site: { name: 'L\'Iroko', short: 'IK', url: 'iroko-ecole.cm', ac: '#1f6f43' },
      scenes: [
        { type: 'grid', page: 'Formations', path: '/formations', cap: ['Chaque cycle,', 'présenté.'],
          items: [
            { img: E + 'cy-mat-480.webp', name: 'Maternelle', price: 'Dès 3~ans' },
            { img: E + 'cy-prim-480.webp', name: 'Primaire', price: 'De la SIL au CM2' },
            { img: E + 'cy-sec-480.webp', name: 'Secondaire', price: 'De la 6e à la Tle' },
            { img: E + 'cy-adu-480.webp', name: 'Cours du soir', price: 'Pour adultes' }
          ], focus: 1,
          pop: { img: E + 'cy-prim-480.webp', t: 'Primaire bilingue', s: 'De la SIL au CM2' } },
        { type: 'list', page: 'Frais de scolarité', path: '/frais', cap: ['Les frais,', 'sans surprise.'], sub: 'Primaire, pour une année',
          rows: [
            { ic: 'file-text', t: 'Inscription', v: '25~000' },
            { ic: 'book-open', t: 'Scolarité', s: 'En 3~tranches', v: '350~000' },
            { ic: 'users', t: 'Fratrie', s: 'Dès le 2e enfant', v: '−10~%' }
          ], focus: 1, total: ['Total de la 1re année', 375000],
          pop: { ic: 'wallet', t: 'Payable en 3~tranches', s: 'Septembre, janvier et avril' } },
        { type: 'form', page: 'Pré-inscription', path: '/inscription', cap: ['L\'inscription,', 'en ligne.'],
          fields: [['Élève', 'Nathan Ekotto'], ['Classe', 'CM1'], ['Parent', 'Mme Ekotto']],
          ch: 'mail', cta: 'Envoyer le dossier', done: ['Dossier reçu', 'par e-mail au secrétariat'],
          pop: { ic: 'mail', ch: 'mail', t: 'Nouvelle pré-inscription', s: 'CM1, reçue par e-mail' } },
        { type: 'list', page: 'Calendrier', path: '/actualites', cap: ['Les dates clés,', 'au même endroit.'],
          rows: [
            { date: ['7', 'sept.'], t: 'Rentrée', s: 'Lundi 7~septembre 2026' },
            { date: ['7', 'déc.'], t: 'Examens', s: 'Du 7 au 11~décembre' },
            { date: ['29', 'mai'], t: 'Fête de l\'école', s: 'Samedi 29~mai 2027' },
            { date: ['2', 'juil.'], t: 'Résultats', s: 'Publiés sur le site' }
          ], focus: 2,
          pop: { ic: 'calendar', t: 'Fête de l\'école', s: 'Samedi 29~mai 2027' } }
      ]
    },

    'secteur-entreprise': {
      site: { name: 'Atlas Conseil', short: 'AC', url: 'atlas-conseil.cm', ac: '#1e3a8a' },
      scenes: [
        { type: 'list', page: 'Services', path: '/services', cap: ['Vos services,', 'clairement expliqués.'],
          rows: [
            { ic: 'file-text', t: 'Comptabilité et fiscalité', s: 'Tenue, déclarations, bilan' },
            { ic: 'shield-check', t: 'Audit', s: 'Comptes annuels' },
            { ic: 'users', t: 'Paie et social', s: 'Bulletins et CNPS' },
            { ic: 'graduation-cap', t: 'Formation', s: 'Vos équipes, sur site' }
          ], focus: 0,
          pop: { ic: 'file-text', t: 'Comptabilité et fiscalité', s: 'Tenue, déclarations et bilan' } },
        { type: 'grid', page: 'Références', path: '/references', cap: ['Vos références', 'parlent pour vous.'],
          items: [
            { img: IMG + 'hero-entreprise-360.webp', name: 'Audit annuel', price: 'Distribution' },
            { img: IMG + 'hero-pme-360.webp', name: 'Paie de 120 salariés', price: 'Industrie' },
            { img: IMG + 'hero-conseil-360.webp', name: 'Création de société', price: 'Services' },
            { img: IMG + 'hero-formation-360.webp', name: 'Formation Excel', price: 'Banque' }
          ], focus: 1,
          pop: { img: IMG + 'hero-pme-360.webp', t: 'Paie de 120 salariés', s: 'Industrie, depuis 2023' } },
        { type: 'form', page: 'Demande de devis', path: '/devis', cap: ['Le devis,', 'demandé par e-mail.'],
          fields: [['Société', 'Distribution du Littoral'], ['Besoin', 'Tenue de comptabilité'], ['Effectif', '25~salariés']],
          ch: 'mail', cta: 'Envoyer la demande', done: ['Demande envoyée', 'à commercial@atlas-conseil.cm'],
          pop: { ic: 'mail', ch: 'mail', t: 'Demande de devis', s: 'Arrivée dans votre boîte e-mail' } },
        { type: 'team', page: 'Contacts', path: '/contact', cap: ['La bonne personne,', 'du premier coup.'],
          people: [
            { n: 'Service commercial', r: 'Devis et nouveaux clients', mail: 'commercial@atlas-conseil.cm', av: 'SC', hue: 225 },
            { n: 'Comptabilité', r: 'Clients sous contrat', mail: 'compta@atlas-conseil.cm', av: 'CO', hue: 160 },
            { n: 'Direction', r: 'Partenariats', mail: 'direction@atlas-conseil.cm', av: 'DI', hue: 25 }
          ], focus: 0,
          pop: { ic: 'mail', ch: 'mail', t: 'commercial@atlas-conseil.cm', s: 'Le contact pour un devis' } }
      ]
    },

    'secteur-ong': {
      site: { name: 'La Ferme Renaissance', short: 'FR', url: 'ferme-renaissance.org', ac: '#3d7a1f' },
      scenes: [
        { type: 'team', page: 'Qui sommes-nous', path: '/mission', cap: ['Votre mission,', 'en une phrase.'],
          intro: 'Redonner un métier aux jeunes, par le travail de la terre et du bois.',
          people: [
            { n: 'Pauline Abena', r: 'Coordinatrice', hue: 100 },
            { n: 'Samuel Mvondo', r: 'Formateur maraîchage', hue: 35 },
            { n: 'Grâce Etoundi', r: 'Dons et bénévoles', hue: 200 }
          ], focus: 0,
          pop: { av: 'PA', hue: 100, t: 'Pauline Abena', s: 'Coordinatrice du projet' } },
        { type: 'grid', page: 'Projets', path: '/projets', cap: ['Vos projets,', 'chiffres à l\'appui.'],
          items: [
            { img: U + 'ferme-serre.webp', name: 'La serre', price: '2~récoltes par an' },
            { img: U + 'ferme-maraichage.webp', name: 'Maraîchage', price: '30~jeunes formés' },
            { img: U + 'ferme-cuisine.webp', name: 'Cantine', price: '200~repas par mois' },
            { img: U + 'ferme-menuiserie.webp', name: 'Menuiserie', price: '12~apprentis' }
          ], focus: 1,
          pop: { img: U + 'ferme-maraichage.webp', t: 'Maraîchage', s: '30~jeunes formés cette année' } },
        { type: 'donate', page: 'Faire un don', path: '/don', cap: ['Chaque don,', 'avec son effet.'],
          img: U + 'ferme-cuisine.webp', title: 'Cantine solidaire', goal: 'Objectif de l\'année', p: .64, raised: 640000, target: '1~000~000',
          amounts: ['2~000', '5~000', '10~000'], pick: 1, impact: '5~000~FCFA = 10~repas servis', cta: 'Donner par Mobile Money',
          pop: { ic: 'heart-handshake', t: '5~000~FCFA', s: '= 10~repas servis', tag: '64~%' } },
        { type: 'form', page: 'Nous rejoindre', path: '/rejoindre', cap: ['Les bénévoles', 'vous écrivent.'],
          fields: [['Nom', 'Arnaud Mbarga'], ['Disponible', 'Le samedi'], ['Compétence', 'Menuiserie']],
          ch: 'mail', cta: 'Je deviens bénévole', done: ['Candidature reçue', 'par e-mail, par l\'association'],
          pop: { ic: 'users', t: 'Un nouveau bénévole', s: 'Disponible le samedi' } }
      ]
    },

    'secteur-startup': {
      site: { name: 'APEX Coaching', short: 'AX', url: 'apex-coaching.cm', ac: '#d9480f' },
      scenes: [
        { type: 'list', page: 'Coach sportif à Douala', path: '', cap: ['Ce que vous faites,', 'en quelques lignes.'],
          rows: [
            { ic: 'zap', t: 'Coaching personnalisé', s: 'Un programme fait pour vous' },
            { ic: 'users', t: 'Cours collectifs', s: 'En petit groupe' },
            { ic: 'laptop', t: 'Programme à distance', s: 'Suivi en ligne' }
          ], focus: 0,
          pop: { ic: 'zap', t: 'Coaching personnalisé', s: 'Un programme fait pour vous' } },
        { type: 'grid', page: 'Réalisations', path: '/realisations', cap: ['Votre travail,', 'en images.'],
          items: [
            { img: U + 'apex-perso.webp', name: 'Coaching privé', price: '12~semaines' },
            { img: U + 'apex-groupe.webp', name: 'Cours collectifs', price: 'Mardi et jeudi' },
            { img: U + 'apex-online.webp', name: 'En plein air', price: 'Samedi matin' },
            { img: U + 'apex-galerie.webp', name: 'Boxe', price: 'Tous niveaux' }
          ], focus: 0,
          pop: { img: U + 'apex-perso.webp', t: 'Coaching privé', s: 'Un programme de 12~semaines' } },
        { type: 'plans', page: 'Offres', path: '/offres', cap: ['Vos tarifs,', 'sans détour.'],
          plans: [
            { n: 'Cours collectif', f: 'En petit groupe', price: 5000, unit: 'la séance' },
            { n: 'Coaching personnalisé', f: 'Un coach pour vous seul', price: 12500, unit: 'la séance' },
            { n: 'Programme à distance', f: 'Suivi en ligne', price: 25000, unit: 'par mois' }
          ], focus: 1, cta: 'Réserver sur WhatsApp', ch: 'wa',
          pop: { ic: 'wallet', t: '12~500~FCFA la séance', s: 'Coaching personnalisé' } },
        { type: 'booking', mode: 'day', page: 'Contact', path: '/contact', cap: ['L\'appel découverte,', 'réservé en ligne.'], sub: 'Appel découverte, 20~minutes',
          week: WEEK, day: 2, slots: ['12:00', '12:30', '17:00', '17:30', '18:00', '18:30'], taken: [0, 4], slot: 3,
          ok: ['Rendez-vous réservé', 'Mercredi 13~janvier, 17~h~30, invitation par e-mail'],
          pop: { ic: 'calendar-check', t: 'Mercredi 13~janvier', s: '17~h~30, invitation par e-mail' } }
      ]
    }
  };

  /* ------------------------------------------------------- le téléphone */

  function phone() {
    var view = h('div', 'ph-view');
    var el = h('div', 'ph', h('div', 'ph-scr', [
      h('div', 'ph-status', [h('b', null, '14:32'), h('i', 'ph-island'), h('span', 'ph-sys', [h('i', 'ph-net'), h('i', 'ph-bat')])]),
      view
    ]), { 'aria-hidden': 'true' });
    return { el: el, view: view };
  }

  // La légende : chaque mot monte de son masque, la seconde partie est surlignée
  function words(s, from) {
    return txt(s).split(' ').map(function (w, k) {
      return h('span', 'w', h('span', null, w, { i: from + k }));
    });
  }
  // mode : 'fill' (posée, pas encore montrée), 'show' (montrée d'un coup), 'swap' (l'ancienne s'efface, la nouvelle monte)
  function setCaption(cap, parts, mode) {
    var fill = function () {
      cap.textContent = '';
      var a = words(parts[0], 0);
      a.forEach(function (w) { cap.appendChild(w); cap.appendChild(document.createTextNode(' ')); });
      var mark = h('mark', null, null);
      words(parts[1], a.length).forEach(function (w, k, all) {
        mark.appendChild(w);
        if (k < all.length - 1) mark.appendChild(document.createTextNode(' '));
      });
      cap.appendChild(mark);
    };
    clearTimeout(cap.swapTimer);
    if (mode !== 'swap') {
      cap.classList.remove('is-out');
      fill();
      cap.classList.toggle('is-on', mode === 'show');
      return;
    }
    cap.classList.add('is-out');
    cap.swapTimer = setTimeout(function () {
      cap.classList.remove('is-on', 'is-out');
      fill();
      void cap.offsetWidth;
      cap.classList.add('is-on');
    }, 220);
  }

  // La carte qui sort du téléphone : l'information que le client cherchait, en grand
  function fillPop(pop, p) {
    pop.textContent = '';
    var media;
    if (p.img) media = h('span', 'pop-media', pic(p.img));
    else if (p.av) media = h('span', 'pop-media is-av', p.av, { style: '--h:' + (p.hue || 210) });
    else media = h('span', 'pop-media' + (p.ch ? ' is-' + p.ch : ''), ic(p.ic || 'check'));
    add(pop, [media, h('span', 'pop-t', [h('b', null, p.t), h('small', null, p.s)]), p.tag ? h('em', 'pop-tag', p.tag) : null]);
  }

  /* ------------------------------------- « Ce que vos clients veulent savoir » */

  function sectorStage(stage, opts) {
    opts = opts || {};
    var root = opts.root || stage;
    var ph = phone();
    var glow = h('i', 'st-glow', null, { 'aria-hidden': 'true' });
    var cap = h('p', 'st-cap', null, { 'aria-hidden': 'true' });
    var pop = h('div', 'st-pop', null, { 'aria-hidden': 'true' });
    var ctrl = h('button', 'st-ctrl', [ic('pause', 'is-pause'), ic('play', 'is-play')], { type: 'button', 'aria-label': 'Mettre l\'animation en pause' });
    [glow, ph.el, cap, pop].forEach(function (n) { stage.appendChild(n); });
    if (!reduce) stage.appendChild(ctrl);
    var player = new Player(ph.view);
    var data = null;
    var cur = -1;
    var seen = false;
    var userPaused = false;
    var popTimer = 0;

    var clock = new Clock(DUR, function () { if (data) go((cur + 1) % data.scenes.length, 'auto'); }, function (run) {
      root.classList.toggle('is-running', run);
    });
    root.style.setProperty('--dur', DUR + 'ms');

    var setAuto = function (on) {
      on = on && !reduce;
      root.classList.toggle('is-auto', on);
      ctrl.setAttribute('aria-label', on ? 'Mettre l\'animation en pause' : 'Lancer l\'animation');
      clock.arm(on && seen);
    };
    var hidePop = function () {
      clearTimeout(popTimer);
      pop.classList.remove('is-on');
    };
    // la carte sort quand la scène a montré sa réponse (après l'envoi d'un formulaire, après la confirmation d'un rendez-vous)
    var popBeat = function (sc) { return sc.popAt || (sc.type === 'form' || (sc.type === 'booking' && sc.mode !== 'range') ? 4 : 3); };
    var play = function () {
      var sc = data.scenes[cur];
      player.run(reduce, function (k) {
        if (k !== popBeat(sc)) return;
        fillPop(pop, sc.pop);
        if (reduce) { pop.classList.add('is-on'); return; }
        popTimer = setTimeout(function () { pop.classList.add('is-on'); }, 120);
      });
    };
    // how : 'auto' (lecture), 'user' (question choisie), 'set' (nouveau métier)
    var go = function (i, how) {
      if (!data) return;
      var animate = seen && !reduce;
      cur = i;
      var sc = data.scenes[i];
      hidePop();
      setCaption(cap, sc.cap, !seen ? 'fill' : animate ? 'swap' : 'show');
      player.mount(build(sc, data.site), animate);
      // une scène longue (formulaire à remplir) reste plus longtemps : sa carte doit avoir le temps d'être lue
      var last = (player.el.beats || BEATS)[3];
      clock.ms = Math.max(DUR, last + 3400);
      root.style.setProperty('--dur', clock.ms + 'ms');
      if (opts.onStep) opts.onStep(i);
      if (seen) play();
      if (how === 'user') setAuto(false);
      clock.reset();
    };

    ctrl.addEventListener('click', function () {
      userPaused = root.classList.contains('is-auto');
      setAuto(!userPaused);
      // à la reprise, la question en cours repart pour un tour complet (comme sa minuterie)
      if (!userPaused) clock.reset();
    });

    // La lecture attend que la scène soit à l'écran, et se met en veille quand on la quitte
    var first = function () {
      seen = true;
      cap.classList.add('is-on');
      if (data) play();
      setAuto(!userPaused);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var vis = e.isIntersecting && e.intersectionRatio >= .35;
          clock.hold('view', !vis);
          if (vis && !seen) first();
        });
      }, { threshold: [0, .35, .6] }).observe(stage);
    } else {
      seen = true;
    }
    document.addEventListener('visibilitychange', function () { clock.hold('doc', document.hidden); });
    // On lit les réponses : la lecture attend (souris sur la liste, ou clavier dans la liste)
    var body = opts.body;
    if (body) {
      body.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') clock.hold('hover', true); });
      body.addEventListener('pointerleave', function () { clock.hold('hover', false); });
      body.addEventListener('focusin', function () { clock.hold('focus', true); });
      body.addEventListener('focusout', function (e) { if (!body.contains(e.relatedTarget)) clock.hold('focus', false); });
    }

    return {
      set: function (key) {
        data = SECTORS[key] || null;
        if (!data) return false;
        stage.style.setProperty('--ac', data.site.ac);
        go(0, 'set');
        setAuto(!userPaused);
        return true;
      },
      go: function (i) { go(i, 'user'); },
      has: function (key) { return !!SECTORS[key]; }
    };
  }

  /* --------------------------------------------- le parcours en trois étapes */

  var STORIES = {
    hotel: {
      photos: [IMG + 'jr-hotel-1-480.webp', IMG + 'jr-hotel-2-480.webp', IMG + 'jr-hotel-3-480.webp'],
      site: { name: 'Hôtel Les Palmiers', short: 'LP', url: 'hotel-lespalmiers.cm', ac: '#0f6e6a' },
      q: 'hôtel avec piscine à Kribi',
      hit: 'Hôtel Les Palmiers, Kribi : chambres vue mer et piscine',
      page: { img: R + 'ch-suite-480.webp', path: '/suites', name: 'Suite vue mer', price: 55000, unit: 'la nuit',
        chips: ['12 → 14~janvier', '2~nuits'], cta: { icon: 'calendar-check', label: 'Réserver · 110~000~FCFA' } },
      notifs: [
        { ch: 'mail', app: 'E-mail', t: 'Nouvelle réservation', s: 'Suite vue mer, du 12 au 14~janvier' },
        { ch: 'wa', app: 'WhatsApp', t: 'Un client', s: 'Avez-vous une navette depuis Douala~?' },
        { ch: 'call', app: 'Appel', t: 'Appel reçu', s: 'Depuis le bouton «~Appeler~» du site' }
      ],
      sr: ['Exemple : un client tape « hôtel avec piscine à Kribi » et trouve votre site.',
        'Il voit la suite vue mer à 55 000 FCFA la nuit et choisit ses dates.',
        'Vous recevez la réservation par e-mail, une question sur WhatsApp et un appel.']
    },
    boutique: {
      photos: [IMG + 'col-appel-480.webp', IMG + 'col-marche-480.webp', IMG + 'col-caisse-480.webp'],
      site: { name: 'Pagnes Élégance', short: 'PE', url: 'pagnes-elegance.cm', ac: '#a3165a' },
      q: 'pagne wax Bonamoussadi',
      hit: 'Pagnes Élégance : wax et pagnes à Bonamoussadi, livraison à Douala',
      page: { img: U + 'pagne-1-480.webp', path: '/super-wax', name: 'Super wax, 6~yards', price: 25000, unit: 'la pièce',
        chips: ['En stock', 'Livré aujourd\'hui'], cta: { ch: 'wa', label: 'Commander sur WhatsApp' } },
      notifs: [
        { ch: 'wa', app: 'WhatsApp', t: 'Une cliente', s: 'Je prends le Super wax, vous livrez à Akwa~?' },
        { ch: 'mail', app: 'E-mail', t: 'Commande du site', s: '2~articles, livraison à Makepe' },
        { ch: 'call', app: 'Appel', t: 'Appel reçu', s: 'Depuis le bouton «~Appeler~» du site' }
      ],
      sr: ['Exemple : une cliente tape « pagne wax Bonamoussadi » et trouve votre boutique.',
        'Elle voit le Super wax à 25 000 FCFA, en stock, livré aujourd\'hui.',
        'Vous recevez sa commande sur WhatsApp, une commande par e-mail et un appel.']
    },
    entreprise: {
      photos: [IMG + 'jr-ent-1-480.webp', IMG + 'jr-ent-2-480.webp', IMG + 'jr-ent-3-480.webp'],
      site: { name: 'Atlas Conseil', short: 'AC', url: 'atlas-conseil.cm', ac: '#1e3a8a' },
      q: 'cabinet comptable Douala',
      hit: 'Atlas Conseil : comptabilité, audit et paie à Douala',
      page: { img: U + 'compta-480.webp', path: '/services', name: 'Comptabilité et fiscalité', price: 0, unit: '',
        chips: ['PME', 'Grandes entreprises'], note: 'Devis gratuit, réponse sous 48~h', cta: { ch: 'mail', label: 'Demander un devis' } },
      notifs: [
        { ch: 'mail', app: 'E-mail', t: 'Demande de devis', s: 'Distribution du Littoral, 25~salariés' },
        { ch: 'cal', app: 'Agenda', t: 'Rendez-vous', s: 'Jeudi à 10~h, avec la direction' },
        { ch: 'call', app: 'Appel', t: 'Appel reçu', s: 'Depuis le bouton «~Appeler~» du site' }
      ],
      sr: ['Exemple : un dirigeant tape « cabinet comptable Douala » et trouve votre cabinet.',
        'Il lit vos services et demande un devis en ligne.',
        'Vous recevez la demande de devis par e-mail, un rendez-vous et un appel.']
    }
  };
  var STORY_ORDER = ['hotel', 'boutique', 'entreprise'];
  var NOTIF_ICON = { mail: 'mail', wa: 'whatsapp', call: 'phone', cal: 'calendar-check' };

  function jxSearch(st) {
    var el = h('div', 'jx pb jx-search');
    el.style.setProperty('--ac', st.site.ac);
    el.appendChild(h('div', 'jx-q', [ic('search'), h('span', 'jx-qt', '', { 'data-type': st.q, 'data-at': 1 }), h('i', 'jx-caret')]));
    el.appendChild(h('div', 'jx-res', [
      h('div', 'jx-hit in2 tap3', [h('span', 'jx-fav', st.site.short), h('span', null, [h('small', null, st.site.url), h('b', null, st.hit)]), h('em', 'jx-you', 'Votre site')]),
      h('div', 'jx-ghost in2', [h('i'), h('i')], { i: 1 }),
      h('div', 'jx-ghost in2', [h('i'), h('i')], { i: 2 })
    ]));
    el.beats = [80, 80 + typeTime(st.q) + 200, 80 + typeTime(st.q) + 1150, 80 + typeTime(st.q) + 1900];
    return el;
  }
  function jxSite(st) {
    var p = st.page;
    var el = h('div', 'jx pb jx-site');
    el.style.setProperty('--ac', st.site.ac);
    el.appendChild(h('div', 'jx-bar', [ic('lock'), h('span', null, [st.site.url, h('i', null, p.path)])]));
    el.appendChild(h('span', 'jx-img in', pic(p.img)));
    var body = el.appendChild(h('div', 'jx-body'));
    body.appendChild(h('b', 'jx-name in', p.name, { i: 1 }));
    if (p.price) body.appendChild(h('span', 'jx-price in', [h('b', null, '0', { 'data-to': p.price, 'data-at': 1 }), h('span', null, '~FCFA'), h('small', null, p.unit)], { i: 2 }));
    else if (p.note) body.appendChild(h('span', 'jx-note in', p.note, { i: 2 }));
    body.appendChild(h('span', 'jx-chips in2', p.chips.map(function (c) { return h('span', null, c); })));
    body.appendChild(btn(p.cta.label, { ch: p.cta.ch, icon: p.cta.icon, cls: 'jx-btn in3 tap4' }));
    return el;
  }
  function jxNotifs(st) {
    var el = h('div', 'jx pb jx-notifs');
    el.appendChild(h('span', 'jx-count in', [h('b', null, '1'), ' nouvelle demande']));
    var stack = el.appendChild(h('div', 'jx-stack'));
    st.notifs.forEach(function (n, k) {
      // la plus récente en haut : la 1re arrivée descend à chaque nouvelle
      stack.insertBefore(h('div', 'jx-n is-' + n.ch + ' jn' + (k + 1), [
        h('span', 'jx-ni', ic(NOTIF_ICON[n.ch])),
        h('span', 'jx-nt', [h('small', null, n.app), h('b', null, n.t), h('span', null, n.s)]),
        h('time', null, k === st.notifs.length - 1 ? 'maintenant' : (st.notifs.length - 1 - k) * 4 + '~min')
      ]), stack.firstChild);
    });
    return el;
  }

  function journey(list, opts) {
    opts = opts || {};
    if (opts.chips) opts.chips.hidden = false;
    var steps = Array.prototype.slice.call(list.querySelectorAll('.jr'));
    var chips = opts.chips ? Array.prototype.slice.call(opts.chips.querySelectorAll('[data-story]')) : [];
    var makers = [jxSearch, jxSite, jxNotifs];
    var cards = steps.map(function (s) { return s.querySelector('.jr-ui'); });
    var players = cards.map(function (c) { return c ? new Player(c) : null; });
    var srs = steps.map(function (s) { return s.querySelector('.jr-sr'); });
    var played = [false, false, false];
    var story = STORY_ORDER[0];
    var userPicked = false;
    var advances = 0;

    var count = function (n, el) {
      var c = el.querySelector('.jx-count');
      if (!c) return;
      c.textContent = '';
      add(c, [h('b', null, String(n)), n > 1 ? ' nouvelles demandes' : ' nouvelle demande']);
    };
    var playStep = function (k, instant) {
      var p = players[k];
      if (!p || !p.el) return;
      played[k] = true;
      p.run(instant || reduce, function (b) {
        if (k === 2 && b <= 3) count(b, p.el);
      });
    };
    var render = function (key, animate) {
      story = key;
      var st = STORIES[key];
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-story') === key)); });
      steps.forEach(function (s, k) {
        if (players[k]) players[k].mount(makers[k](st), animate);
        if (srs[k]) srs[k].textContent = st.sr[k];
        if (st.photos[k]) photo(s.querySelector('.jr-photo'), st.photos[k], animate);
        if (animate && played[k]) playStep(k);
      });
    };
    // Chaque exemple a ses trois photos. Celle de l'exemple choisi apparaît en fondu par-dessus les autres,
    // une fois chargée : l'ancienne reste en place le temps du téléchargement, jamais de cadre vide.
    var srcOf = function (im) { return im.getAttribute('data-src') || im.getAttribute('src'); };
    var reveal = function (fig) {
      var want = fig.getAttribute('data-want');
      var all = Array.prototype.slice.call(fig.querySelectorAll('img'));
      var target = null;
      all.forEach(function (im) { if (srcOf(im) === want) target = im; });
      if (!target || !(target.complete && target.naturalWidth)) return;
      all.forEach(function (im) { im.classList.toggle('is-shown', im === target); });
    };
    var pic = function (fig, src) {
      var im = null;
      Array.prototype.forEach.call(fig.querySelectorAll('img'), function (x) { if (srcOf(x) === src) im = x; });
      if (!im) {
        // même jeu de tailles que les photos écrites dans la page (480 et 800 px de large) ;
        // « lazy » avant la source, pour que le navigateur diffère bien le téléchargement
        var big = /-480\.webp$/.test(src) ? src.replace(/-480\.webp$/, '-800.webp') : null;
        im = fig.appendChild(h('img', 'jr-alt', null, {
          alt: '', loading: 'lazy', decoding: 'async', 'data-src': src,
          sizes: big && '(min-width: 901px) 30vw, 88vw', srcset: big && src + ' 480w, ' + big + ' 800w', src: src
        }));
      }
      if (!im.hasAttribute('data-jr')) {
        im.setAttribute('data-jr', '');
        im.addEventListener('load', function () { reveal(fig); });
      }
      return im;
    };
    var photo = function (fig, src, animate) {
      if (!fig) return;
      pic(fig, src);
      fig.setAttribute('data-want', src);
      fig.classList.toggle('no-fade', !animate);
      reveal(fig);
    };

    // le contenu écrit dans la page (sans script) laisse la place aux scènes
    cards.forEach(function (c) { if (c) c.textContent = ''; });
    render(story, false);
    // Les photos des autres exemples attendent déjà dans chaque cadre, en chargement différé :
    // le navigateur les prend à l'approche du parcours, et changer d'exemple n'attend plus le réseau.
    steps.forEach(function (s, k) {
      var fig = s.querySelector('.jr-photo');
      if (fig) STORY_ORDER.forEach(function (key) { if (STORIES[key].photos[k]) pic(fig, STORIES[key].photos[k]); });
    });

    // Chaque carte se joue quand elle apparaît (motion.js prévient ; sinon, à l'écran)
    steps.forEach(function (s, k) {
      if (reduce) { playStep(k, true); return; }
      s.addEventListener('jr:ready', function () { if (!played[k]) playStep(k); });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting || e.intersectionRatio < .5) return;
            io.disconnect();
            // filet de sécurité si motion.js ne prévient pas
            setTimeout(function () { if (!played[k]) playStep(k); }, document.documentElement.classList.contains('motion') ? 2600 : 200);
          });
        }, { threshold: [.5] });
        if (cards[k]) io.observe(cards[k]);
      } else playStep(k, true);
    });

    // L'exemple suivant arrive tout seul sur grand écran, tant qu'on n'a pas choisi
    var wide = window.matchMedia ? window.matchMedia('(min-width: 901px)') : { matches: true };
    var clock = new Clock(11000, function () {
      advances++;
      render(STORY_ORDER[(STORY_ORDER.indexOf(story) + 1) % STORY_ORDER.length], true);
      if (advances >= STORY_ORDER.length - 1) clock.arm(false);
      else clock.reset();
      if (opts.chips) restartBar();
    }, function (run) { if (opts.chips) opts.chips.classList.toggle('is-running', run); });
    var restartBar = function () {
      opts.chips.classList.remove('is-auto');
      void opts.chips.offsetWidth;
      if (clock.armed) opts.chips.classList.add('is-auto');
    };
    var autoOn = function () { return !reduce && !userPicked && wide.matches && advances < STORY_ORDER.length - 1; };
    if (opts.chips) opts.chips.style.setProperty('--dur', '11000ms');
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          clock.hold('view', !(e.isIntersecting && e.intersectionRatio >= .45));
          if (e.isIntersecting && e.intersectionRatio >= .45 && !clock.armed && autoOn()) {
            clock.arm(true);
            restartBar();
          }
        });
      }, { threshold: [0, .45, .7] }).observe(list);
    }
    document.addEventListener('visibilitychange', function () { clock.hold('doc', document.hidden); });

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        userPicked = true;
        clock.arm(false);
        if (opts.chips) opts.chips.classList.remove('is-auto');
        var key = c.getAttribute('data-story');
        if (key !== story) render(key, true);
      });
    });
  }

  window.SipaScenes = { sector: sectorStage, journey: journey, sectors: SECTORS };
})();
