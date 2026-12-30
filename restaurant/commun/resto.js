/* Démos restaurant SIPA Tech : panier, commande et réservation WhatsApp simulées, horaires en direct.
   La configuration de chaque page est dans <script type="application/json" id="resto-config">.
   Rien n'est envoyé : le téléphone montre ce que le restaurant recevrait. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cfgEl = document.getElementById('resto-config');
  if (!cfgEl) return;
  var C = JSON.parse(cfgEl.textContent);
  var root = document.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nf = new Intl.NumberFormat('fr-FR');
  var fmt = function (n) { return nf.format(n) + ' FCFA'; };
  var fmtS = function (n) { return nf.format(n) + ' F'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 150) : ms); }); };
  var lock = function (on) { document.dispatchEvent(new CustomEvent('resto:lock', { detail: on })); };
  var DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  var Resto = window.Resto = {
    scrollTo: function (el) { el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); },
    scrollToY: function (y) { window.scrollTo({ top: Math.max(0, y), behavior: RM ? 'auto' : 'smooth' }); }
  };

  /* ---------- Heure de Douala ---------- */
  var dtf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Douala', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
  function now() {
    var p = {};
    dtf.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
    var h = +p.hour % 24;
    return { y: +p.year, m: +p.month, d: +p.day, dow: wd, min: h * 60 + +p.minute, hhmm: (h < 10 ? '0' : '') + h + ':' + p.minute };
  }
  function addDays(t, n) { var d = new Date(Date.UTC(t.y, t.m - 1, t.d + n)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; }
  // 1020 -> « 17 h », 1410 -> « 23 h 30 »
  function hLabel(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''); }
  // 1020 -> « 17 h 00 »
  function hLabel2(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return h + ' h ' + (m < 10 ? '0' : '') + m; }
  var H = C.hours || {};
  function ranges(dow) { return H[dow] || []; }
  function openState(t) {
    var i, r;
    var today = ranges(t.dow);
    for (i = 0; i < today.length; i++) { r = today[i]; if (t.min >= r[0] && t.min < r[1]) return { open: true, close: r[1] }; }
    var yest = ranges((t.dow + 6) % 7);
    for (i = 0; i < yest.length; i++) { r = yest[i]; if (r[1] > 1440 && t.min < r[1] - 1440) return { open: true, close: r[1] }; }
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
    if (s.open) return 'Ouvert jusqu’à ' + hLabel(s.close);
    if (s.at == null) return 'Fermé';
    var when = s.day === 0 ? 'aujourd’hui' : s.day === 1 ? 'demain' : DAYS[s.dow];
    return 'Fermé, ouvre ' + when + ' à ' + hLabel(s.at);
  }
  function paintStatus() {
    var t = now(), s = openState(t);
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
  var OPEN = paintStatus();
  setInterval(function () { OPEN = paintStatus(); }, 60000);

  /* ---------- Panier ---------- */
  var KEY = 'resto-cart-' + C.id;
  var cart = [];
  try { cart = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* navigation privée */ } };
  var find = function (id) { for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i]; return null; };
  var count = function () { return cart.reduce(function (a, x) { return a + x.qty; }, 0); };
  var subtotal = function () { return cart.reduce(function (a, x) { return a + x.qty * x.price; }, 0); };

  function setQty(item, delta) {
    var it = find(item.id);
    if (!it) { if (delta <= 0) return; it = { id: item.id, name: item.name, price: +item.price, qty: 0 }; cart.push(it); }
    it.qty = Math.max(0, Math.min(30, it.qty + delta));
    if (!it.qty) cart = cart.filter(function (x) { return x !== it; });
    save();
    render();
    document.dispatchEvent(new CustomEvent('resto:cart', { detail: { id: item.id, qty: it.qty, delta: delta } }));
  }

  var bar = $('#cartbar');
  function render() {
    $$('.dish[data-id]').forEach(function (d) {
      var it = find(d.getAttribute('data-id'));
      d.classList.toggle('in-cart', !!it);
      var o = $('.qty output', d);
      if (o) o.textContent = it ? it.qty : 0;
    });
    var n = count();
    if (bar) {
      bar.hidden = n === 0;
      document.documentElement.classList.toggle('has-cart', n > 0);
      $('[data-cb-n]', bar).textContent = n;
      $('[data-cb-label]', bar).textContent = n > 1 ? n + ' articles' : '1 article';
      $('[data-cb-total]', bar).textContent = fmt(subtotal());
    }
    renderLines();
    compose();
  }

  function bump() {
    if (!bar) return;
    var c = $('.cb-count', bar);
    c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  // L'image du plat vole jusqu'au panier ; startEl permet de partir d'un autre endroit (bouton du héros…)
  function flyFrom(srcImg, startEl) {
    if (RM || !srcImg || !bar || !srcImg.animate) { bump(); return; }
    var a = (startEl || srcImg).getBoundingClientRect();
    var target = $('.cb-count', bar).getBoundingClientRect();
    if (!a.width || !target.width || a.bottom < 0 || a.top > window.innerHeight) { bump(); return; }
    var f = document.createElement('img');
    f.className = 'fly';
    f.src = srcImg.currentSrc || srcImg.src;
    f.alt = '';
    document.body.appendChild(f);
    var sx = a.left + a.width / 2 - 32, sy = a.top + a.height / 2 - 32;
    var tx = target.left + target.width / 2 - 32, ty = target.top + target.height / 2 - 32;
    var mx = (sx + tx) / 2, my = Math.min(sy, ty) - 140;
    var s0 = Math.min(3, Math.max(a.width, a.height) / 64);
    f.animate([
      { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(' + s0 + ')', borderRadius: '18%', opacity: .95 },
      { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.1)', borderRadius: '50%', opacity: 1, offset: .55 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.35)', borderRadius: '50%', opacity: .6 }
    ], { duration: 780, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = function () { f.remove(); bump(); };
  }
  function addAndFly(item, img, startEl) {
    var wasHidden = bar && bar.hidden;
    setQty(item, 1);
    // la barre du panier glisse d'abord en place, l'image part ensuite
    if (wasHidden) setTimeout(function () { flyFrom(img, startEl); }, 330); else flyFrom(img, startEl);
  }

  function itemFromDish(d) {
    return { id: d.getAttribute('data-id'), name: d.getAttribute('data-name') || $('h3', d).textContent.trim(), price: +d.getAttribute('data-price') };
  }
  $$('.dish[data-id]').forEach(function (d) {
    var add = $('[data-add]', d);
    if (add) add.addEventListener('click', function () {
      addAndFly(itemFromDish(d), $('img', d));
      var plus = $('.qty [data-q="1"]', d);
      if (plus) setTimeout(function () { plus.focus({ preventScroll: true }); }, 20);
    });
    $$('[data-q]', d).forEach(function (b) {
      b.addEventListener('click', function () {
        setQty(itemFromDish(d), +b.getAttribute('data-q'));
        if (!find(d.getAttribute('data-id')) && add) add.focus({ preventScroll: true });
      });
    });
  });

  /* Onglets de la carte */
  var tabs = $$('.m-tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
      var cat = tab.getAttribute('data-cat');
      $$('.dishes .dish').forEach(function (d) { d.hidden = cat !== 'tout' && d.getAttribute('data-cat') !== cat; });
      document.dispatchEvent(new CustomEvent('resto:tab', { detail: { cat: cat } }));
    });
  });

  /* ---------- Feuille de commande ---------- */
  var sheet = $('#orderSheet');
  var form = sheet ? $('form', sheet) : null;
  var linesEl = sheet ? $('[data-lines]', sheet) : null;
  function icon(n) { return '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function renderLines() {
    if (!linesEl) return;
    if (!cart.length) {
      linesEl.innerHTML = '<p class="empty">Le panier est vide. Ajoutez un plat depuis la carte.</p>';
    } else {
      linesEl.innerHTML = cart.map(function (x) {
        return '<div class="line" data-line="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span class="price">' + fmt(x.qty * x.price) + '</span>' +
          '<span class="qty"><button type="button" data-l="-1" aria-label="Retirer un">' + icon('minus') + '</button><output>' + x.qty + '</output>' +
          '<button type="button" data-l="1" aria-label="Ajouter un">' + icon('plus') + '</button></span><small>' + fmt(x.price) + ' l’unité</small></div>';
      }).join('');
    }
    var s = sheet && $('[data-sum]', sheet);
    if (s) {
      var sub = subtotal(), fee = deliveryFee();
      $('[data-sum-sub]', s).textContent = fmt(sub);
      var feeRow = $('[data-sum-fee-row]', s);
      if (feeRow) {
        feeRow.hidden = !isDelivery();
        $('[data-sum-fee]', s).textContent = !val('zone') ? 'selon le quartier' : fee ? fmt(fee) : 'offerte';
      }
      $('[data-sum-tot]', s).textContent = fmt(sub + fee);
    }
  }
  if (linesEl) linesEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-l]');
    if (!b) return;
    var it = find(b.closest('[data-line]').getAttribute('data-line'));
    if (it) setQty(it, +b.getAttribute('data-l'));
  });
  function fieldVal(f, name) {
    if (!f) return '';
    var el = f.elements[name];
    if (!el) return '';
    if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ''; }
    return (el.value || '').trim();
  }
  function val(name) { return fieldVal(form, name); }
  function isDelivery() { return val('mode') === 'livraison'; }
  function deliveryFee() {
    if (!isDelivery()) return 0;
    var z = val('zone');
    for (var i = 0; i < (C.zones || []).length; i++) if (C.zones[i][0] === z) return C.zones[i][1];
    return 0;
  }
  function firstName(n) { return (n || '').trim().split(/\s+/)[0] || ''; }
  function phoneOk(v) { return /^(\+?237)?[62]\d{8}$/.test(v.replace(/[\s.\-]/g, '')); }
  function greet() { var m = now().min; return m >= 4 * 60 && m < 18 * 60 ? 'Bonjour' : 'Bonsoir'; }

  function orderText() {
    var lines = ['*Commande · ' + C.name + '*'];
    cart.forEach(function (x) { lines.push(x.qty + ' × ' + x.name + ' : ' + fmtS(x.qty * x.price)); });
    if (!cart.length) lines.push('(choisissez vos plats)');
    var sub = subtotal(), fee = deliveryFee();
    var mode = val('mode');
    if (mode === 'livraison') {
      lines.push('Livraison ' + (val('zone') || '…') + ' : ' + (!val('zone') ? '…' : fee ? fmtS(fee) : 'offerte'));
      lines.push('*Total : ' + fmt(sub + fee) + '*');
      lines.push('📍 ' + ([val('zone'), val('spot')].filter(Boolean).join(', ') || '…'));
    } else {
      lines.push('*Total : ' + fmt(sub) + '*');
      lines.push(mode === 'place' ? '🍽 Sur place' : '🛍 À emporter');
    }
    lines.push('⏰ ' + (val('when') === 'heure' ? 'Pour ' + (val('time') || '…') : OPEN.open ? 'Dès que possible' : 'À l’ouverture'));
    if (val('pay')) lines.push('💳 ' + val('pay'));
    lines.push('👤 ' + (val('name') || '…') + (val('phone') ? ', ' + val('phone') : ''));
    if (val('note')) lines.push('📝 ' + val('note'));
    return lines.join('\n');
  }
  function bubbleHTML(text) { return esc(text).replace(/\*([^*\n]+)\*/g, '<b>$1</b>'); }

  /* ---------- Téléphone : aperçu et simulation ---------- */
  var TICKS = '<svg class="ticks" viewBox="0 0 16 11" aria-hidden="true"><path fill="currentColor" d="M11.07.65 5.38 7.33 2.98 5.1 2 6.13l3.43 3.21L12.12 1.6zM14.6.65 8.9 7.33l-.6-.56-.96 1.03 1.62 1.54L15.64 1.6z"/></svg>';
  var STOP = {};
  function Phone(rootEl) {
    this.root = rootEl;
    this.front = $('.ph-front', rootEl);
    this.back = $('.ph-back', rootEl);
    this.draft = $('[data-draft]', this.front);
    this.busy = false;
    this.done = false;
    this.gen = 0;
    this.lines = [];
  }
  // le brouillon suit le formulaire ; chaque ligne nouvelle ou modifiée s'allume un instant
  Phone.prototype.setDraft = function (text) {
    if (this.busy) return;
    if (this.done) this.reset();
    var prev = this.lines;
    var lines = String(text).split('\n');
    $('p', this.draft).innerHTML = lines.map(function (l) {
      return '<span class="ln' + (prev.length && prev.indexOf(l) < 0 ? ' ln-new' : '') + '">' + bubbleHTML(l) + '</span>';
    }).join('\n');
    this.lines = lines;
  };
  // arrête une simulation en cours (démo automatique interrompue par le visiteur)
  Phone.prototype.cancel = function () {
    this.gen++;
    this.busy = false;
    this.reset();
  };
  Phone.prototype.reset = function () {
    this.done = false;
    this.root.classList.remove('is-flipped');
    this.draft.classList.add('is-draft');
    this.draft.classList.remove('is-read', 'pop-in', 'is-typing');
    $$('.sim', this.root).forEach(function (n) { n.remove(); });
    $('.t', this.draft).innerHTML = '';
    var notif = $('.ph-notif', this.root);
    if (notif) notif.classList.remove('is-on');
    var typing = $('.ph-typing', this.back);
    if (typing) typing.classList.remove('is-on');
  };
  // envoie le brouillon, retourne le téléphone et montre la réponse du restaurant ;
  // la promesse rend true à la fin, false si la simulation a été arrêtée (cancel)
  Phone.prototype.run = function (o) {
    var self = this;
    if (self.busy) return Promise.resolve(false);
    self.busy = true;
    var gen = ++self.gen;
    var alive = function () { if (gen !== self.gen) throw STOP; };
    var t = now().hhmm;
    var dr = self.draft;
    $('p', dr).innerHTML = bubbleHTML(o.text);
    dr.classList.remove('is-draft', 'is-typing');
    dr.classList.add('pop-in');
    $('.t', dr).innerHTML = t + ' ' + TICKS;
    var bt = $('.ph-thread', self.back);
    var who = $('[data-ph-who]', self.back);
    if (who) who.textContent = o.client;
    var av = $('.ph-bar .ph-av', self.back);
    if (av) av.textContent = (o.client || '?').charAt(0).toUpperCase();
    var notif = $('.ph-notif', self.root);
    var typing = $('.ph-typing', bt);
    return wait(800).then(function () {
      alive();
      dr.classList.add('is-read');
      return wait(700);
    }).then(function () {
      alive();
      var inc = document.createElement('div');
      inc.className = 'bub in sim';
      inc.innerHTML = '<p>' + bubbleHTML(o.text) + '</p><span class="t">' + t + '</span>';
      bt.insertBefore(inc, typing);
      if (notif) {
        $('[data-n-title]', notif).textContent = o.notifTitle;
        $('[data-n-text]', notif).textContent = o.notifText;
      }
      self.root.classList.add('is-flipped');
      document.dispatchEvent(new CustomEvent('resto:flip', { detail: { phone: self.root } }));
      return wait(950);
    }).then(function () {
      alive();
      if (notif) notif.classList.add('is-on');
      return wait(2300);
    }).then(function () {
      alive();
      if (notif) notif.classList.remove('is-on');
      bt.appendChild(typing);
      typing.classList.add('is-on');
      return wait(1600);
    }).then(function () {
      alive();
      typing.classList.remove('is-on');
      var rep = document.createElement('div');
      rep.className = 'bub out is-read pop-in sim';
      rep.innerHTML = '<p>' + bubbleHTML(o.reply) + '</p><span class="t">' + now().hhmm + ' ' + TICKS + '</span>';
      bt.insertBefore(rep, typing);
      return wait(1500);
    }).then(function () {
      alive();
      self.busy = false;
      self.done = true;
      return true;
    }, function (e) {
      if (e === STOP) return false;
      self.busy = false;
      throw e;
    });
  };

  var orderPhone = sheet && $('[data-phone]', sheet) ? new Phone($('[data-phone]', sheet)) : null;
  function compose() { if (orderPhone) orderPhone.setDraft(orderText()); }

  function toggleOrderFields() {
    if (!form) return;
    var d = isDelivery();
    $$('[data-if-delivery]', form).forEach(function (el) { el.hidden = !d; });
    var tf = $('[data-if-time]', form);
    if (tf) tf.hidden = val('when') !== 'heure';
  }
  function fillTimes(select) {
    if (!select) return;
    var keep = select.value;
    var t = now(), s = openState(t), start, end;
    if (s.open) { start = Math.ceil((t.min + 45) / 15) * 15; end = s.close - 30; }
    else if (s.at != null) {
      start = s.at + 30;
      var r = ranges(s.dow).filter(function (x) { return x[0] === s.at; })[0];
      end = r ? r[1] - 30 : start + 240;
    } else { start = 600; end = 840; }
    var opts = [];
    for (var m = start; m <= end && opts.length < 40; m += 15) opts.push('<option>' + hLabel2(m) + '</option>');
    select.innerHTML = opts.join('');
    if (keep) select.value = keep;
  }

  function openSheet() {
    if (!sheet) return;
    if (!cart.length) { var m = document.getElementById(C.menuId || 'carte'); if (m) Resto.scrollTo(m); return; }
    fillTimes(form && form.elements.time);
    toggleOrderFields();
    render();
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
    root.classList.add('has-sheet');
    lock(true);
  }
  function closeSheet() {
    if (!sheet) return;
    if (sheet.close) sheet.close(); else { sheet.removeAttribute('open'); onSheetClose(); }
  }
  function onSheetClose() {
    root.classList.remove('has-sheet');
    lock(false);
    sheet.classList.remove('has-pop');
    if (pop && pop.parentNode === sheet) { pop.hidden = true; document.body.appendChild(pop); }
    // commande « envoyée » : on vide le panier, comme après un vrai envoi
    if (orderPhone && orderPhone.done) { cart = []; save(); render(); }
  }
  if (sheet) {
    sheet.addEventListener('close', onSheetClose);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    $$('[data-close-sheet]', sheet).forEach(function (b) { b.addEventListener('click', closeSheet); });
  }
  $$('[data-open-order]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openSheet(); }); });

  function markBad(f, name, bad) {
    var el = f.elements[name];
    var host = el && (el.closest ? el.closest('.field') : el[0] && el[0].closest('.field'));
    if (host) host.classList.toggle('is-bad', !!bad);
    return !bad;
  }
  function etaLabel() {
    var t = now();
    if (val('when') === 'heure' && val('time')) return 'à ' + val('time');
    if (!OPEN.open) return OPEN.at != null ? 'à l’ouverture (' + hLabel(OPEN.at) + ')' : 'à l’ouverture';
    return 'vers ' + hLabel2(Math.ceil((t.min + (isDelivery() ? 40 : 25)) / 5) * 5);
  }
  function fill(tpl, o) { return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  if (form) {
    var onForm = function (e) {
      toggleOrderFields();
      var fl = e.target.closest && e.target.closest('.field');
      if (fl) fl.classList.remove('is-bad');
      renderLines();
      compose();
    };
    form.addEventListener('input', onForm);
    form.addEventListener('change', onForm);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!orderPhone || orderPhone.busy || orderPhone.done) return;
      var ok = true;
      ok = markBad(form, 'name', val('name').length < 2) && ok;
      ok = markBad(form, 'phone', !phoneOk(val('phone'))) && ok;
      if (isDelivery()) { ok = markBad(form, 'zone', !val('zone')) && ok; ok = markBad(form, 'spot', val('spot').length < 3) && ok; }
      if (!cart.length) ok = false;
      if (!ok) { var bad = $('.is-bad .inp', form); if (bad) bad.focus(); return; }
      var pr = firstName(val('name'));
      var side = $('.sheet-side', sheet);
      if (side && window.innerWidth < 900) side.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      var tot = subtotal() + deliveryFee();
      var n = count();
      var replies = C.orderReply || {};
      orderPhone.run({
        text: orderText(),
        client: pr + ' (client)',
        notifTitle: pr + ', nouvelle commande',
        notifText: n + (n > 1 ? ' articles, ' : ' article, ') + fmt(tot),
        reply: fill(replies[val('mode')] || replies.livraison, { prenom: pr, total: fmt(tot), heure: etaLabel(), salut: greet() })
      }).then(function (ok) { if (ok) showPop('order'); });
    });
  }

  /* ---------- Réservation ---------- */
  var resa = $('#resaForm');
  var resaBox = resa ? resa.closest('[data-resa]') : null;
  var resaPhone = resaBox && $('[data-phone]', resaBox) ? new Phone($('[data-phone]', resaBox)) : null;
  function rv(name) { return fieldVal(resa, name); }
  function slotList(dow) {
    var rs = ranges(dow), out = [];
    if (C.resaSlots) {
      C.resaSlots.forEach(function (m) { if (rs.some(function (r) { return m >= r[0] && m <= r[1] - 30; })) out.push(m); });
    } else {
      rs.forEach(function (r) { for (var m = r[0] + 30; m <= r[1] - 90; m += 30) out.push(m); });
    }
    return out;
  }
  function isPast(k, m) { return k === 0 && m < now().min + 60; }
  function dayFull(d) { return DAYS[d.dow] + ' ' + (d.d === 1 ? '1er' : d.d) + ' ' + MONTHS[d.m - 1]; }
  function buildDays() {
    var box = $('[data-days]', resa);
    if (!box) return;
    var t = now(), html = [];
    for (var k = 0; k < 8; k++) {
      var d = addDays(t, k);
      var free = slotList(d.dow).filter(function (m) { return !isPast(k, m); }).length;
      var label = k === 0 ? 'Aujourd’hui' : k === 1 ? 'Demain' : DAYS[d.dow].slice(0, 3) + '. ' + (d.d === 1 ? '1er' : d.d);
      html.push('<label class="chip"><input type="radio" name="day" value="' + k + '" data-full="' + dayFull(d) + '" data-dow="' + d.dow + '"' + (free ? '' : ' disabled') + '><span>' + label + '</span></label>');
    }
    box.innerHTML = html.join('');
    var first = $('input:not(:disabled)', box);
    if (first) first.checked = true;
  }
  function buildSlots() {
    var box = $('[data-slots]', resa);
    if (!box) return;
    var dayIn = $('[data-days] input:checked', resa);
    if (!dayIn) { box.innerHTML = '<p class="empty">Choisissez un jour.</p>'; return; }
    var k = +dayIn.value, keep = rv('slot');
    var html = slotList(+dayIn.getAttribute('data-dow')).map(function (m) {
      return '<label class="chip"><input type="radio" name="slot" value="' + hLabel2(m) + '"' + (isPast(k, m) ? ' disabled' : '') + '><span>' + hLabel2(m) + '</span></label>';
    });
    box.innerHTML = html.join('') || '<p class="empty">Fermé ce jour-là.</p>';
    var again = keep && $('[data-slots] input[value="' + keep + '"]:not(:disabled)', resa);
    var first = again || $('[data-slots] input:not(:disabled)', resa);
    if (first) first.checked = true;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function persLabel(n) { return n + (n > 1 ? ' personnes' : ' personne'); }
  function resaText() {
    var dayIn = $('[data-days] input:checked', resa);
    var n = +rv('guests') || 2;
    var lines = ['*Réservation · ' + C.name + '*'];
    lines.push('📅 ' + (dayIn ? cap(dayIn.getAttribute('data-full')) : '…') + ' à ' + (rv('slot') || '…'));
    lines.push('👥 ' + persLabel(n));
    if (rv('occasion')) lines.push('🎉 ' + rv('occasion'));
    if (rv('area')) lines.push('🪑 ' + rv('area'));
    lines.push('👤 ' + (rv('rname') || '…') + (rv('rphone') ? ', ' + rv('rphone') : ''));
    if (rv('rnote')) lines.push('📝 ' + rv('rnote'));
    return lines.join('\n');
  }
  function resaCompose() { if (resaPhone) resaPhone.setDraft(resaText()); }
  if (resa) {
    buildDays();
    buildSlots();
    var g = resa.elements.guests;
    var gOut = $('[data-g-out]', resa);
    $$('[data-g]', resa).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = Math.max(1, Math.min(C.maxGuests || 20, (+g.value || 2) + +b.getAttribute('data-g')));
        g.value = v;
        if (gOut) gOut.textContent = v;
        resaCompose();
      });
    });
    var clearBad = function (e) { var fl = e.target.closest && e.target.closest('.field'); if (fl) fl.classList.remove('is-bad'); };
    resa.addEventListener('change', function (e) { if (e.target.name === 'day') buildSlots(); clearBad(e); resaCompose(); });
    resa.addEventListener('input', function (e) { clearBad(e); resaCompose(); });
    resa.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!resaPhone || resaPhone.busy) return;
      var ok = true;
      ok = markBad(resa, 'rname', rv('rname').length < 2) && ok;
      ok = markBad(resa, 'rphone', !phoneOk(rv('rphone'))) && ok;
      if (!rv('slot')) ok = false;
      if (!ok) { var bad = $('.is-bad .inp', resa); if (bad) bad.focus(); return; }
      var pr = firstName(rv('rname'));
      var dayIn = $('[data-days] input:checked', resa);
      var full = dayIn ? dayIn.getAttribute('data-full') : '';
      var n = +rv('guests') || 2;
      var ph = resaPhone.root.closest('.phone-wrap');
      if (ph && window.innerWidth < 900) ph.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      resaPhone.run({
        text: resaText(),
        client: pr + ' (client)',
        notifTitle: pr + ', réservation',
        notifText: persLabel(n) + ', ' + full + ' à ' + rv('slot'),
        reply: fill(C.resaReply, { prenom: pr, date: full, heure: rv('slot'), pers: persLabel(n), salut: greet() })
      }).then(function (ok) {
        if (!ok) return;
        showPop('resa');
        document.dispatchEvent(new CustomEvent('resto:resa', { detail: { pers: persLabel(n), when: full + ' à ' + rv('slot') } }));
      });
    });
    resaCompose();
  }

  /* ---------- Carte de conversion ---------- */
  var pop = $('#pop');
  function waLink(msg) { return 'https://wa.me/' + C.sipa + '?text=' + encodeURIComponent(msg); }
  $$('[data-lead]').forEach(function (a) { a.href = waLink(a.getAttribute('data-lead') || C.leadMsg); a.target = '_blank'; a.rel = 'noopener'; });
  function showPop(kind) {
    if (!pop) return;
    var host = kind === 'order' && sheet && sheet.open ? sheet : document.body;
    if (pop.parentNode !== host) { pop.hidden = true; host.appendChild(pop); void pop.offsetWidth; }
    $('[data-pop-title]', pop).textContent = kind === 'order' ? C.popOrderTitle : C.popResaTitle;
    $('[data-pop-text]', pop).textContent = kind === 'order' ? C.popOrderText : C.popResaText;
    var a = $('[data-pop-cta]', pop);
    a.href = waLink(C.leadMsg + (kind === 'order' ? ' J’ai testé la commande.' : ' J’ai testé la réservation.'));
    a.target = '_blank';
    a.rel = 'noopener';
    requestAnimationFrame(function () { pop.hidden = false; });
    setTimeout(function () { a.focus({ preventScroll: true }); }, 450);
    liftPhone(kind, host === sheet);
  }
  /* Sur téléphone, la carte couvre le bas de l'écran : on remonte le téléphone
     pour que la réponse du restaurant reste lisible au-dessus d'elle. */
  function liftPhone(kind, inSheet) {
    if (window.innerWidth >= 900) return;
    var ph = inSheet ? $('.phone', sheet) : $('[data-resa] .phone');
    if (!ph) return;
    if (inSheet) sheet.classList.add('has-pop');
    setTimeout(function () {
      var room = window.innerHeight - pop.offsetHeight - 28;
      var delta = ph.getBoundingClientRect().bottom - room;
      if (delta <= 2) return;
      if (inSheet) sheet.scrollBy({ top: delta, behavior: RM ? 'auto' : 'smooth' });
      else Resto.scrollToY(window.scrollY + delta);
    }, 120);
  }
  if (pop) $('[data-pop-close]', pop).addEventListener('click', function () { pop.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop && !pop.hidden) pop.hidden = true; });

  /* ---------- Poisson au choix (braiserie) ---------- */
  var fish = $('[data-fish]');
  if (fish) {
    var fOut = $('[data-fish-price]', fish), fTitle = $('[data-fish-title]', fish), fSide = $('[data-fish-side]', fish);
    var pick = function (n) { return $('input[name="' + n + '"]:checked', fish); };
    var last = 0;
    var sizeOf = function (f, s) { return f.getAttribute('data-g') === 'f' ? s.getAttribute('data-label-f') : s.getAttribute('data-label'); };
    var upd = function () {
      var f = pick('fish'), s = pick('size'), sd = pick('side');
      var price = f.getAttribute('data-prices').split(',').map(Number)[+s.value] + (+sd.getAttribute('data-extra') || 0);
      fTitle.textContent = f.getAttribute('data-name') + ' ' + sizeOf(f, s);
      if (fSide) fSide.textContent = 'avec ' + sd.getAttribute('data-label');
      countTo(fOut, last, price);
      last = price;
      $$('[data-fish-img]', fish).forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-fish-img') === f.value); });
      fish.setAttribute('data-size', s.value);
      return { f: f, s: s, sd: sd, price: price };
    };
    fish.addEventListener('change', function () { upd(); document.dispatchEvent(new CustomEvent('resto:fish')); });
    upd();
    var fishAdd = $('[data-fish-add]', fish);
    fishAdd.addEventListener('click', function () {
      var r = upd();
      addAndFly({
        id: 'poisson-' + r.f.value + '-' + r.s.value + '-' + r.sd.value,
        name: r.f.getAttribute('data-name') + ' ' + sizeOf(r.f, r.s) + ', ' + r.sd.getAttribute('data-label'),
        price: r.price
      }, $('[data-fish-img].is-on', fish));
    });
  }
  function countTo(el, from, to) {
    if (!el) return;
    if (RM || !from || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 450;
    (function step(ts) {
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round((from + (to - from) * e) / 50) * 50);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    })(t0);
  }

  /* ---------- Plat du jour (maison) ---------- */
  var week = $('[data-week]');
  if (week) {
    var tdow = now().dow;
    $$('[data-dow]', week).forEach(function (d) {
      var dow = +d.getAttribute('data-dow');
      var isT = dow === tdow;
      var item = function () {
        return { id: 'jour-' + dow, name: d.getAttribute('data-name') + ' (' + (isT ? 'plat du jour' : DAYS[dow]) + ')', price: +d.getAttribute('data-price') };
      };
      d.classList.toggle('is-today', isT);
      if (isT) {
        d.setAttribute('aria-current', 'date');
        $$('[data-today-name]').forEach(function (el) { el.textContent = d.getAttribute('data-name'); });
        // sans JS, le HTML dit « Le plat du jour » (jamais un jour figé qui serait faux 6 jours sur 7)
        $$('[data-today-day]').forEach(function (el) { el.textContent = 'Aujourd’hui, ' + DAYS[tdow]; });
        $$('[data-today-price]').forEach(function (el) { el.textContent = fmt(+d.getAttribute('data-price')); });
        // la scène « déjeuner au bureau » commande le vrai plat du jour
        var dImg = $('img', d);
        $$('[data-today-img]').forEach(function (im) { if (dImg) { im.src = dImg.getAttribute('src'); im.alt = ''; } });
        $$('[data-today-row]').forEach(function (r) {
          r.setAttribute('data-name', d.getAttribute('data-name'));
          r.setAttribute('data-price', d.getAttribute('data-price'));
          var rb = $('.spm-t b', r), rs = $('.spm-t small', r);
          if (rb) rb.textContent = d.getAttribute('data-name');
          if (rs) rs.textContent = 'Plat du jour, ' + fmtS(+d.getAttribute('data-price'));
        });
        $$('[data-add-today]').forEach(function (b) {
          b.addEventListener('click', function () {
            var src = b.getAttribute('data-fly') ? $(b.getAttribute('data-fly')) : null;
            addAndFly(item(), $('img', d), src || b);
          });
        });
      }
      var b2 = $('[data-add-day]', d);
      if (b2) b2.addEventListener('click', function () { addAndFly(item(), $('img', d)); });
    });
    // sur téléphone, la bande des plats s'ouvre sur le plat du jour
    var todayEl = $('.is-today', week);
    if (todayEl && week.scrollWidth > week.clientWidth + 4) {
      week.scrollLeft = Math.max(0, todayEl.offsetLeft - (week.clientWidth - todayEl.offsetWidth) / 2);
    }
  }

  /* ---------- Compte à rebours du déjeuner au bureau ---------- */
  var cd = $('[data-countdown]');
  if (cd) {
    var parse = function (s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; };
    var dl = parse(cd.getAttribute('data-deadline')), st0 = parse(cd.getAttribute('data-start'));
    var off = (cd.getAttribute('data-off') || '').split(',').filter(Boolean).map(Number);
    var txt = $('[data-cd-text]', cd), clock = $('[data-cd-clock]', cd);
    var tick = function () {
      var t = now(), left = dl - t.min, closedDay = off.indexOf(t.dow) > -1;
      cd.classList.toggle('is-late', closedDay || left <= 0 || t.min < st0);
      if (closedDay) {
        txt.textContent = 'Pas de livraison au bureau le week-end. Lundi, commandez avant ' + hLabel(dl) + '.';
        clock.textContent = 'Lundi';
      } else if (t.min < st0) {
        txt.textContent = 'Les commandes du midi ouvrent à ' + hLabel(st0) + '. Livraison entre 12 h et 13 h 30.';
        clock.textContent = hLabel(st0);
      } else if (left > 0) {
        var h = Math.floor(left / 60), m = left % 60;
        txt.textContent = 'Il reste ce temps pour commander. Livraison au bureau entre 12 h et 13 h 30.';
        clock.textContent = (h ? h + ' h ' + (m < 10 ? '0' : '') : '') + m + ' min';
      } else {
        txt.textContent = 'Trop tard pour ce midi. Demain, commandez avant ' + hLabel(dl) + ' pour être livré au bureau.';
        clock.textContent = 'Demain';
      }
    };
    tick();
    setInterval(tick, 30000);
  }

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
    $$('a, [data-close-nav]', mnav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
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
      try { sessionStorage.setItem('resto-veil', JSON.stringify({ c: a.getAttribute('data-veil'), n: a.getAttribute('data-name'), f: a.getAttribute('data-font') })); } catch (x) { /* */ }
      setTimeout(function () { location.href = a.href; }, 620);
    });
  });
  if (veil) {
    var v = null;
    try { v = JSON.parse(sessionStorage.getItem('resto-veil') || 'null'); sessionStorage.removeItem('resto-veil'); } catch (x) { v = null; }
    if (v && !RM) {
      veil.style.setProperty('--veil', v.c || '#0e1530');
      veil.style.setProperty('--veil-font', v.f || 'inherit');
      $('b', veil).textContent = v.n || '';
      veil.className = 'veil is-out';
      root.classList.add('from-veil');
      setTimeout(function () { veil.className = 'veil'; }, 1100);
    }
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted && veil) veil.className = 'veil'; });

  render();
  Resto.now = now;
  Resto.openState = openState;
  Resto.fmt = fmt;
  Resto.fmtS = fmtS;
  Resto.esc = esc;
  Resto.cart = function () { return cart; };
  Resto.RM = RM;
  // pour scene.js : démos automatiques des téléphones et du diaporama
  Resto.C = C;
  Resto.add = addAndFly;
  Resto.fill = fill;
  Resto.greet = greet;
  Resto.hLabel = hLabel;
  Resto.hLabel2 = hLabel2;
  Resto.addDays = addDays;
  Resto.dayFull = dayFull;
  Resto.persLabel = persLabel;
  Resto.resaPhone = typeof resaPhone !== 'undefined' ? resaPhone : null;
  Resto.resaCompose = typeof resaCompose === 'function' ? resaCompose : function () {};
  root.classList.add('resto-ready');
})();
