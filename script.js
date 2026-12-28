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

  /* Accueil : le mur de visages s'arrête hors écran, et la demande posée dessus change
     de métier et de canal (réservation, e-mail, WhatsApp, appel, formulaire) toutes les
     quelques secondes (décoratif, masqué aux lecteurs d'écran) */
  var heroSec = document.querySelector('.hero');
  var heroVisual = heroSec && heroSec.querySelector('.hero-visual');
  var heroNotif = heroVisual && heroVisual.querySelector('.hero-notif');
  if (heroVisual && heroNotif && !reduce) {
    var HERO_CH = {
      resa: ['i-calendar-check', 'Réservation'], wa: ['i-whatsapp', 'WhatsApp'], mail: ['i-mail', 'E-mail'],
      call: ['i-phone', 'Appel'], form: ['i-file-text', 'Formulaire']
    };
    var HERO_MSGS = [
      ['resa', 'Votre hôtel', 'Chambre double, 2 nuits, du 12 au 14 janvier'],
      ['wa', 'Votre boutique', '« Bonjour, la robe en pagne existe en taille M ? »'],
      ['mail', 'Votre entreprise', 'Objet : demande de devis pour le transport de 12 conteneurs'],
      ['wa', 'Votre restaurant', '« Bonsoir, il vous reste une table pour quatre ce soir ? »'],
      ['mail', 'Votre hôtel', 'Objet : séminaire de 30 personnes, salle et déjeuner'],
      ['resa', 'Votre clinique', 'Rendez-vous : consultation pédiatrique, jeudi à 10 h'],
      ['wa', 'Votre atelier', '« Bonjour, vous faites aussi les tenues de mariage ? »'],
      ['call', 'Votre pharmacie', 'Appel reçu depuis le bouton « Appeler » de votre site'],
      ['form', 'Votre école', 'Pré-inscription : classe de 6e, rentrée de septembre'],
      ['mail', 'Votre cabinet', 'Objet : rendez-vous pour l\'audit de nos comptes'],
      ['form', 'Votre association', 'Nouveau bénévole inscrit depuis la page « Nous rejoindre »'],
      ['wa', 'Votre start-up', '« Bonjour, comment ouvrir un compte sur votre application ? »']
    ];
    var hnFrom = heroNotif.querySelector('.hn-txt b');
    var hnText = heroNotif.querySelector('.hn-txt small');
    var hnUse = heroNotif.querySelector('.hn-ico use');
    var hnCh = heroNotif.querySelector('.hn-time');
    var hnIndex = 0;
    var hnTimer = 0;
    var heroSeen = true;
    var hnNext = function () {
      heroNotif.classList.remove('is-in');
      heroNotif.classList.add('is-out');
      setTimeout(function () {
        hnIndex = (hnIndex + 1) % HERO_MSGS.length;
        var msg = HERO_MSGS[hnIndex];
        heroNotif.setAttribute('data-ch', msg[0]);
        hnUse.setAttribute('href', '#' + HERO_CH[msg[0]][0]);
        hnCh.textContent = HERO_CH[msg[0]][1];
        hnFrom.textContent = msg[1];
        hnText.textContent = msg[2];
        heroNotif.classList.remove('is-out');
        void heroNotif.offsetWidth;
        heroNotif.classList.add('is-in');
      }, 300);
    };
    var hnRun = function () {
      clearInterval(hnTimer);
      hnTimer = 0;
      if (heroSeen && !document.hidden) hnTimer = setInterval(hnNext, 4600);
    };
    document.addEventListener('visibilitychange', hnRun);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroSeen = entries[0].isIntersecting;
        heroVisual.classList.toggle('is-away', !heroSeen);
        hnRun();
      }).observe(heroSec);
    } else {
      hnRun();
    }
  }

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
     Votre activité : chaque question des clients, reliée par un fil à la
     page du site qui y répond (contenu des fiches <template id="p-secteur-…">)
     ================================================================ */
  // Mini-maquettes des pages (64 x 44) ; leurs couleurs sont dans styles.css (.wf)
  var WF_HEAD = '<rect class="wb" width="64" height="7"/><circle class="wd" cx="4.5" cy="3.5" r="1.1"/>' +
    '<circle class="wd" cx="8.2" cy="3.5" r="1.1"/><circle class="wd" cx="11.9" cy="3.5" r="1.1"/>';
  var WF = {
    grid: '<rect class="f2" x="5" y="11" width="16" height="13" rx="1.5"/><rect class="f2" x="24" y="11" width="16" height="13" rx="1.5"/><rect class="f2" x="43" y="11" width="16" height="13" rx="1.5"/><rect class="ac" x="7" y="13" width="8" height="3.2" rx="1.6"/><rect class="lk" x="5" y="27" width="12" height="2" rx="1"/><rect class="lk" x="24" y="27" width="10" height="2" rx="1"/><rect class="lk" x="43" y="27" width="13" height="2" rx="1"/><rect class="ln" x="5" y="31" width="7" height="2" rx="1"/><rect class="ln" x="24" y="31" width="8" height="2" rx="1"/><rect class="ln" x="43" y="31" width="6" height="2" rx="1"/><rect class="f1" x="5" y="36" width="16" height="10" rx="1.5"/><rect class="f1" x="24" y="36" width="16" height="10" rx="1.5"/><rect class="f1" x="43" y="36" width="16" height="10" rx="1.5"/>',
    product: '<rect class="f2" x="5" y="11" width="24" height="28" rx="2"/><circle class="f1" cx="17" cy="23" r="6.5"/><rect class="lk" x="33" y="12" width="24" height="3" rx="1.5"/><rect class="ln" x="33" y="18" width="17" height="2" rx="1"/><rect class="ac" x="33" y="23" width="14" height="4.4" rx="2.2"/><rect class="wa" x="33" y="31" width="26" height="8" rx="4"/><circle class="wi" cx="38" cy="35" r="1.7"/><rect class="wi" x="41.5" y="34.2" width="13" height="1.6" rx="0.8"/>',
    map: '<rect class="f1" x="5" y="11" width="54" height="21" rx="2"/><path class="rd" d="M5 27 21 19.5 38 23.5 59 15"/><path class="rd" d="M27 11 32.5 32"/><path class="ac" d="M45 25.94C42.48 23 40.8 20.48 40.8 16.7A4.2 4.2 0 1 1 49.2 16.7C49.2 20.48 47.52 23 45 25.94Z"/><circle class="wi" cx="45" cy="16.7" r="1.5"/><rect class="lk" x="5" y="36" width="20" height="2.4" rx="1.2"/><rect class="ln" x="29" y="36" width="12" height="2.4" rx="1.2"/><rect class="ln" x="45" y="36" width="14" height="2.4" rx="1.2"/>',
    delivery: '<rect class="f1" x="5" y="11" width="54" height="21" rx="2"/><path class="f2" d="M8 23.5 12.5 19.5 17 23.5z"/><rect class="f2" x="9" y="23" width="7" height="6" rx="0.8"/><path class="rt" d="M18.5 26c7-11 14 6 22-4"/><path class="ac" d="M47 25.1C44.73 22.45 43.22 20.18 43.22 16.78A3.78 3.78 0 1 1 50.78 16.78C50.78 20.18 49.27 22.45 47 25.1Z"/><circle class="wi" cx="47" cy="16.78" r="1.35"/><rect class="lk" x="5" y="36" width="24" height="2.4" rx="1.2"/><rect class="ln" x="33" y="36" width="18" height="2.4" rx="1.2"/>',
    list: '<rect class="f2" x="5" y="11" width="7" height="5.5" rx="1"/><rect class="lk" x="15" y="12" width="22" height="2" rx="1"/><rect class="ln" x="15" y="15" width="14" height="1.6" rx="0.8"/><rect class="ac" x="49" y="12.6" width="10" height="2.6" rx="1.3"/><rect class="f2" x="5" y="18.5" width="7" height="5.5" rx="1"/><rect class="lk" x="15" y="19.5" width="18" height="2" rx="1"/><rect class="ln" x="15" y="22.5" width="12" height="1.6" rx="0.8"/><rect class="lk" x="50" y="20.1" width="9" height="2.6" rx="1.3"/><rect class="f2" x="5" y="26" width="7" height="5.5" rx="1"/><rect class="lk" x="15" y="27" width="24" height="2" rx="1"/><rect class="ln" x="15" y="30" width="15" height="1.6" rx="0.8"/><rect class="lk" x="50" y="27.6" width="9" height="2.6" rx="1.3"/><rect class="f2" x="5" y="33.5" width="7" height="5.5" rx="1"/><rect class="lk" x="15" y="34.5" width="16" height="2" rx="1"/><rect class="ln" x="15" y="37.5" width="11" height="1.6" rx="0.8"/><rect class="lk" x="50" y="35.1" width="9" height="2.6" rx="1.3"/>',
    calendar: '<rect class="lk" x="5" y="11" width="18" height="2.6" rx="1.3"/><rect class="ln" x="47" y="11" width="12" height="2.6" rx="1.3"/><rect class="f1" x="5" y="17.5" width="6" height="5" rx="1"/><rect class="f2" x="12.8" y="17.5" width="6" height="5" rx="1"/><rect class="f2" x="20.6" y="17.5" width="6" height="5" rx="1"/><rect class="f1" x="28.4" y="17.5" width="6" height="5" rx="1"/><rect class="f1" x="36.2" y="17.5" width="6" height="5" rx="1"/><rect class="f1" x="44" y="17.5" width="6" height="5" rx="1"/><rect class="f1" x="51.8" y="17.5" width="6" height="5" rx="1"/><rect class="f1" x="5" y="24.1" width="6" height="5" rx="1"/><rect class="f1" x="12.8" y="24.1" width="6" height="5" rx="1"/><rect class="f1" x="20.6" y="24.1" width="6" height="5" rx="1"/><rect class="f1" x="28.4" y="24.1" width="6" height="5" rx="1"/><rect class="ac" x="36.2" y="24.1" width="6" height="5" rx="1"/><rect class="f1" x="44" y="24.1" width="6" height="5" rx="1"/><rect class="f1" x="51.8" y="24.1" width="6" height="5" rx="1"/><rect class="f2" x="5" y="30.7" width="6" height="5" rx="1"/><rect class="f1" x="12.8" y="30.7" width="6" height="5" rx="1"/><rect class="f1" x="20.6" y="30.7" width="6" height="5" rx="1"/><rect class="f1" x="28.4" y="30.7" width="6" height="5" rx="1"/><rect class="f1" x="36.2" y="30.7" width="6" height="5" rx="1"/><rect class="f2" x="44" y="30.7" width="6" height="5" rx="1"/><rect class="f1" x="51.8" y="30.7" width="6" height="5" rx="1"/>',
    text: '<rect class="lk" x="5" y="12" width="28" height="4" rx="2"/><rect class="ln" x="5" y="19.5" width="34" height="2" rx="1"/><rect class="ln" x="5" y="23.5" width="31" height="2" rx="1"/><rect class="ln" x="5" y="27.5" width="25" height="2" rx="1"/><rect class="ac" x="5" y="33" width="15" height="6" rx="3"/><rect class="f2" x="43" y="12" width="16" height="27" rx="2"/>',
    team: '<circle class="f2" cx="15" cy="19" r="5.6"/><circle class="f1" cx="15" cy="17.6" r="1.9"/><path class="f1" d="M11.7 23.2a3.3 3 0 0 1 6.6 0z"/><rect class="lk" x="9" y="28" width="12" height="2" rx="1"/><rect class="ln" x="10.5" y="32" width="9" height="1.8" rx="0.9"/><circle class="ac" cx="32" cy="19" r="5.6"/><circle class="wi" cx="32" cy="17.6" r="1.9"/><path class="wi" d="M28.7 23.2a3.3 3 0 0 1 6.6 0z"/><rect class="lk" x="26" y="28" width="12" height="2" rx="1"/><rect class="ln" x="27.5" y="32" width="9" height="1.8" rx="0.9"/><circle class="f2" cx="49" cy="19" r="5.6"/><circle class="f1" cx="49" cy="17.6" r="1.9"/><path class="f1" d="M45.7 23.2a3.3 3 0 0 1 6.6 0z"/><rect class="lk" x="43" y="28" width="12" height="2" rx="1"/><rect class="ln" x="44.5" y="32" width="9" height="1.8" rx="0.9"/>',
    call: '<rect class="lk" x="5" y="12" width="30" height="4" rx="2"/><circle class="ac" cx="52" cy="14.5" r="5.2"/><use class="wic" href="#i-phone" x="49.4" y="11.9" width="5.2" height="5.2"/><circle class="f2" cx="7" cy="23" r="1.9"/><rect class="ln" x="11" y="22" width="30" height="2" rx="1"/><circle class="f2" cx="7" cy="29" r="1.9"/><rect class="ln" x="11" y="28" width="24" height="2" rx="1"/><circle class="f2" cx="7" cy="35" r="1.9"/><rect class="ln" x="11" y="34" width="27" height="2" rx="1"/>',
    form: '<rect class="in" x="5" y="11" width="54" height="6" rx="2"/><rect class="in" x="5" y="19.5" width="26" height="6" rx="2"/><rect class="in" x="33" y="19.5" width="26" height="6" rx="2"/><rect class="in" x="5" y="28" width="54" height="5" rx="2"/><rect class="ac" x="5" y="36" width="20" height="6" rx="3"/>',
    chart: '<rect class="f2" x="7" y="29" width="4.6" height="9" rx="1"/><rect class="f2" x="13.5" y="24" width="4.6" height="14" rx="1"/><rect class="f2" x="20" y="27" width="4.6" height="11" rx="1"/><rect class="ac" x="26.5" y="18" width="4.6" height="20" rx="1"/><rect class="f1" x="5" y="38.5" width="28" height="1" rx="0.5"/><rect class="lk" x="36" y="12" width="22" height="5" rx="2.5"/><rect class="ln" x="36" y="21" width="18" height="2" rx="1"/><rect class="ln" x="36" y="25" width="14" height="2" rx="1"/><rect class="ln" x="36" y="29" width="20" height="2" rx="1"/>',
    donate: '<rect class="lk" x="5" y="11" width="26" height="3" rx="1.5"/><rect class="f1" x="5" y="17" width="54" height="4" rx="2"/><rect class="ac gr" x="5" y="17" width="35" height="4" rx="2"/><rect class="in" x="5" y="25" width="16" height="6" rx="3"/><rect class="ch" x="24" y="25" width="16" height="6" rx="3"/><rect class="in" x="43" y="25" width="16" height="6" rx="3"/><rect class="bt" x="5" y="34" width="54" height="6" rx="3"/>',
    plans: '<rect class="in" x="5" y="11" width="15" height="30" rx="2"/><rect class="lk" x="8" y="15" width="9" height="2.6" rx="1.3"/><rect class="ln" x="8" y="21" width="10" height="1.8" rx="0.9"/><rect class="ln" x="8" y="24.5" width="8" height="1.8" rx="0.9"/><rect class="f2" x="7" y="33" width="11" height="4" rx="2"/><rect class="ch" x="24.5" y="11" width="15" height="30" rx="2"/><rect class="lk" x="27.5" y="15" width="9" height="2.6" rx="1.3"/><rect class="ln" x="27.5" y="21" width="10" height="1.8" rx="0.9"/><rect class="ln" x="27.5" y="24.5" width="8" height="1.8" rx="0.9"/><rect class="ac" x="26.5" y="33" width="11" height="4" rx="2"/><rect class="in" x="44" y="11" width="15" height="30" rx="2"/><rect class="lk" x="47" y="15" width="9" height="2.6" rx="1.3"/><rect class="ln" x="47" y="21" width="10" height="1.8" rx="0.9"/><rect class="ln" x="47" y="24.5" width="8" height="1.8" rx="0.9"/><rect class="f2" x="46" y="33" width="11" height="4" rx="2"/>'
  };
  function wireframe(name) {
    return '<span class="wf" aria-hidden="true"><svg viewBox="0 0 64 44" focusable="false">' +
      WF_HEAD + (WF[name] || WF.text) + '</svg></span>';
  }

  var sectorPanel = document.getElementById('sectorPanel');
  var sectorTabs = Array.prototype.slice.call(document.querySelectorAll('.sector-tab'));
  if (sectorPanel && sectorTabs.length) {
    var sectorList = sectorTabs[0].parentElement;
    var sectorStory = sectorPanel.querySelector('.sm-story');
    var sectorBody = sectorPanel.querySelector('.sector-body');
    var sectorPhotos = Array.prototype.slice.call(sectorPanel.querySelectorAll('.sm-photos img'));
    var sectorIndex = -1;
    var sectorToken = 0;
    var thumbOn = false;

    var buildSector = function (tpl) {
      var c = tpl.content;
      var heads = c.querySelectorAll('.pn-h');
      var lead = c.querySelector('.pn-lead');
      var facts = c.querySelector('.pn-facts');
      var small = c.querySelector('.pn-small');
      var demo = c.querySelector('.pn-demo');
      var extra = tpl.getAttribute('data-extra');

      // Sur la photo : le métier, et ce que ses clients attendent
      var story = document.createDocumentFragment();
      story.appendChild(make('p', 'sm-title')).textContent = tpl.getAttribute('data-title') || '';
      if (lead) story.appendChild(make('p', 'sm-lead', lead.innerHTML));

      // À côté : chaque question du client, puis la page qui lui répond
      var body = document.createDocumentFragment();
      var qa = body.appendChild(make('div', 'qa'));
      var head = qa.appendChild(make('div', 'qa-head'));
      head.appendChild(make('p', 'qa-label')).textContent = heads[0] ? heads[0].textContent : 'Ce que vos clients se demandent';
      head.appendChild(make('p', 'qa-label')).textContent = 'Les pages de votre site qui leur répondent';
      var rows = qa.appendChild(make('ul', 'qa-rows'));
      c.querySelectorAll('.pn-asks li').forEach(function (li) {
        var row = rows.appendChild(make('li', 'qa-row'));
        var q = row.appendChild(make('p', 'qa-q'));
        q.appendChild(make('span', 'qa-bubble')).textContent = li.textContent;
        q.appendChild(make('i', 'qa-thread')).setAttribute('aria-hidden', 'true');
        var a = row.appendChild(make('div', 'qa-a', wireframe(li.getAttribute('data-w'))));
        var txt = a.appendChild(make('p'));
        txt.appendChild(make('span', 'sr-only')).textContent = 'Réponse : la page ';
        txt.appendChild(make('b')).textContent = li.getAttribute('data-page') || '';
        txt.appendChild(make('span', 'qa-d')).textContent = li.getAttribute('data-a') || '';
      });
      if (extra) {
        var more = body.appendChild(make('p', 'sp-extra'));
        more.appendChild(make('b')).textContent = 'Et aussi : ';
        more.appendChild(document.createTextNode(extra));
      }
      if (small) {
        var note = body.appendChild(make('p', 'sp-note'));
        var h = small.previousElementSibling;
        if (h && h.classList.contains('pn-h')) note.appendChild(make('b')).textContent = h.textContent + ' : ';
        Array.prototype.forEach.call(small.childNodes, function (n) { note.appendChild(n.cloneNode(true)); });
      }
      var foot = body.appendChild(make('div', 'sp-foot'));
      if (facts) {
        var dl = facts.cloneNode(true);
        dl.className = 'sp-facts';
        foot.appendChild(dl);
      }
      var actions = foot.appendChild(make('div', 'sp-actions'));
      var wa = actions.appendChild(make('a', 'btn btn-wa', WA_ICON + 'Demander un devis'));
      wa.href = waLink(tpl.getAttribute('data-wa') || 'Bonjour SIPA, je souhaite un devis pour mon activité.');
      wa.target = '_blank';
      wa.rel = 'noopener';
      if (demo) actions.appendChild(demo.cloneNode(true));
      return { story: story, body: body };
    };

    // La nouvelle photo glisse par-dessus l'ancienne, du côté du métier choisi
    var swapPhoto = function (key, dir) {
      sectorPhotos.forEach(function (img) {
        var was = img.classList.contains('is-active');
        img.classList.remove('is-entering', 'from-left');
        if (img.getAttribute('data-sector') === key) {
          img.classList.remove('is-leaving');
          img.classList.add('is-active');
          if (dir && !was) {
            void img.offsetWidth;
            img.classList.add('is-entering');
            if (dir < 0) img.classList.add('from-left');
          }
        } else {
          img.classList.toggle('is-leaving', !!dir && was);
          img.classList.remove('is-active');
        }
      });
    };
    sectorPanel.querySelector('.sm-photos').addEventListener('animationend', function () {
      sectorPhotos.forEach(function (img) { img.classList.remove('is-leaving'); });
    });

    // Pastille foncée qui glisse d'un métier à l'autre (créée au premier changement)
    var setThumb = function (tab, instant) {
      sectorList.classList.toggle('thumb-instant', instant);
      sectorList.style.setProperty('--tx', tab.offsetLeft + 'px');
      sectorList.style.setProperty('--ty', tab.offsetTop + 'px');
      sectorList.style.setProperty('--tw', tab.offsetWidth + 'px');
      sectorList.style.setProperty('--th', tab.offsetHeight + 'px');
      if (instant) getComputedStyle(sectorList, '::before').transform;
    };
    var moveThumb = function (from) {
      if (!thumbOn) {
        if (from < 0) return;
        thumbOn = true;
        setThumb(sectorTabs[from], true);
        sectorList.classList.add('has-thumb');
        getComputedStyle(sectorList, '::before').transform;
      }
      setThumb(sectorTabs[sectorIndex], false);
    };
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        if (!thumbOn) return;
        setThumb(sectorTabs[sectorIndex], true);
        sectorList.classList.remove('thumb-instant');
      }).observe(sectorList);
    }

    var renderSector = function (i, focus, animate) {
      var tab = sectorTabs[i];
      var key = tab.getAttribute('data-sector');
      var tpl = document.getElementById('p-' + key);
      if (!tpl) return;
      if (focus) tab.focus();
      if (i === sectorIndex) return;
      var from = sectorIndex;
      var moving = animate && !reduce;
      sectorIndex = i;
      sectorPanel.setAttribute('aria-labelledby', tab.id);
      sectorTabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      revealTab(tab);
      if (animate) moveThumb(from);
      swapPhoto(key, moving ? (i > from ? 1 : -1) : 0);
      var built = buildSector(tpl);
      var token = ++sectorToken;
      var commit = function () {
        if (token !== sectorToken) return;
        sectorStory.textContent = '';
        sectorStory.appendChild(built.story);
        sectorBody.textContent = '';
        sectorBody.appendChild(built.body);
        sectorPanel.classList.remove('is-swapping');
        // questions, fils et pages s'animent à chaque changement (motion.js les lance aussi à la première apparition)
        if (animate) sectorPanel.classList.add('is-shown');
      };
      if (moving) {
        sectorPanel.classList.add('is-swapping');
        setTimeout(commit, 170);
      } else commit();
    };
    tablist(sectorTabs, function (i, focus) { renderSector(i, focus, true); });
    renderSector(0, false, false);
  }

  /* ==================================================================
     Services : sur grand écran, la scène montre le service au centre de
     l'écran (ou survolé) ; ailleurs, chaque service porte sa scène
     ================================================================ */
  var svcBoard = document.querySelector('.svc-board');
  if (svcBoard) {
    var svcRows = [].slice.call(svcBoard.querySelectorAll('.svc'));
    var svcScenes = [].slice.call(svcBoard.querySelectorAll('.svc-scene'));
    var svcBox = svcBoard.querySelector('.svc-scenes');
    var svcWide = window.matchMedia('(min-width: 860px)');
    var svcStill = window.matchMedia('(prefers-reduced-motion: reduce)');
    var svcCurrent = -1, svcIO = null;

    var playScene = function (sc) {
      sc.classList.remove('is-play');
      if (svcStill.matches) return;
      void sc.offsetWidth; // relance les animations CSS de la scène
      sc.classList.add('is-play');
    };
    var showService = function (i) {
      if (i < 0 || i === svcCurrent || !svcBoard.classList.contains('is-staged')) return;
      svcCurrent = i;
      svcRows.forEach(function (r, k) { r.classList.toggle('is-active', k === i); });
      svcScenes.forEach(function (s, k) {
        s.classList.toggle('is-on', k === i);
        if (k !== i) s.classList.remove('is-play');
      });
      playScene(svcScenes[i]);
    };
    var layoutServices = function () {
      if (svcIO) { svcIO.disconnect(); svcIO = null; }
      svcCurrent = -1;
      svcRows.forEach(function (r) { r.classList.remove('is-active'); });
      if (!('IntersectionObserver' in window)) return; // navigateur ancien : la scène reste sur le premier service
      if (svcWide.matches) {
        svcScenes.forEach(function (s, k) {
          if (s.parentNode !== svcBox) svcBox.appendChild(s);
          s.classList.remove('is-play');
          s.classList.toggle('is-on', k === 0);
        });
        svcBoard.classList.remove('is-inline');
        svcBoard.classList.add('is-staged');
        // une ligne fine au milieu de l'écran : le service qui la traverse passe sur scène
        svcIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { if (e.isIntersecting) showService(svcRows.indexOf(e.target)); });
        }, { rootMargin: '-50% 0px -50% 0px' });
        svcRows.forEach(function (r) { svcIO.observe(r); });
      } else {
        svcBoard.classList.remove('is-staged');
        svcBoard.classList.add('is-inline');
        svcScenes.forEach(function (s, k) {
          if (s.parentNode !== svcRows[k]) svcRows[k].insertBefore(s, svcRows[k].firstChild);
          s.classList.remove('is-play');
          s.classList.add('is-on');
        });
        // chaque scène se joue une fois, quand elle arrive à l'écran
        svcIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            playScene(e.target);
            svcIO.unobserve(e.target);
          });
        }, { threshold: .45 });
        svcScenes.forEach(function (s) { svcIO.observe(s); });
      }
    };
    svcRows.forEach(function (r, k) {
      // un vrai mouvement de souris (pas le défilement sous un pointeur immobile)
      r.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') showService(k); });
      r.addEventListener('focusin', function () { showService(k); });
    });
    layoutServices();
    if (svcWide.addEventListener) svcWide.addEventListener('change', layoutServices);
    else if (svcWide.addListener) svcWide.addListener(layoutServices);

    // Profondeur : la photo et les cartes de la scène suivent un peu la souris (grand écran, souris seulement)
    var svcStage = svcBoard.querySelector('.svc-stage');
    var svcFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (svcStage && svcFine.matches && !svcStill.matches) {
      var tiltX = 0, tiltY = 0, tiltOn = false, tiltFrame = 0;
      var tilt = function () {
        tiltFrame = 0;
        var mx = 0, my = 0;
        if (tiltOn && svcBoard.classList.contains('is-staged')) {
          var b = svcBoard.getBoundingClientRect(), s = svcStage.getBoundingClientRect();
          mx = Math.max(-.5, Math.min(.5, (tiltX - (b.left + b.width / 2)) / b.width));
          my = Math.max(-.5, Math.min(.5, (tiltY - (s.top + s.height / 2)) / (s.height * 1.4)));
        }
        svcStage.style.setProperty('--mx', mx.toFixed(3));
        svcStage.style.setProperty('--my', my.toFixed(3));
      };
      svcBoard.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        tiltX = e.clientX; tiltY = e.clientY; tiltOn = true;
        if (!tiltFrame) tiltFrame = requestAnimationFrame(tilt);
      });
      svcBoard.addEventListener('pointerleave', function () {
        tiltOn = false;
        if (!tiltFrame) tiltFrame = requestAnimationFrame(tilt);
      });
    }
    // Section hors de l'écran : les boucles des scènes se mettent en pause
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        svcBoard.classList.toggle('is-away', !entries[0].isIntersecting);
      }).observe(svcBoard);
    }
  }

  /* ==================================================================
     Tarifs, FAQ et Contact : les scènes se jouent quand elles arrivent à l'écran
     (.is-armed : en attente, .is-play : jouée, .is-away : en pause hors écran).
     L'événement « sceneplay » prévient une scène qui a sa propre suite (la conversation de la FAQ).
     ================================================================ */
  var playEls = document.querySelectorAll('.price-top[data-play], .assure[data-play], .pricing[data-play] > .plan, .fq-scene[data-play], .ct-scene[data-play]');
  if (playEls.length && 'IntersectionObserver' in window && !reduce) {
    var playIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-play');
        en.target.dispatchEvent(new CustomEvent('sceneplay'));
        playIO.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -18% 0px' });
    var awayIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-away', !en.isIntersecting); });
    });
    playEls.forEach(function (el) {
      el.classList.add('is-armed');
      playIO.observe(el);
      awayIO.observe(el);
    });
  }

  // Profondeur à la souris : la photo et les cartes d'une scène se décalent (--mx, --my, comme pour la méthode)
  var sceneDepth = function (host, scene) {
    if (!host || !scene || reduce || !pointeurFin) return;
    var px = 0, py = 0, on = false, frame = 0;
    var apply = function () {
      frame = 0;
      var mx = 0, my = 0;
      if (on) {
        var r = scene.getBoundingClientRect();
        mx = Math.max(-.5, Math.min(.5, (px - (r.left + r.width / 2)) / (r.width * 1.2)));
        my = Math.max(-.5, Math.min(.5, (py - (r.top + r.height / 2)) / (r.height * 1.2)));
      }
      scene.style.setProperty('--mx', mx.toFixed(3));
      scene.style.setProperty('--my', my.toFixed(3));
    };
    host.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; on = true;
      if (!frame) frame = requestAnimationFrame(apply);
    });
    host.addEventListener('pointerleave', function () {
      on = false;
      if (!frame) frame = requestAnimationFrame(apply);
    });
  };
  sceneDepth(document.querySelector('.price-top'), document.querySelector('.pt-scene'));
  sceneDepth(document.querySelector('.assure'), document.querySelector('.as-photo'));

  /* ==================================================================
     Trouver ma formule : trois questions, une recommandation,
     et le message WhatsApp qui se complète à chaque réponse
     ================================================================ */
  var finder = document.getElementById('finderForm');
  var finderPlan = document.getElementById('finderPlan');
  var finderMsg = document.getElementById('finderMsg');
  var finderSend = document.getElementById('finderSend');
  if (finder && finderPlan && finderMsg && finderSend) {
    var PLANS = {
      essentiel: { name: 'Essentiel', price: 'Dès 150 000 FCFA, payable en deux fois' },
      business: { name: 'Business', price: 'Sur devis, selon le nombre de pages' },
      'sur-mesure': { name: 'Sur-mesure', price: 'Sur devis, après un échange gratuit' }
    };
    var GOALS = { presenter: 'présenter mon activité', vendre: 'vendre en ligne', gerer: 'gérer des réservations ou des clients' };
    var PAGES = { '5': 'jusqu\'à 5', plus: 'plus de 5', '?': 'je ne sais pas encore' };
    var planCards = document.querySelectorAll('[data-plan-card]');
    var emptyHtml = finderPlan.innerHTML;
    var shownLines = [finderMsg.textContent];
    var joinFr = function (arr) {
      return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' et ' + arr[arr.length - 1];
    };

    // Le message affiché est celui qui part : chaque nouvelle ligne s'écrit sous les yeux du visiteur
    var showMessage = function (lines) {
      finderMsg.textContent = '';
      lines.forEach(function (text) {
        var line = finderMsg.appendChild(document.createElement('span'));
        line.textContent = text;
        if (!reduce && shownLines.indexOf(text) < 0) line.className = 'is-new';
      });
      shownLines = lines;
      finderSend.href = waLink(lines.join('\n'));
    };

    var recommend = function () {
      var goalEl = finder.querySelector('input[name="goal"]:checked');
      var pagesEl = finder.querySelector('input[name="pages"]:checked');
      var extras = Array.prototype.map.call(finder.querySelectorAll('input[name="extra"]:checked'), function (c) { return c.value; });
      var goal = goalEl ? goalEl.value : '';
      var pages = pagesEl ? pagesEl.value : '';
      var key = '', why = '';
      if (goal === 'vendre') {
        key = 'sur-mesure';
        why = 'Pour vendre en ligne, il faut un catalogue, un panier et le paiement par Mobile Money ou par carte. Ces fonctions font partie de la formule Sur-mesure.';
      } else if (goal === 'gerer') {
        key = 'sur-mesure';
        why = 'Réservations, espaces clients ou outil de gestion : ces fonctions se conçoivent selon votre façon de travailler, en formule Sur-mesure.';
      } else if (goal && (pages === 'plus' || extras.length)) {
        key = 'business';
        var wants = (pages === 'plus' ? ['plus de 5 pages'] : []).concat(extras);
        why = 'Vous voulez ' + joinFr(wants) + '. La formule Business comprend ces options, en plus de tout ce que contient l\'Essentiel.';
      } else if (goal) {
        key = 'essentiel';
        why = pages === '?'
          ? 'Accueil, services, à propos, galerie et contact tiennent en 5 pages. S\'il vous en faut plus, le devis s\'ajuste.'
          : 'Jusqu\'à 5 pages pour présenter votre activité, avec WhatsApp sur chaque page et le référencement Google de base.';
      }

      var lines = ['Bonjour SIPA, je souhaite un devis.'];
      if (goal) lines.push('Mon site doit : ' + GOALS[goal]);
      if (pages) lines.push('Nombre de pages : ' + PAGES[pages]);
      if (extras.length) lines.push('Je veux aussi : ' + extras.join(', '));
      if (key) lines.push('Formule conseillée sur votre site : ' + PLANS[key].name);
      showMessage(lines);

      planCards.forEach(function (c) { c.classList.toggle('is-match', c.getAttribute('data-plan-card') === key); });
      // la recommandation n'est réécrite (et annoncée) que si elle change
      var sig = key ? key + '|' + why : '';
      if (sig === (finderPlan.getAttribute('data-shown') || '')) return;
      finderPlan.setAttribute('data-shown', sig);
      if (!key) {
        finderPlan.innerHTML = emptyHtml;
        return;
      }
      finderPlan.innerHTML =
        '<p class="fr-label">Formule conseillée</p><p class="fr-name"></p><p class="fr-price"></p><p class="fr-why"></p>' +
        '<button class="link-btn" type="button">Voir le détail de la formule</button>';
      finderPlan.querySelector('.fr-name').textContent = PLANS[key].name;
      finderPlan.querySelector('.fr-price').textContent = PLANS[key].price;
      finderPlan.querySelector('.fr-why').textContent = why;
      finderPlan.querySelector('.link-btn').setAttribute('data-panel', 'formule-' + key);
      if (!reduce) {
        finderPlan.classList.remove('is-updated');
        void finderPlan.offsetWidth;
        finderPlan.classList.add('is-updated');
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
    // Profondeur : la photo et les cartes de l'étape suivent un peu la souris (souris seulement, sans réduction des animations)
    var procStage = proc.querySelector('.process-stage');
    if (procStage && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
      var pX = 0, pY = 0, pOn = false, pFrame = 0;
      var procTilt = function () {
        pFrame = 0;
        var mx = 0, my = 0, sc = pOn && procPanels[idx] ? procPanels[idx].querySelector('.ms') : null;
        if (sc) {
          var r = sc.getBoundingClientRect();
          mx = Math.max(-.5, Math.min(.5, (pX - (r.left + r.width / 2)) / (r.width * 1.2)));
          my = Math.max(-.5, Math.min(.5, (pY - (r.top + r.height / 2)) / (r.height * 1.2)));
        }
        procStage.style.setProperty('--mx', mx.toFixed(3));
        procStage.style.setProperty('--my', my.toFixed(3));
      };
      procStage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        pX = e.clientX; pY = e.clientY; pOn = true;
        if (!pFrame) pFrame = requestAnimationFrame(procTilt);
      });
      procStage.addEventListener('pointerleave', function () {
        pOn = false;
        if (!pFrame) pFrame = requestAnimationFrame(procTilt);
      });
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

  /* FAQ : la conversation de la scène suit les questions ouvertes.
     La question part comme un message du client, SIPA « écrit… », puis répond.
     Sans script, le premier échange (écrit dans le HTML) reste affiché. */
  var fqScene = document.querySelector('.fq-scene');
  var fqChat = document.getElementById('faqChat');
  var fqThread = document.getElementById('faqThread');
  if (fqScene && fqChat && fqThread) {
    var fqMinute = 2;      // 10:02, l'heure du premier échange
    var fqLast = null;     // la dernière question envoyée
    var fqTimers = [];
    var fqPending = null;  // la réponse en cours d'écriture
    var fqIntro = null;    // le premier échange, rejoué quand la scène arrive à l'écran
    var fqTicks = '<svg class="fq-ticks" viewBox="0 0 16 10"><path d="M1 5.4l3 3 6.4-6.8M6.2 7.8l.6.6 6.4-6.8"/></svg>';

    var fqRow = function (me, text, time, anim) {
      var row = document.createElement('div');
      row.className = 'fq-row' + (me ? ' is-me' : '');
      var msg = document.createElement('div');
      msg.className = 'fq-msg' + (anim ? ' is-new' : '');
      msg.appendChild(document.createTextNode(text));
      var meta = document.createElement('span');
      meta.className = 'fq-meta';
      meta.textContent = time;
      if (me) meta.insertAdjacentHTML('beforeend', fqTicks);
      msg.appendChild(meta);
      row.appendChild(msg);
      return row;
    };
    // La ligne grandit (de « from » px à sa hauteur) et pousse les messages précédents vers le haut
    var fqGrow = function (row, from) {
      if (!row.animate) return;
      var to = row.offsetHeight;
      if (Math.abs(to - from) < 1) return;
      row.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    };
    var fqTrim = function () {
      while (fqThread.children.length > 8) fqThread.removeChild(fqThread.firstElementChild);
    };
    // Une réponse encore « en cours d'écriture » s'affiche tout de suite
    var fqFlush = function () {
      fqTimers.forEach(clearTimeout);
      fqTimers = [];
      if (fqPending) { var p = fqPending; fqPending = null; p(); }
    };
    var fqSend = function (ask, reply, instant) {
      fqFlush();
      var anim = !reduce && !instant;
      var time = '10:' + (fqMinute < 10 ? '0' : '') + fqMinute;
      var q = fqRow(true, ask, time, anim);
      var typing = null;
      fqThread.appendChild(q);
      if (anim) fqGrow(q, 0);
      var answer = function () {
        var r = fqRow(false, reply, time, anim);
        q.classList.add('is-read');
        fqChat.classList.remove('is-typing');
        if (typing && typing.parentNode) {
          var from = typing.offsetHeight;
          fqThread.replaceChild(r, typing);
          if (anim) fqGrow(r, from);
        } else {
          fqThread.appendChild(r);
          if (anim) fqGrow(r, 0);
        }
        fqTrim();
      };
      if (!anim) { answer(); return; }
      fqPending = answer;
      // lu (coches bleues), puis « écrit… » ; la durée suit la longueur de la réponse
      fqTimers.push(setTimeout(function () {
        q.classList.add('is-read');
        fqChat.classList.add('is-typing');
        typing = document.createElement('div');
        typing.className = 'fq-row';
        typing.innerHTML = '<div class="fq-msg fq-dots is-new"><i></i><i></i><i></i></div>';
        fqThread.appendChild(typing);
        fqGrow(typing, 0);
      }, 650));
      fqTimers.push(setTimeout(function () {
        var a = fqPending;
        fqPending = null;
        if (a) a();
      }, 650 + Math.min(2200, 900 + reply.length * 9)));
    };
    var fqStart = function (instant) {
      if (!fqIntro) return;
      var intro = fqIntro;
      fqIntro = null;
      fqSend(intro[0], intro[1], instant);
    };

    // Scène en attente (voir « .is-armed ») : le premier échange est retiré, puis rejoué à son arrivée
    if (fqScene.classList.contains('is-armed')) {
      var fqFirst = fqThread.querySelectorAll('.fq-msg');
      if (fqFirst.length === 2) {
        fqIntro = [fqFirst[0].firstChild.nodeValue, fqFirst[1].firstChild.nodeValue];
        fqThread.querySelectorAll('.fq-row').forEach(function (r) { r.remove(); });
        fqScene.addEventListener('sceneplay', function () {
          fqTimers.push(setTimeout(function () { fqStart(false); }, 1100));
        });
      }
    }
    faqItems.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open || d === fqLast || !d.dataset.ask) return;
        fqLast = d;
        fqStart(true); // la scène n'a pas encore joué : le premier échange s'affiche d'abord
        fqMinute = Math.min(fqMinute + 1, 59);
        fqSend(d.dataset.ask, d.dataset.reply || '', false);
      });
    });
    sceneDepth(document.querySelector('#faq .fq-board'), fqScene);
  }

  /* Formulaire de devis -> message WhatsApp pré-rempli.
     La scène voisine montre ce message pendant qu'on remplit le formulaire : chaque champ s'y inscrit,
     le curseur se place sur la ligne du champ actif, et la ligne d'un champ facultatif n'apparaît
     que s'il est rempli (ou en cours de saisie), comme dans le message envoyé. */
  var form = document.getElementById('contactForm');
  if (form) {
    var success = document.getElementById('formSuccess');
    var fsName = document.getElementById('fsName');
    var ctChat = document.getElementById('ctChat');
    var ctText = document.getElementById('ctText');
    var ctCaret = ctText && ctText.querySelector('.ct-caret');
    var ctSend = ctChat && ctChat.querySelector('.ct-send');
    var ctFocus = null, ctTyping = 0;
    var val = function (sel) { return form.querySelector(sel).value.trim(); };
    // Les lignes du message, dans l'ordre (k : le nom du champ et la ligne de l'aperçu)
    var quoteParts = function () {
      var features = Array.prototype.map.call(form.querySelectorAll('input[name="features"]:checked'), function (c) { return c.value; });
      return [
        { k: 'name', p: 'Nom : ', v: val('#name') },
        { k: 'phone', p: 'WhatsApp / Tél : ', v: val('#phone') },
        { k: 'email', p: 'Email : ', v: val('#email'), opt: true },
        { k: 'type', p: 'Type de projet : ', v: form.querySelector('#type').value },
        { k: 'features', p: 'Fonctions souhaitées : ', v: features.join(', '), opt: true },
        { k: 'message', p: 'Projet : ', v: val('#message') }
      ];
    };
    var quoteText = function () {
      return ['Bonjour SIPA Tech Solutions, je souhaite un devis :'].concat(quoteParts()
        .filter(function (l) { return l.v || !l.opt; })
        .map(function (l) { return l.p + l.v; })).join('\n');
    };
    // Aperçu : quiet = sans le reflet sur les lignes modifiées (chargement, remise à zéro)
    var preview = function (quiet) {
      if (!ctText) return;
      var h0 = ctText.offsetHeight;
      quoteParts().forEach(function (l) {
        var line = ctText.querySelector('[data-k="' + l.k + '"]');
        if (!line) return;
        var out = line.querySelector('.ct-v');
        var v = l.k === 'message' && l.v.length > 80 ? '…' + l.v.slice(-79) : l.v; // la fin du texte, là où l'on écrit
        var hide = !!l.opt && !v && ctFocus !== l.k;
        line.classList.toggle('is-focus', ctFocus === l.k);
        if (out.textContent === v && line.hidden === hide) return;
        out.textContent = v;
        line.hidden = hide;
        if (!quiet && !hide && !reduce && line.animate) {
          line.animate([{ backgroundColor: 'rgba(0,168,132,.24)', offset: 0 }], { duration: 900, easing: 'ease-out' });
        }
      });
      var caretLine = ctText.querySelector('[data-k="' + (ctFocus || 'message') + '"]') || ctText.lastElementChild;
      if (ctCaret && ctCaret.parentNode !== caretLine) caretLine.appendChild(ctCaret);
      ctChat.classList.toggle('is-ready', val('#name') !== '' && val('#phone') !== '' && val('#message') !== '');
      var first = ctText.querySelector('div:not([hidden])');
      ctText.classList.toggle('is-long', !!first && first.getBoundingClientRect().top < ctText.getBoundingClientRect().top - 1);
      var h1 = ctText.offsetHeight;
      if (h0 && h1 !== h0 && !reduce && ctText.animate) {
        ctText.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    };
    // Envoi : le message quitte la zone de saisie, puis le modèle vide revient
    var previewSent = function () {
      if (!ctText) return;
      if (reduce || !ctText.animate) { preview(true); return; }
      if (ctSend) ctSend.animate([{ transform: 'scale(1)' }, { transform: 'scale(.8)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      var leave = ctText.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-.9em)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
      leave.onfinish = function () {
        preview(true);
        leave.cancel();
        ctText.animate([{ opacity: 0, transform: 'translateY(.6em)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' });
      };
    };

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

      var name = val('#name');
      window.open(waLink(quoteText()), '_blank', 'noopener');
      fsName.textContent = name.split(' ')[0];
      success.hidden = false;
      form.reset();
      ctFocus = null;
      previewSent();
    });
    form.addEventListener('input', function (e) {
      var field = e.target.closest('.field');
      if (field && field.classList.contains('invalid')) {
        field.classList.remove('invalid');
        e.target.removeAttribute('aria-invalid');
      }
      if (!ctChat) return;
      preview(false);
      // pendant la frappe, le curseur reste plein ; il clignote de nouveau à l'arrêt
      ctChat.classList.add('is-typing');
      clearTimeout(ctTyping);
      ctTyping = setTimeout(function () { ctChat.classList.remove('is-typing'); }, 700);
    });
    form.addEventListener('change', function () { preview(false); });
    form.addEventListener('focusin', function (e) {
      if (!ctChat) return;
      ctFocus = e.target.name || null;
      preview(false);
    });
    form.addEventListener('focusout', function () {
      if (!ctChat) return;
      requestAnimationFrame(function () {
        if (form.contains(document.activeElement)) return;
        ctFocus = null;
        preview(false);
      });
    });
    form.querySelector('.fs-again').addEventListener('click', function () {
      success.hidden = true;
      form.querySelector('#name').focus();
    });
    preview(true); // valeurs gardées par le navigateur (retour arrière)
    sceneDepth(document.querySelector('.contact-copy'), document.querySelector('.ct-scene'));
  }

  /* Année */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
