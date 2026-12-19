/* ======================================================================
   SIPA Tech Solutions — interactions (v5)
   Ce fichier gère les interactions ; les animations au défilement sont
   dans assets/js/motion.js (GSAP), qui s'appuie sur les crochets d'ici.
   =================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var WA_NUMBER = '237655282559';
  var header = document.getElementById('header');
  var menuToggle = document.getElementById('menuToggle');
  var nav = document.getElementById('nav');
  var waFloat = document.querySelector('.wa-float');
  var mobileCta = document.querySelector('.mobile-cta');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointeurFin = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function waLink(text) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text); }
  function make(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  var WA_ICON = '<svg class="ic" aria-hidden="true"><use href="#i-whatsapp"/></svg> ';

  /* En-tête : se range quand on descend, revient dès qu'on remonte.
     Boutons WhatsApp : apparaissent après le haut de page. */
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('scrolled', y > 10);
    if (Math.abs(y - lastY) > 6) {
      var hide = y > lastY && y > 520 && !nav.classList.contains('open');
      header.classList.toggle('is-hidden', hide);
      lastY = y;
    }
    var past = y > window.innerHeight * 0.6;
    if (waFloat) waFloat.classList.toggle('show', past);
    if (mobileCta) mobileCta.classList.toggle('show', past);
  }
  // Défilement doux vers un élément (Lenis s'il est actif, sinon le navigateur)
  function scrollToEl(el) {
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -24 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu mobile */
  function setMenu(open) {
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    menuToggle.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  menuToggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* Lien actif dans la navigation selon la section visible */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]:not(.btn)'));
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // toutes les sections, même celles absentes du menu (accueil, contact) : aucun lien ne reste allumé par erreur
    document.querySelectorAll('main > section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* Onglets accessibles : flèches, Début, Fin (focus itinérant) */
  function tablist(tabs, onSelect) {
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { onSelect(k, false); });
      t.addEventListener('keydown', function (e) {
        var target = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target = k + 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target = k - 1;
        else if (e.key === 'Home') target = 0;
        else if (e.key === 'End') target = tabs.length - 1;
        if (target === null) return;
        e.preventDefault();
        onSelect((target + tabs.length) % tabs.length, true);
      });
    });
  }
  // Sur téléphone, les onglets défilent à l'horizontale : on garde l'onglet choisi visible
  function revealTab(tab) {
    var list = tab.parentElement;
    if (list.scrollWidth <= list.clientWidth + 1) return;
    var lr = list.getBoundingClientRect();
    var tr = tab.getBoundingClientRect();
    var left = list.scrollLeft + (tr.left - lr.left) - (list.clientWidth - tr.width) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
  }

  /* Type de projet du formulaire */
  var typeSelect = document.getElementById('type');
  function setType(value) {
    if (!typeSelect || !value) return;
    for (var i = 0; i < typeSelect.options.length; i++) {
      if (typeSelect.options[i].value === value) { typeSelect.selectedIndex = i; return; }
    }
  }
  document.querySelectorAll('a[data-type]').forEach(function (a) {
    a.addEventListener('click', function () { setType(a.getAttribute('data-type')); });
  });

  /* Boutons des formules : pré-remplissent le formulaire */
  document.querySelectorAll('[data-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var msg = document.getElementById('message');
      if (msg && !msg.value) msg.value = 'Je suis intéressé(e) par la formule ' + btn.dataset.plan + '. ';
      setType(btn.dataset.plan === 'Sur-mesure' ? 'Application web' : 'Site vitrine');
    });
  });

  /* Petit message de confirmation */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    var host = sheet && sheet.open ? sheet : document.body;
    if (toastEl.parentNode !== host) host.appendChild(toastEl);
    toastEl.textContent = msg;
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  }

  /* ==================================================================
     Réalisations : une démo à la fois, choisie dans la liste
     ================================================================ */
  var explorer = document.getElementById('explorer');
  if (explorer) {
    var exTabs = Array.prototype.slice.call(explorer.querySelectorAll('.ex-tab'));
    var exPanels = exTabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var exList = explorer.querySelector('.ex-list');
    var exIndex = 0;
    // Marque l'onglet actif (utilisé aussi par la galerie défilante de motion.js)
    var exMark = function (i) {
      exIndex = i;
      exTabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
    };
    var exSelect = function (i, focus) {
      var gallery = explorer.classList.contains('is-gallery');
      exMark(i);
      if (!gallery) {
        exPanels.forEach(function (p, k) {
          p.hidden = k !== i;
          p.classList.toggle('is-shown', k === i);
        });
        revealTab(exTabs[i]);
      }
      if (focus) exTabs[i].focus({ preventScroll: gallery });
    };
    tablist(exTabs, function (i, focus) {
      exSelect(i, focus);
      // en mode galerie, motion.js fait défiler jusqu'à la démo choisie
      explorer.dispatchEvent(new CustomEvent('ex:select', { detail: { index: i } }));
    });
    explorer.sipa = { select: exSelect, mark: exMark, index: function () { return exIndex; }, panels: exPanels };
    // Liste verticale sur grand écran, rangée de pastilles sur téléphone
    var wide = window.matchMedia('(min-width: 901px)');
    var orient = function () { exList.setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal'); };
    orient();
    if (wide.addEventListener) wide.addEventListener('change', orient);
  }

  /* ==================================================================
     Votre activité : les questions de vos clients, secteur par secteur
     (contenu repris des fiches <template id="p-secteur-…">)
     ================================================================ */
  var sectorPanel = document.getElementById('sectorPanel');
  var sectorTabs = Array.prototype.slice.call(document.querySelectorAll('.sector-tab'));
  if (sectorPanel && sectorTabs.length) {
    var sectorBody = sectorPanel.querySelector('.sector-body');
    var sectorChat = sectorPanel.querySelector('.sm-chat');
    var sectorPhotos = Array.prototype.slice.call(sectorPanel.querySelectorAll('.sm-photos img'));
    var renderSector = function (i, focus, animate) {
      var tab = sectorTabs[i];
      var key = tab.getAttribute('data-sector');
      var tpl = document.getElementById('p-' + key);
      if (!tpl) return;
      var c = tpl.content;
      var heads = c.querySelectorAll('.pn-h');
      var lead = c.querySelector('.pn-lead');
      var facts = c.querySelector('.pn-facts');
      var small = c.querySelector('.pn-small');
      var demo = c.querySelector('.pn-demo');

      // Sur la photo : les questions des clients, comme des messages reçus
      var chat = document.createDocumentFragment();
      chat.appendChild(make('p', 'sp-label')).textContent = heads[0] ? heads[0].textContent : 'Ce que vos clients se demandent';
      var bubbles = chat.appendChild(make('ul', 'bubbles'));
      c.querySelectorAll('.pn-asks li').forEach(function (li) { bubbles.appendChild(li.cloneNode(true)); });

      // À côté : les réponses que donne le site
      var frag = document.createDocumentFragment();
      if (lead) frag.appendChild(make('p', 'sp-lead', lead.innerHTML));
      frag.appendChild(make('p', 'sp-label')).textContent = heads[1] ? heads[1].textContent : 'Les pages et fonctions qui comptent';
      var ticks = frag.appendChild(make('ul', 'ticks'));
      c.querySelectorAll('.pn-check li').forEach(function (li) { ticks.appendChild(li.cloneNode(true)); });
      if (facts) {
        var dl = facts.cloneNode(true);
        dl.className = 'sp-facts';
        frag.appendChild(dl);
      }
      if (small) {
        var note = frag.appendChild(make('p', 'sp-note'));
        var h = small.previousElementSibling;
        if (h && h.classList.contains('pn-h')) note.appendChild(make('b')).textContent = h.textContent + ' : ';
        Array.prototype.forEach.call(small.childNodes, function (n) { note.appendChild(n.cloneNode(true)); });
      }

      var actions = make('div', 'sp-actions');
      var wa = actions.appendChild(make('a', 'btn btn-wa', WA_ICON + 'Demander un devis pour mon activité'));
      wa.href = waLink(tpl.getAttribute('data-wa') || 'Bonjour SIPA, je souhaite un devis pour mon activité.');
      wa.target = '_blank';
      wa.rel = 'noopener';
      if (demo) actions.appendChild(demo.cloneNode(true));
      frag.appendChild(actions);

      sectorChat.textContent = '';
      sectorChat.appendChild(chat);
      sectorBody.textContent = '';
      sectorBody.appendChild(frag);
      sectorPhotos.forEach(function (img) {
        var on = img.getAttribute('data-sector') === key;
        img.classList.toggle('is-active', on);
        img.classList.remove('is-entering');
        if (on && animate) { void img.offsetWidth; img.classList.add('is-entering'); }
      });
      sectorPanel.setAttribute('aria-labelledby', tab.id);
      sectorTabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      // les bulles s'animent quand le visiteur change de secteur (motion.js les anime aussi à la première apparition)
      if (animate) sectorPanel.classList.add('is-shown');
      if (focus) tab.focus();
      revealTab(tab);
    };
    tablist(sectorTabs, function (i, focus) { renderSector(i, focus, true); });
    renderSector(0, false, false);
  }

  /* ==================================================================
     Trouver ma formule : trois questions, une recommandation
     ================================================================ */
  var finder = document.getElementById('finderForm');
  var finderResult = document.getElementById('finderResult');
  if (finder && finderResult) {
    var PLANS = {
      essentiel: { name: 'Essentiel', price: 'Dès 150 000 FCFA, payable en deux fois' },
      business: { name: 'Business', price: 'Sur devis, selon le nombre de pages' },
      'sur-mesure': { name: 'Sur-mesure', price: 'Sur devis, après un échange gratuit' }
    };
    var GOALS = { presenter: 'présenter mon activité', vendre: 'vendre en ligne', gerer: 'gérer des réservations ou des clients' };
    var PAGES = { '5': 'jusqu\'à 5', plus: 'plus de 5', '?': 'je ne sais pas encore' };
    var planCards = document.querySelectorAll('[data-plan-card]');
    var emptyHtml = finderResult.innerHTML;
    var joinFr = function (arr) {
      return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' et ' + arr[arr.length - 1];
    };

    var recommend = function () {
      var goalEl = finder.querySelector('input[name="goal"]:checked');
      var pagesEl = finder.querySelector('input[name="pages"]:checked');
      var extras = Array.prototype.map.call(finder.querySelectorAll('input[name="extra"]:checked'), function (c) { return c.value; });
      if (!goalEl) {
        finderResult.innerHTML = emptyHtml;
        planCards.forEach(function (c) { c.classList.remove('is-match'); });
        return;
      }
      var goal = goalEl.value;
      var pages = pagesEl ? pagesEl.value : '';
      var key, why;
      if (goal === 'vendre') {
        key = 'sur-mesure';
        why = 'Pour vendre en ligne, il faut un catalogue, un panier et le paiement par Mobile Money ou par carte. Ces fonctions font partie de la formule Sur-mesure.';
      } else if (goal === 'gerer') {
        key = 'sur-mesure';
        why = 'Réservations, espaces clients ou outil de gestion : ces fonctions se conçoivent selon votre façon de travailler, en formule Sur-mesure.';
      } else if (pages === 'plus' || extras.length) {
        key = 'business';
        var wants = (pages === 'plus' ? ['plus de 5 pages'] : []).concat(extras);
        why = 'Vous voulez ' + joinFr(wants) + '. La formule Business comprend ces options, en plus de tout ce que contient l\'Essentiel.';
      } else {
        key = 'essentiel';
        why = pages === '?'
          ? 'Accueil, services, à propos, galerie et contact tiennent en 5 pages. S\'il vous en faut plus, le devis s\'ajuste.'
          : 'Jusqu\'à 5 pages pour présenter votre activité, avec WhatsApp sur chaque page et le référencement Google de base.';
      }

      var lines = ['Bonjour SIPA, je souhaite un devis.', 'Mon site doit : ' + GOALS[goal]];
      if (pages) lines.push('Nombre de pages : ' + PAGES[pages]);
      if (extras.length) lines.push('Je veux aussi : ' + extras.join(', '));
      lines.push('Formule conseillée sur votre site : ' + PLANS[key].name);

      finderResult.innerHTML =
        '<p class="fr-label">Formule conseillée</p><p class="fr-name"></p><p class="fr-price"></p><p class="fr-why"></p>' +
        '<div class="fr-actions"><a class="btn btn-wa" target="_blank" rel="noopener">' + WA_ICON + 'Recevoir mon devis sur WhatsApp</a>' +
        '<button class="link-btn" type="button">Voir le détail de la formule</button></div>';
      finderResult.querySelector('.fr-name').textContent = PLANS[key].name;
      finderResult.querySelector('.fr-price').textContent = PLANS[key].price;
      finderResult.querySelector('.fr-why').textContent = why;
      finderResult.querySelector('.btn-wa').href = waLink(lines.join('\n'));
      finderResult.querySelector('.link-btn').setAttribute('data-panel', 'formule-' + key);
      planCards.forEach(function (c) { c.classList.toggle('is-match', c.getAttribute('data-plan-card') === key); });
      if (!reduce) {
        finderResult.classList.remove('is-updated');
        void finderResult.offsetWidth;
        finderResult.classList.add('is-updated');
      }
    };
    finder.addEventListener('change', recommend);
    finder.addEventListener('submit', function (e) { e.preventDefault(); });
  }

  /* ==================================================================
     Fiches détaillées : une fenêtre s'ouvre au clic sur chaque rubrique
     ================================================================ */
  var sheet = document.getElementById('sheet');
  var panels = {};
  var groups = {};
  document.querySelectorAll('template[id^="p-"]').forEach(function (t) {
    var slug = t.id.slice(2);
    var g = t.getAttribute('data-group') || 'autres';
    panels[slug] = t;
    (groups[g] = groups[g] || []).push(slug);
  });

  if (sheet) {
    var sheetImg = document.getElementById('sheetImg');
    var sheetIcon = document.getElementById('sheetIcon');
    var sheetKicker = document.getElementById('sheetKicker');
    var sheetTitle = document.getElementById('sheetTitle');
    var sheetBody = document.getElementById('sheetBody');
    var sheetCount = document.getElementById('sheetCount');
    var sheetWa = document.getElementById('sheetWa');
    var sheetAlt = document.getElementById('sheetAlt');
    var current = null;   // fiche affichée
    var opener = null;    // élément qui a ouvert la fiche (le focus y revient)
    var pushed = false;   // une entrée d'historique a été ajoutée à l'ouverture
    var ro = null;        // observateur de taille de l'aperçu
    var downOnBackdrop = false;
    var userScrolled = false;
    var DEVICES = { desktop: 1280, tablet: 820, mobile: 390 };
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
      sheetBody.addEventListener(ev, function () { userScrolled = true; }, { passive: true });
    });

    var fitPreview = function (pv) {
      var stage = pv.querySelector('.pv-stage');
      var device = pv.querySelector('.pv-device');
      var frame = pv.querySelector('iframe');
      if (!stage || !stage.clientWidth) return;
      var cs = getComputedStyle(stage);
      var aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var w = DEVICES[pv.getAttribute('data-device')] || 1280;
      var s = Math.min(1, aw / w);
      device.style.width = Math.floor(w * s) + 'px';
      device.style.height = Math.floor(ah) + 'px';
      frame.style.width = w + 'px';
      frame.style.height = Math.ceil(ah / s) + 'px';
      frame.style.transform = 'scale(' + s + ')';
    };

    var buildPreview = function (src, title) {
      var pv = document.createElement('div');
      pv.className = 'pn-preview';
      pv.setAttribute('data-device', window.innerWidth < 700 ? 'mobile' : 'desktop');
      pv.innerHTML =
        '<div class="pv-bar">' +
          '<div class="pv-devices" role="group" aria-label="Taille de l\'écran">' +
            '<button type="button" data-dev="desktop"><svg class="ic" aria-hidden="true"><use href="#i-laptop"/></svg><span>Ordinateur</span></button>' +
            '<button type="button" data-dev="tablet"><svg class="ic" aria-hidden="true"><use href="#i-tablet"/></svg><span>Tablette</span></button>' +
            '<button type="button" data-dev="mobile"><svg class="ic" aria-hidden="true"><use href="#i-smartphone"/></svg><span>Téléphone</span></button>' +
          '</div>' +
          '<span class="pv-url"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg><span></span></span>' +
          '<a class="pv-open" target="_blank" rel="noopener" aria-label="Ouvrir la démo en plein écran, dans un nouvel onglet"><svg class="ic" aria-hidden="true"><use href="#i-external"/></svg><span>Plein écran</span></a>' +
        '</div>' +
        '<div class="pv-stage"><div class="pv-device"><iframe></iframe></div>' +
        '<p class="pv-loading"><span aria-hidden="true"></span>Chargement de la démo…</p></div>';
      pv.querySelector('.pv-url span').textContent = location.host + location.pathname.replace(/[^/]*$/, '') + src;
      pv.querySelector('.pv-open').href = src;
      var frame = pv.querySelector('iframe');
      frame.title = 'Aperçu interactif : ' + title;
      frame.addEventListener('load', function () {
        pv.classList.add('is-loaded');
        // une démo qui place le focus au chargement ne doit pas faire défiler la fiche
        if (!userScrolled) sheetBody.scrollTop = 0;
      });
      frame.src = src;
      var sync = function () {
        pv.querySelectorAll('[data-dev]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-dev') === pv.getAttribute('data-device')));
        });
        fitPreview(pv);
      };
      pv.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dev]');
        if (!b) return;
        pv.setAttribute('data-device', b.getAttribute('data-dev'));
        sync();
      });
      sync();
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(function () { fitPreview(pv); });
        ro.observe(pv.querySelector('.pv-stage'));
      }
      return pv;
    };

    var fillSheet = function (slug) {
      var t = panels[slug];
      if (!t) return false;
      var d = t.dataset;
      var isDemo = d.kind === 'demo';
      current = slug;
      userScrolled = false;
      if (ro) { ro.disconnect(); ro = null; }
      sheet.classList.toggle('is-demo', isDemo);
      sheet.classList.toggle('has-img', !!d.img);
      sheetKicker.textContent = d.kicker || '';
      sheetTitle.textContent = d.title || '';
      if (d.img) {
        sheetImg.src = d.img;
        sheetImg.hidden = false;
        sheetIcon.hidden = true;
      } else {
        sheetImg.hidden = true;
        sheetImg.removeAttribute('src');
        sheetIcon.hidden = false;
        sheetIcon.querySelector('use').setAttribute('href', '#' + (d.icon || (isDemo ? 'i-monitor-smartphone' : 'i-sparkles')));
      }
      sheetBody.textContent = '';
      if (isDemo) sheetBody.appendChild(buildPreview(d.src, d.title));
      sheetBody.appendChild(t.content.cloneNode(true));
      var cmp = sheetBody.querySelector('[data-compare]');
      var cmpTpl = document.getElementById('compare-table');
      if (cmp && cmpTpl) {
        cmp.appendChild(cmpTpl.content.cloneNode(true));
        var table = cmp.querySelector('table');
        if (table) table.setAttribute('data-current', slug.replace('formule-', ''));
      }
      sheetBody.scrollTop = 0;
      var list = groups[d.group] || [slug];
      sheetCount.textContent = (list.indexOf(slug) + 1) + ' / ' + list.length;
      sheet.classList.toggle('is-single', list.length < 2);
      sheetWa.href = waLink(d.wa || 'Bonjour SIPA, je souhaite un devis.');
      sheetWa.querySelector('span').textContent = isDemo ? (d.cta || 'Je veux un site comme celui-ci') : 'Demander un devis';
      if (isDemo) {
        sheetAlt.href = d.src;
        sheetAlt.target = '_blank';
        sheetAlt.rel = 'noopener';
        sheetAlt.removeAttribute('data-act');
        sheetAlt.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-external"/></svg> Ouvrir en plein écran';
      } else {
        sheetAlt.href = '#contact';
        sheetAlt.removeAttribute('target');
        sheetAlt.removeAttribute('rel');
        sheetAlt.setAttribute('data-act', 'form');
        sheetAlt.textContent = 'Écrire via le formulaire';
      }
      return true;
    };

    var openSheet = function (slug, how) {
      if (!fillSheet(slug)) return;
      if (how === 'push') { history.pushState({ sheet: slug }, '', '#' + slug); pushed = true; }
      else if (how === 'replace') history.replaceState({ sheet: slug }, '', '#' + slug);
      if (!sheet.open) {
        document.documentElement.classList.add('sheet-open');
        sheet.classList.remove('is-closing');
        if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
        var closeBtn = sheet.querySelector('[data-act="close"]');
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      }
    };

    var cleanup = function () {
      document.documentElement.classList.remove('sheet-open');
      sheet.classList.remove('is-closing');
      if (ro) { ro.disconnect(); ro = null; }
      sheetBody.textContent = '';
      current = null;
    };

    var hideSheet = function (restoreFocus, after) {
      if (!sheet.open) { if (after) after(); return; }
      var done = function () {
        if (sheet.close) sheet.close(); else sheet.removeAttribute('open');
        cleanup();
        if (restoreFocus && opener && document.contains(opener)) opener.focus({ preventScroll: true });
        if (after) after();
      };
      if (reduce) { done(); return; }
      sheet.classList.add('is-closing');
      setTimeout(done, 190);
    };

    // Fermeture demandée par l'utilisateur : on revient en arrière dans l'historique si on y a ajouté une entrée
    var closeSheet = function () {
      if (pushed && history.state && history.state.sheet) {
        history.back();
      } else {
        pushed = false;
        history.replaceState(null, '', location.pathname + location.search);
        hideSheet(true);
      }
    };

    var step = function (delta) {
      var t = panels[current];
      if (!t) return;
      var list = groups[t.getAttribute('data-group')] || [];
      if (list.length < 2) return;
      var i = list.indexOf(current);
      var next = list[(i + delta + list.length) % list.length];
      fillSheet(next);
      history.replaceState({ sheet: next }, '', '#' + next);
    };

    var share = function () {
      var url = location.href.split('#')[0] + '#' + current;
      var data = { title: sheetTitle.textContent + ' | SIPA Tech Solutions', url: url };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(function () { toast('Lien copié : collez-le où vous voulez'); }, function () { toast(url); });
      } else {
        toast(url);
      }
    };

    var goToForm = function () {
      var t = panels[current];
      var d = t ? t.dataset : {};
      setType(d.type);
      var msg = document.getElementById('message');
      if (msg && !msg.value.trim() && d.title) {
        msg.value = d.group === 'formules' ? 'Je suis intéressé(e) par la formule ' + d.title + '. '
          : d.group === 'secteurs' ? 'Mon activité : ' + d.title + '. '
          : 'Je vous écris au sujet de : ' + d.title + '. ';
      }
      pushed = false;
      history.replaceState(null, '', '#contact');
      hideSheet(false, function () {
        var target = document.getElementById('contact');
        if (target) scrollToEl(target);
        var nameInput = document.getElementById('name');
        if (nameInput && pointeurFin) nameInput.focus({ preventScroll: true });
      });
    };

    // Ouverture : bouton d'une rubrique, rubrique entière, lien interne à une fiche
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0) return;
      var trigger = e.target.closest('[data-panel]');
      if (trigger) {
        var slug = trigger.getAttribute('data-panel');
        if (!panels[slug]) return;
        e.preventDefault();
        if (sheet.open) {
          fillSheet(slug);
          history.replaceState({ sheet: slug }, '', '#' + slug);
        } else {
          opener = trigger;
          openSheet(slug, 'push');
        }
        return;
      }
      var card = e.target.closest('.card-open');
      if (!card || e.target.closest('a, button, input, select, textarea, label, summary')) return;
      if (window.getSelection && String(window.getSelection())) return; // l'utilisateur sélectionne du texte
      var btn = card.querySelector('[data-panel]');
      if (btn && panels[btn.getAttribute('data-panel')]) {
        opener = btn;
        openSheet(btn.getAttribute('data-panel'), 'push');
      }
    });

    sheet.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === sheet; });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet) { if (downOnBackdrop) closeSheet(); return; }
      var act = e.target.closest('[data-act]');
      if (!act) return;
      var a = act.getAttribute('data-act');
      if (a === 'close') closeSheet();
      else if (a === 'prev') step(-1);
      else if (a === 'next') step(1);
      else if (a === 'share') share();
      else if (a === 'form') { e.preventDefault(); goToForm(); }
    });
    sheet.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea, select, .pv-devices')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeSheet(); });
    // Fermeture imposée par le navigateur (Échap répété, etc.) : on remet tout en ordre
    sheet.addEventListener('close', function () {
      if (sheet.open) return;
      cleanup();
      if (history.state && history.state.sheet) {
        if (pushed) history.back();
        else history.replaceState(null, '', location.pathname + location.search);
      }
      pushed = false;
    });
    window.addEventListener('popstate', function (e) {
      var s = e.state && e.state.sheet;
      if (s && panels[s]) {
        pushed = true;
        if (sheet.open) fillSheet(s); else openSheet(s, 'none');
      } else if (sheet.open) {
        pushed = false;
        hideSheet(true);
      }
    });

    // Lien partagé : la fiche s'ouvre directement (ex. …/#service-vitrine)
    var initial = decodeURIComponent(location.hash.slice(1));
    if (panels[initial]) {
      history.replaceState({ sheet: initial }, '', '#' + initial);
      pushed = false;
      openSheet(initial, 'none');
    }
    // Lien interne vers une fiche (<a href="#formule-business">) : même comportement
    window.addEventListener('hashchange', function () {
      var slug = decodeURIComponent(location.hash.slice(1));
      if (!panels[slug] || sheet.open) return;
      history.replaceState({ sheet: slug }, '', '#' + slug);
      pushed = true;
      openSheet(slug, 'none');
    });
  }

  /* ==================================================================
     Méthode : quatre étapes en onglets, avec lecture automatique
     ================================================================ */
  var proc = document.getElementById('process');
  if (proc) {
    var tabs = Array.prototype.slice.call(proc.querySelectorAll('.process-tab'));
    var procPanels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var playBtn = proc.querySelector('.process-play');
    var idx = 0;
    var select = function (i, focus) {
      idx = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) {
        var on = k === idx;
        t.classList.toggle('is-active', on);
        t.classList.toggle('is-done', k < idx);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        procPanels[k].hidden = !on;
        procPanels[k].classList.toggle('is-active', on);
      });
      proc.style.setProperty('--step', idx);
      if (focus) tabs[idx].focus();
    };
    var setPlaying = function (on) {
      proc.classList.toggle('is-playing', on);
      if (playBtn) playBtn.setAttribute('aria-pressed', String(on));
    };
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { setPlaying(false); select(k); });
      t.addEventListener('keydown', function (e) {
        var target = null;
        if (e.key === 'ArrowRight') target = k + 1;
        else if (e.key === 'ArrowLeft') target = k - 1;
        else if (e.key === 'Home') target = 0;
        else if (e.key === 'End') target = tabs.length - 1;
        if (target === null) return;
        e.preventDefault();
        setPlaying(false);
        select(target, true);
      });
    });
    proc.addEventListener('animationend', function (e) {
      if (e.animationName === 'ptimer' && proc.classList.contains('is-playing')) select(idx + 1);
    });
    if (playBtn) {
      playBtn.addEventListener('click', function () { setPlaying(!proc.classList.contains('is-playing')); });
      if (reduce) playBtn.hidden = true;
    }
    if ('IntersectionObserver' in window) {
      proc.classList.add('is-armed');
      new IntersectionObserver(function (entries) {
        proc.classList.toggle('in-view', entries[0].isIntersecting);
      }, { threshold: 0.3 }).observe(proc);
    }
    select(0);
    // Lecture automatique sur grand écran ; sur téléphone, l'étape suit le doigt du visiteur
    setPlaying(!reduce && window.innerWidth >= 1080);
  }

  /* FAQ : une seule réponse ouverte à la fois.
     L'attribut name="faq" le fait nativement ; ce repli sert aux navigateurs plus anciens. */
  var faqItems = document.querySelectorAll('.faq details');
  faqItems.forEach(function (d) {
    d.querySelector('summary').addEventListener('click', function () {
      if (d.open) return; // la réponse se referme
      faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* Formulaire de devis -> message WhatsApp pré-rempli */
  var form = document.getElementById('contactForm');
  if (form) {
    var success = document.getElementById('formSuccess');
    var fsName = document.getElementById('fsName');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      form.querySelectorAll('[required]').forEach(function (f) {
        var ok = f.value.trim() !== '';
        f.closest('.field').classList.toggle('invalid', !ok);
        f.setAttribute('aria-invalid', String(!ok));
        if (!ok && !firstInvalid) firstInvalid = f;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var name = form.querySelector('#name').value.trim();
      var email = form.querySelector('#email').value.trim();
      var features = Array.prototype.map.call(form.querySelectorAll('input[name="features"]:checked'), function (c) { return c.value; });
      var lines = [
        'Bonjour SIPA Tech Solutions, je souhaite un devis :',
        'Nom : ' + name,
        'WhatsApp / Tél : ' + form.querySelector('#phone').value.trim(),
        email ? 'Email : ' + email : '',
        'Type de projet : ' + form.querySelector('#type').value,
        features.length ? 'Fonctions souhaitées : ' + features.join(', ') : '',
        'Projet : ' + form.querySelector('#message').value.trim()
      ].filter(Boolean);
      window.open(waLink(lines.join('\n')), '_blank', 'noopener');
      fsName.textContent = name.split(' ')[0];
      success.hidden = false;
      form.reset();
    });
    form.addEventListener('input', function (e) {
      var field = e.target.closest('.field');
      if (field && field.classList.contains('invalid')) {
        field.classList.remove('invalid');
        e.target.removeAttribute('aria-invalid');
      }
    });
    form.querySelector('.fs-again').addEventListener('click', function () {
      success.hidden = true;
      form.querySelector('#name').focus();
    });
  }

  /* Année */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
