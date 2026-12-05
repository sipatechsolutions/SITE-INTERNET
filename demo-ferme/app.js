/* La Ferme Renaissance, démo (SIPA Tech Solutions). Données fictives. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nb = s => String(s).replace(/[   ]/g, ' ');
  const fmt = (n, d = 0) => nb(n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const eur = n => `${fmt(n, Number.isInteger(n) ? 0 : 2)} €`;
  const fcfa = n => `≈ ${fmt(Math.round(n * 655.957 / 100) * 100)} FCFA`;
  const mailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function scrollToEl(el) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - ($('.top').offsetHeight + 12);
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    const host = $$('dialog[open]').pop() || document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }
  function showErr(el, msg) { el.textContent = msg; el.hidden = !msg; }
  function markErr(input, on) { const f = input.closest('.f'); if (f) f.classList.toggle('has-err', on); }

  /* ---------- Chiffres clés ---------- */
  function countUp(el) {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    if (reduce) return;
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 1400);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* Lance fn une seule fois, quand el devient visible (tout de suite si l'API manque). */
  const hasIO = 'IntersectionObserver' in window;
  function whenSeen(el, fn, threshold) {
    if (!hasIO) { fn(); return; }
    const o = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) { o.disconnect(); fn(); }
    }, { threshold });
    o.observe(el);
  }

  /* ---------- Collecte ---------- */
  const CAMP = { base: 18450, donors: 214, goal: 25000, end: new Date(2026, 11, 28) };
  const gifts = store.get('ferme-dons', { sum: 0, n: 0 });
  let gaugeShown = false;
  function renderCampaign(show) {
    if (show) gaugeShown = true;
    const sum = CAMP.base + gifts.sum;
    $('#campSum').textContent = eur(sum);
    $('#campDonors').textContent = fmt(CAMP.donors + gifts.n);
    const days = Math.max(0, Math.ceil((CAMP.end - new Date()) / 864e5));
    $('#campDays').textContent = days;
    const pct = Math.min(100, sum / CAMP.goal * 100);
    $('#campGauge').setAttribute('aria-label', `${Math.round(pct)} % de l’objectif atteint`);
    if (gaugeShown) $('#campBar').style.width = `${pct}%`;
  }

  /* ---------- Dons : montants et impact ---------- */
  const AMOUNTS = { once: [20, 50, 100], month: [10, 25, 50] };
  function impact(freq, a) {
    if (!(a >= 5)) return ['Choisissez un montant à partir de 5 €.', ''];
    let main;
    if (freq === 'month') {
      const y = a * 12;
      main = `Soit <b>${eur(y)} par an</b> : ${y < 200 ? 'les semences de toute une saison de maraîchage' : y < 500 ? 'l’équipement complet d’un résident à son arrivée' : 'le permis de conduire d’un résident, souvent la clé de son premier emploi'}.`;
    } else if (a < 20) main = `<b>${eur(a)}</b> achètent des semences et des petits outils pour les parcelles.`;
    else if (a < 50) main = `<b>${eur(a)}</b> financent ${a * 3} plants de légumes pour la saison.`;
    else if (a < 100) { const w = Math.floor(a / 50); main = `<b>${eur(a)}</b> financent ${w > 1 ? w + ' semaines' : 'une semaine'} de formation en menuiserie pour un résident.`; }
    else if (a < 250) { const m = Math.floor(a / 100); main = `<b>${eur(a)}</b> couvrent ${m > 1 ? m + ' mois' : 'un mois'} de suivi social pour un résident.`; }
    else main = `<b>${eur(a)}</b> financent ${Math.floor(a / 25)} m² de la nouvelle serre.`;
    const cost = Math.round(a * 34) / 100;
    const tax = `Après la réduction d’impôt de 66 %, ce don vous revient à ${eur(cost)}${freq === 'month' ? ' par mois' : ''}. Équivalent : ${fcfa(a)}.`;
    return [main, tax];
  }
  function amountButtons(box, freq, value, attr) {
    box.innerHTML = AMOUNTS[freq].map(a => `<button class="amt" type="button" ${attr}="${a}" aria-pressed="${a === value}"><b>${a} €</b><small>${fcfa(a)}</small></button>`).join('');
  }

  /* Widget « Faire un don » */
  const give = { freq: 'once', amount: 50 };
  function renderGive() {
    amountButtons($('#amounts'), give.freq, give.amount, 'data-amt');
    const [main, tax] = impact(give.freq, give.amount);
    $('#giveImpact').innerHTML = main;
    $('#giveTax').textContent = tax;
    $('#giveBtn').textContent = give.amount >= 5 ? `Donner ${eur(give.amount)}${give.freq === 'month' ? ' par mois' : ''}` : 'Choisir un montant';
    $$('[data-freq]').forEach(b => { const on = b.dataset.freq === give.freq; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
  }
  $('#giveOther').addEventListener('input', e => {
    const v = parseFloat(e.target.value);
    give.amount = v >= 0 ? v : (AMOUNTS[give.freq][1]);
    renderGive();
  });
  $('#give').addEventListener('submit', e => {
    e.preventDefault();
    if (!(give.amount >= 5)) { toast('Le don minimum est de 5 €.'); return; }
    openDon({ freq: give.freq, amount: give.amount, step: 2 });
  });

  /* ---------- Don en trois étapes ---------- */
  const don = $('#don');
  const dst = { step: 1, freq: 'once', amount: 50 };
  function renderDonAmount() {
    amountButtons($('#donAmounts'), dst.freq, dst.amount, 'data-damt');
    const [main, tax] = impact(dst.freq, dst.amount);
    $('#donImpact').innerHTML = main;
    $('#donTax').textContent = tax;
    $$('[data-dfreq]').forEach(b => { const on = b.dataset.dfreq === dst.freq; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
  }
  function setDonStep(n) {
    dst.step = n;
    $$('.dstep').forEach(s => { s.hidden = +s.dataset.d !== n; });
    $$('#donSteps li').forEach((li, i) => { li.classList.toggle('is-on', i === n - 1); li.classList.toggle('is-done', i < n - 1); });
    $('#donBack').hidden = n === 1;
    $('#donNext').innerHTML = n === 3 ? `Confirmer mon don de ${eur(dst.amount)}${dst.freq === 'month' ? ' par mois' : ''}` : 'Continuer <svg class="ic"><use href="#i-arrow"/></svg>';
    showErr($('#donErr'), '');
    if (n === 3) {
      const pay = $('input[name="pay"]:checked').value;
      $('#donRecap').innerHTML = `<li><span>Don</span><b>${eur(dst.amount)}${dst.freq === 'month' ? ' par mois' : ', une fois'}</b></li><li><span>Donateur</span><b>${esc($('#dFirst').value.trim())} ${esc($('#dLast').value.trim())}</b></li><li><span>Reçu fiscal</span><b>${$('#dReceipt').checked ? 'Oui, par e-mail' : 'Non'}</b></li><li><span>Paiement</span><b>${pay}</b></li><li><span>Coût réel après impôt</span><b>${eur(Math.round(dst.amount * 34) / 100)}</b></li>`;
    }
  }
  function openDon(opts = {}) {
    dst.freq = opts.freq || 'once';
    dst.amount = opts.amount || (dst.freq === 'month' ? 25 : 50);
    $('#donForm').hidden = false;
    $('#donDone').hidden = true;
    $('#donOther').value = AMOUNTS[dst.freq].includes(dst.amount) ? '' : dst.amount;
    $$('#donForm .has-err').forEach(f => f.classList.remove('has-err'));
    $('.m-head', don).hidden = false;
    renderDonAmount();
    setDonStep(opts.step || 1);
    if (!don.open) don.showModal();
    $('.m-close', don).focus({ preventScroll: true });
  }
  $('#donOther').addEventListener('input', e => { const v = parseFloat(e.target.value); dst.amount = v >= 0 ? v : AMOUNTS[dst.freq][1]; renderDonAmount(); });
  $('#dReceipt').addEventListener('change', e => { $('#dAddr').hidden = !e.target.checked; });
  $('#donForm').addEventListener('input', e => { showErr($('#donErr'), ''); if (e.target.closest('.f')) markErr(e.target, false); });
  $$('input[name="pay"]').forEach(r => r.addEventListener('change', () => setDonStep(3)));
  $('#donBack').addEventListener('click', () => setDonStep(Math.max(1, dst.step - 1)));
  $('#donForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#donErr');
    if (dst.step === 1) {
      if (!(dst.amount >= 5)) { showErr(err, 'Le don minimum est de 5 €.'); return; }
      setDonStep(2);
      return;
    }
    if (dst.step === 2) {
      const req = [$('#dFirst'), $('#dLast')];
      if ($('#dReceipt').checked) req.push($('#dStreet'), $('#dCity'));
      let bad = req.filter(i => !i.value.trim());
      const mail = $('#dMail');
      if (!mailOk(mail.value)) bad.push(mail);
      req.concat(mail).forEach(i => markErr(i, bad.includes(i)));
      if (bad.length) {
        const onlyMail = bad.length === 1 && bad[0] === mail && mail.value.trim();
        showErr(err, onlyMail ? 'Vérifiez votre adresse e-mail.' : 'Merci de compléter les champs en rouge.');
        bad[0].focus({ preventScroll: true });
        return;
      }
      setDonStep(3);
      return;
    }
    gifts.sum += dst.amount;
    gifts.n += 1;
    store.set('ferme-dons', gifts);
    renderCampaign();
    const first = esc($('#dFirst').value.trim());
    const [main] = impact(dst.freq, dst.amount);
    $('#donForm').hidden = true;
    $('.m-head', don).hidden = true;
    const done = $('#donDone');
    done.innerHTML = `<div class="done-ic"><svg class="ic"><use href="#i-heart"/></svg></div><h2>Merci, ${first}&nbsp;!</h2>
      <p>${main}${$('#dReceipt').checked ? ` Votre reçu fiscal arrive à ${esc($('#dMail').value.trim())}.` : ''}</p>
      <ul class="recap"><li><span>Don</span><b>${eur(dst.amount)}${dst.freq === 'month' ? ' par mois' : ''}</b></li><li><span>Paiement</span><b>${$('input[name="pay"]:checked').value} (simulé)</b></li><li><span>Collecte de la serre</span><b>${eur(CAMP.base + gifts.sum)} sur 25 000 €</b></li></ul>
      <div class="done-actions"><button class="btn btn-ghost" type="button" data-share><svg class="ic"><use href="#i-share"/></svg> Partager la collecte</button><button class="btn btn-leaf" type="button" data-close>Fermer</button></div>`;
    done.hidden = false;
    $('.m-close', don).focus({ preventScroll: true });
    toast('Don enregistré (simulation). Merci !');
  });

  /* ---------- Bénévolat ---------- */
  let vstep = 1;
  function setVolStep(n) {
    vstep = n;
    $$('.vstep').forEach(s => { s.hidden = +s.dataset.step !== n; });
    $$('#benevole .steps li').forEach((li, i) => { li.classList.toggle('is-on', i === n - 1); li.classList.toggle('is-done', i < n - 1); });
    $('#volBack').hidden = n === 1;
    $('#volNext').innerHTML = n === 3 ? 'Envoyer ma candidature' : 'Continuer <svg class="ic"><use href="#i-arrow"/></svg>';
    showErr($('#volErr'), '');
  }
  $('#volBack').addEventListener('click', () => setVolStep(Math.max(1, vstep - 1)));
  /* Le message d'erreur disparaît pendant la saisie, pas au blur : au blur, le bouton
     remonterait entre l'appui et le relâchement de la souris et le clic serait perdu. */
  $('#volForm').addEventListener('input', e => { showErr($('#volErr'), ''); if (e.target.closest('.f')) markErr(e.target, false); });
  $('#volForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#volErr');
    const wishes = $$('#volWish input:checked').map(i => i.value);
    const days = $$('#volDays input:checked').map(i => i.value);
    if (vstep === 1) { if (!wishes.length) { showErr(err, 'Choisissez au moins un domaine.'); return; } setVolStep(2); return; }
    if (vstep === 2) { if (!days.length) { showErr(err, 'Choisissez au moins un jour.'); return; } setVolStep(3); return; }
    const name = $('#volName'), tel = $('#volTel'), mail = $('#volMail');
    const bad = [];
    if (name.value.trim().length < 2) bad.push(name);
    if (tel.value.replace(/\D/g, '').length < 8) bad.push(tel);
    if (!mailOk(mail.value)) bad.push(mail);
    [name, tel, mail].forEach(i => markErr(i, bad.includes(i)));
    if (bad.length) { showErr(err, 'Merci de compléter les champs en rouge : nom, téléphone (8 chiffres au moins) et e-mail.'); return; }
    const first = esc(name.value.trim().split(/\s+/)[0]);
    const done = $('#volDone');
    done.innerHTML = `<div class="done-ic"><svg class="ic"><use href="#i-check"/></svg></div><h4>Merci, ${first}&nbsp;!</h4>
      <p>Clémence, notre coordinatrice des bénévoles, vous appelle sous 48 heures pour organiser une première visite de la ferme.</p>
      <ul class="recap"><li><span>Domaines</span><b>${wishes.join(', ')}</b></li><li><span>Jours</span><b>${days.join(', ')}</b></li><li><span>Rythme</span><b>${$('#volFreq').value}</b></li></ul>
      <div class="done-actions"><button class="btn btn-ghost" type="button" data-vol-reset>Modifier ma candidature</button></div>`;
    $('#volForm').hidden = true;
    $('#benevole .steps').hidden = true;
    done.hidden = false;
    toast('Candidature envoyée (simulation).');
  });

  /* ---------- Ateliers ---------- */
  const ATELIERS = {
    maraichage: {
      img: 'img/atelier-maraichage.webp', tag: '9 résidents · encadrés par Paul, maraîcher', title: 'Maraîchage biologique',
      desc: 'Trois hectares cultivés sans pesticides : tomates, piments, gombo, amarante, aubergines et salades. Les résidents suivent toute la chaîne, du semis à la vente des paniers le vendredi.',
      learn: ['Préparer le sol, semer et repiquer', 'Planifier les cultures selon les saisons', 'Irriguer sans gaspiller l’eau', 'Récolter, conditionner et vendre'],
      facts: ['30 h par semaine', 'Certificat de compétences agricoles', '6 anciens résidents installés à leur compte'],
      quote: ['« Le premier jour, je ne savais pas tenir une houe. Aujourd’hui, c’est moi qui montre les gestes aux nouveaux. »', 'Awa, ancienne résidente'],
    },
    menuiserie: {
      img: 'img/atelier-menuiserie.webp', tag: '5 résidents · encadrés par Jean-Marc, artisan menuisier', title: 'Menuiserie',
      desc: 'Dans l’atelier, les résidents fabriquent les bacs de culture, le mobilier de la ferme et des meubles sur commande. Chaque projet va du plan à la livraison chez le client.',
      learn: ['Lire un plan et prendre des mesures', 'Utiliser les machines en sécurité', 'Assembler, poncer et vernir', 'Préparer un devis simple et livrer'],
      facts: ['30 h par semaine', 'Préparation au CAP menuisier', '45 commandes livrées en 2026'],
      quote: ['« Un client m’a serré la main en recevant sa bibliothèque. Ça faisait des années que personne ne m’avait dit merci. »', 'Moussa, ancien résident'],
    },
    cuisine: {
      img: 'img/atelier-cuisine.webp', tag: '4 résidents · encadrés par Mireille, cheffe', title: 'Cuisine solidaire',
      desc: 'Chaque midi, l’atelier cuisine nourrit les quarante personnes de la ferme avec les légumes du jour. Le vendredi, il prépare des plats à emporter vendus avec les paniers.',
      learn: ['Hygiène et sécurité alimentaire', 'Cuisiner les produits de saison', 'Organiser un service de 40 couverts', 'Gérer les stocks et limiter le gaspillage'],
      facts: ['30 h par semaine', 'Attestation d’hygiène alimentaire', '9 000 repas servis en 2026'],
      quote: ['« On cuisine ce qu’on a récolté le matin. Je ne mangerai plus jamais comme avant. »', 'Résident de l’atelier cuisine'],
    },
  };
  const atDlg = $('#atelier');
  function openAtelier(k) {
    const A = ATELIERS[k];
    $('#atImg').src = A.img;
    $('#atImg').alt = '';
    $('#atTag').textContent = A.tag;
    $('#atTitle').textContent = A.title;
    $('#atDesc').textContent = A.desc;
    $('#atLearn').innerHTML = A.learn.map(l => `<li>${l}</li>`).join('');
    $('#atFacts').innerHTML = A.facts.map(f => `<li>${f}</li>`).join('');
    $('#atQuote').innerHTML = `${A.quote[0]}<cite>${A.quote[1]}</cite>`;
    atDlg.showModal();
    atDlg.scrollTop = 0;
    $('.m-close', atDlg).focus({ preventScroll: true });
  }

  /* ---------- Galerie ---------- */
  const CATS = { maraichage: 'Maraîchage', menuiserie: 'Menuiserie', cuisine: 'Cuisine', vie: 'Vie de la ferme' };
  const PHOTOS = [
    ['galerie-1', 'maraichage', 'La récolte du matin : poivrons, tomates et concombres', 1000, 668],
    ['galerie-3', 'menuiserie', 'Tracé d’un plan à l’atelier', 667, 1000],
    ['atelier-cuisine', 'cuisine', 'Le repas de midi pour toute la ferme', 900, 506],
    ['galerie-5', 'maraichage', 'Concombres grimpants dans notre petite serre', 1000, 667],
    ['galerie-4', 'maraichage', 'Cueillette dans les parcelles', 755, 1000],
    ['mission', 'vie', 'Préparation d’une parcelle en équipe', 1200, 800],
    ['galerie-6', 'menuiserie', 'Tri des planches à l’atelier', 1000, 667],
    ['galerie-7', 'cuisine', 'Les légumes du jour, avant de passer en cuisine', 1000, 667],
    ['galerie-2', 'maraichage', 'Paillage des parcelles avant la saison sèche', 1000, 667],
    ['atelier-menuiserie', 'menuiserie', 'Perçage d’une planche pour les bacs de culture', 600, 900],
    ['galerie-8', 'maraichage', 'Travail du sol à la houe', 800, 1000],
    ['hero-sm', 'vie', 'Journée portes ouvertes 2026', 960, 640],
  ];
  let galFilter = '';
  let lbList = [];
  let lbI = 0;
  function renderGallery() {
    $('#galFilters').innerHTML = `<button class="flt" type="button" data-gal="" aria-pressed="${!galFilter}">Tout</button>`
      + Object.entries(CATS).map(([k, l]) => `<button class="flt" type="button" data-gal="${k}" aria-pressed="${galFilter === k}">${l}</button>`).join('');
    $('#gallery').innerHTML = PHOTOS.map(([src, cat, cap, w, h], i) => `<button class="ph${galFilter && galFilter !== cat ? ' hide' : ''}" type="button" data-ph="${i}" aria-label="Agrandir : ${cap}"><img src="img/${src}.webp" alt="${cap}" loading="lazy" width="${w}" height="${h}" /><span>${CATS[cat]}</span></button>`).join('');
  }
  const lb = $('#lightbox');
  function showLB() {
    const [src, cat, cap] = PHOTOS[lbList[lbI]];
    $('#lbImg').src = `img/${src}.webp`;
    $('#lbImg').alt = cap;
    $('#lbCap').textContent = `${cap} · ${CATS[cat]} · ${lbI + 1} / ${lbList.length}`;
  }
  lb.addEventListener('click', e => {
    const b = e.target.closest('[data-lb]');
    if (b) { if (b.dataset.lb === 'close') lb.close(); else { lbI = (lbI + +b.dataset.lb + lbList.length) % lbList.length; showLB(); } }
    else if (e.target === lb) lb.close();
  });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { lbI = (lbI + (e.key === 'ArrowRight' ? 1 : -1) + lbList.length) % lbList.length; showLB(); }
  });

  /* ---------- Événements ---------- */
  const EVENTS = [
    { id: 'noel', d: new Date(2026, 11, 19, 10), title: 'Portes ouvertes et marché de Noël', desc: 'Visite des ateliers avec les résidents, marché de légumes et d’objets en bois, repas préparé par l’atelier cuisine.', hours: '10 h – 17 h', price: 'Entrée libre', seats: 120, taken: 87 },
    { id: 'serre', d: new Date(2027, 0, 9, 8, 30), title: 'Chantier bénévole : montage de la serre', desc: 'Une journée pour monter l’ossature de la nouvelle serre avec les résidents. Gants, outils et repas fournis.', hours: '8 h 30 – 16 h', price: 'Gratuit', seats: 30, taken: 22 },
    { id: 'repas', d: new Date(2027, 0, 24, 12, 30), title: 'Repas solidaire de la nouvelle année', desc: 'Un déjeuner cuisiné par l’atelier, en présence des résidents et des partenaires. Les bénéfices financent les formations.', hours: '12 h 30 – 15 h', price: '15 € par personne', seats: 60, taken: 51 },
  ];
  const myEv = store.get('ferme-events', {});
  const evLeft = ev => ev.seats - ev.taken - (myEv[ev.id] || 0);
  function renderEvents() {
    $('#events').innerHTML = EVENTS.map(ev => {
      const left = evLeft(ev);
      const mine = myEv[ev.id];
      const day = ev.d.toLocaleDateString('fr-FR', { weekday: 'long' });
      return `<article class="event${mine ? ' is-in' : ''}">
        <div class="ev-date"><div class="d"><b>${ev.d.getDate()}</b><small>${ev.d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small></div><p>${day.charAt(0).toUpperCase() + day.slice(1)}<br />${ev.d.getFullYear()}</p></div>
        <h3>${ev.title}</h3><p>${ev.desc}</p>
        <ul class="ev-meta"><li><svg class="ic"><use href="#i-clock"/></svg>${ev.hours}</li><li><svg class="ic"><use href="#i-pin"/></svg>À la ferme</li><li><svg class="ic"><use href="#i-heart"/></svg>${ev.price}</li></ul>
        <p class="seats" style="--w:${Math.round((ev.seats - left) / ev.seats * 100)}%">${mine ? `Vous êtes inscrit (${mine} personne${mine > 1 ? 's' : ''})` : `${left} place${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''} sur ${ev.seats}`}<i></i></p>
        <button class="btn ${mine ? 'btn-ghost' : 'btn-leaf'} btn-block" type="button" data-ev="${ev.id}">${mine ? 'Voir mon inscription' : 'Je m’inscris'}</button></article>`;
    }).join('');
  }
  const evDlg = $('#ev');
  let curEv = null;
  let ppl = 1;
  function openEvent(id) {
    curEv = EVENTS.find(e => e.id === id);
    const mine = myEv[id];
    $('#evDate').textContent = `${curEv.d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${curEv.hours}`;
    $('#evTitle').textContent = curEv.title;
    $('#evDesc').textContent = curEv.desc;
    if (mine) {
      $('#evForm').hidden = true;
      evDone(`Vous êtes inscrit pour ${mine} personne${mine > 1 ? 's' : ''}.`, true);
    } else {
      $('#evForm').hidden = false;
      $('#evDone').hidden = true;
      ppl = 1;
      updPpl();
      $$('#evForm .has-err').forEach(f => f.classList.remove('has-err'));
    }
    evDlg.showModal();
    $('.m-close', evDlg).focus({ preventScroll: true });
  }
  function updPpl() {
    const max = Math.min(6, evLeft(curEv));
    $('#evPpl').textContent = ppl;
    $('[data-ppl="-1"]').disabled = ppl <= 1;
    $('[data-ppl="1"]').disabled = ppl >= max;
    $('#evLeft').textContent = `${evLeft(curEv)} places restantes. Jusqu’à 6 personnes par inscription.`;
  }
  function evDone(text, manage) {
    const done = $('#evDone');
    done.innerHTML = `<div class="done-ic"><svg class="ic"><use href="#i-cal"/></svg></div><h2>${manage ? 'Votre inscription' : 'C’est noté&nbsp;!'}</h2>
      <p>${text} Un rappel vous sera envoyé par e-mail la veille, avec le plan d’accès.</p>
      <ul class="recap"><li><span>Événement</span><b>${curEv.title}</b></li><li><span>Date</span><b>${curEv.d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, ${curEv.hours}</b></li><li><span>Tarif</span><b>${curEv.price}</b></li></ul>
      <div class="done-actions"><button class="btn btn-ghost" type="button" data-ev-cancel>Annuler mon inscription</button><button class="btn btn-leaf" type="button" data-close>Fermer</button></div>`;
    done.hidden = false;
  }
  $('#evForm').addEventListener('input', e => { if (e.target.closest('.f')) markErr(e.target, false); });
  $('#evForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#evName'), mail = $('#evMail');
    const badName = name.value.trim().length < 2, badMail = !mailOk(mail.value);
    markErr(name, badName);
    markErr(mail, badMail);
    if (badName || badMail) { (badName ? name : mail).focus({ preventScroll: true }); return; }
    myEv[curEv.id] = ppl;
    store.set('ferme-events', myEv);
    renderEvents();
    $('#evForm').hidden = true;
    evDone(`${ppl > 1 ? `${ppl} places sont réservées` : 'Votre place est réservée'} au nom de ${esc(name.value.trim())}.`);
    $('.m-close', evDlg).focus({ preventScroll: true });
    toast('Inscription confirmée.');
  });

  /* ---------- Partage ---------- */
  async function share() {
    const data = { title: 'La Ferme Renaissance : une serre pour cultiver toute l’année', text: 'Je soutiens la collecte de la Ferme Renaissance.', url: location.href.split('#')[0] };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      toast('Lien de la collecte copié.');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast('Démo : sur le vrai site, ce bouton partage la collecte sur WhatsApp ou Facebook.');
    }
  }

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const donBtn = t.closest('[data-don]');
    if (donBtn) { closeMenu(); if (donBtn.closest('dialog') && donBtn.closest('dialog') !== don) donBtn.closest('dialog').close(); openDon({ amount: +donBtn.dataset.don || 50, step: 1 }); return; }
    const fq = t.closest('[data-freq]');
    if (fq) { give.freq = fq.dataset.freq; give.amount = AMOUNTS[give.freq][1]; $('#giveOther').value = ''; renderGive(); return; }
    const amt = t.closest('[data-amt]');
    if (amt) { give.amount = +amt.dataset.amt; $('#giveOther').value = ''; renderGive(); return; }
    const dfq = t.closest('[data-dfreq]');
    if (dfq) { dst.freq = dfq.dataset.dfreq; dst.amount = AMOUNTS[dst.freq][1]; $('#donOther').value = ''; renderDonAmount(); return; }
    const damt = t.closest('[data-damt]');
    if (damt) { dst.amount = +damt.dataset.damt; $('#donOther').value = ''; showErr($('#donErr'), ''); renderDonAmount(); return; }
    const at = t.closest('[data-atelier]');
    if (at) { openAtelier(at.dataset.atelier); return; }
    if (t.closest('[data-vol]')) { atDlg.close(); scrollToEl($('#benevole')); return; }
    if (t.closest('[data-vol-reset]')) { $('#volDone').hidden = true; $('#volForm').hidden = false; $('#benevole .steps').hidden = false; setVolStep(1); return; }
    const g = t.closest('[data-gal]');
    if (g) { galFilter = g.dataset.gal; renderGallery(); return; }
    const ph = t.closest('[data-ph]');
    if (ph) {
      lbList = PHOTOS.map((p, i) => i).filter(i => !galFilter || PHOTOS[i][1] === galFilter);
      lbI = Math.max(0, lbList.indexOf(+ph.dataset.ph));
      showLB();
      lb.showModal();
      $('.lb-close').focus({ preventScroll: true });
      return;
    }
    const ev = t.closest('[data-ev]');
    if (ev) { openEvent(ev.dataset.ev); return; }
    const pplBtn = t.closest('[data-ppl]');
    if (pplBtn) { ppl = Math.max(1, Math.min(6, evLeft(curEv), ppl + +pplBtn.dataset.ppl)); updPpl(); return; }
    if (t.closest('[data-ev-cancel]')) { delete myEv[curEv.id]; store.set('ferme-events', myEv); renderEvents(); evDlg.close(); toast('Inscription annulée.'); return; }
    if (t.closest('[data-share]')) { share(); return; }
    if (t.closest('#basketBtn')) { const r = $('input[name="size"]:checked'); toast(`${r.value} réservé pour vendredi (${r.dataset.price} €, à régler sur place). Démo.`); return; }
    if (t.closest('[data-close]')) { t.closest('dialog').close(); return; }
    const a = t.closest('a[href^="#"]');
    if (a) {
      e.preventDefault();
      closeMenu();
      const id = a.getAttribute('href').slice(1);
      scrollToEl(id ? document.getElementById(id) : document.body);
    }
  });
  $$('dialog').forEach(d => {
    let downOnBackdrop = false;
    d.addEventListener('pointerdown', e => { downOnBackdrop = e.target === d; });
    d.addEventListener('click', e => { if (e.target === d && downOnBackdrop && d !== lb) d.close(); });
  });

  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    const mail = $('#newsMail');
    const ok = mailOk(mail.value);
    markErr(mail, !ok);
    const out = $('#newsOk');
    out.hidden = false;
    out.style.color = ok ? '' : '#b42318';
    out.textContent = ok ? 'C’est fait : la prochaine lettre arrive début janvier.' : 'Vérifiez votre adresse e-mail.';
    if (ok) mail.value = '';
  });

  /* ---------- Menu mobile ---------- */
  const menuBtn = $('#menuBtn');
  function closeMenu() { $('#nav').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => { const open = $('#nav').classList.toggle('open'); menuBtn.setAttribute('aria-expanded', open); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  $$('[data-wa]').forEach(a => { a.href = `https://wa.me/237655282559?text=${encodeURIComponent(a.dataset.wa)}`; });

  /* ---------- Démarrage ---------- */
  renderGive();
  renderGallery();
  renderEvents();
  renderCampaign();
  const counters = $$('.impact [data-count]');
  if (hasIO && !reduce) counters.forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); });
  whenSeen($('.impact'), () => counters.forEach(countUp), 0);
  whenSeen($('#campGauge'), () => renderCampaign(true), reduce ? 0 : .4);
})();
