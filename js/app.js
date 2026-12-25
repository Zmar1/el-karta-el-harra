/**
 * Navigation : accueil (défi du jour, partie rapide, thèmes) → configuration (mode + joueurs) → partie.
 * Gère aussi les liens partagés : « #daily » (défi du jour) et « #c=… » (défi d'un ami).
 */
const App = (() => {
  'use strict';

  const { $, $$, store } = Core;
  const MAX_PLAYERS = 6;
  const DAILY_TIME = 30;
  const TIMES = [0, 20, 30, 45];
  const MODES = ['solo', 'group', 'duel'];

  // Thème virtuel « خلطة » (toutes les questions des thèmes quiz)
  const MIX = {
    id: 'mix',
    name: L.mix.name,
    emoji: '🎲',
    description: L.mix.description,
    colors: ['#C98B4B', '#8C5A2B'],
    type: 'quiz',
    mix: true,
  };
  TOPICS.push(MIX);

  const el = {
    home: $('#screen-home'),
    grid: $('#topic-grid'),
    fhaymaBtn: $('#fhayma-btn'),
    dailyBtn: $('#daily-btn'),
    dailyTitle: $('#daily-title'),
    dailyStatus: $('#daily-status'),
    dailyStreak: $('#daily-streak'),
    sponsor: $('#sponsor'),
    adsLink: $('#ads-link'),
    installBtn: $('#install-btn'),
    helpBtn: $('#help-btn'),
    help: $('#help'),
    helpTitle: $('#help-title'),
    helpSteps: $('#help-steps'),
    helpClose: $('#help-close'),
    panel: $('#setup-panel'),
    back: $('#setup-back'),
    medal: $('#setup-medal'),
    name: $('#setup-name'),
    desc: $('#setup-desc'),
    tribute: $('#setup-tribute'),
    modeSwitch: $('#mode-switch'),
    modeBtns: $$('#mode-switch button'),
    modeDesc: $('#mode-desc'),
    levelSwitch: $('#level-switch'),
    levelBtns: $$('#level-switch button'),
    levelDesc: $('#level-desc'),
    form: $('#setup-form'),
    fields: $('#name-fields'),
    addPlayer: $('#add-player'),
    timerField: $('#timer-field'),
    timerSelect: $('#timer-select'),
    tip: $('#setup-tip'),
    startBtn: $('#start-btn'),
  };

  const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || min));

  let topic = null;     // thème joué
  let special = null;   // null | { kind: 'daily' | 'challenge', context, timeLimit, hero }
  let mode = MODES.includes(store.get('mode', 'duel')) ? store.get('mode', 'duel') : 'duel';
  let groupSize = clamp(store.get('groupSize', 3), 2, MAX_PLAYERS);
  let level = Core.isLevel(store.get('level', 'medium')) ? store.get('level', 'medium') : 'medium';
  let draft = [];       // noms en cours de saisie (conservés quand on change de mode)

  const currentMode = () => {
    if (special) return 'solo';
    return topic && topic.type === 'love' ? 'love' : mode;
  };
  const savedTimer = () => {
    const t = store.get('timer', 30);
    return TIMES.includes(t) ? t : 30;
  };

  /* ---------- Accueil ---------- */
  // « 🦉 للفهايمية » : hors de la grille, en bandeau (comme le défi du jour et « كلمة السرّ ») juste en dessous
  const ENTRY_TOPIC = 'fhayma';
  const isPinned = (t) => t.id === ENTRY_TOPIC;

  function renderEntry() {
    const t = TOPICS.find((x) => x.id === ENTRY_TOPIC && x.type === 'quiz');
    el.fhaymaBtn.hidden = !t;
    if (!t) return;
    const best = store.get(`best.${t.id}`, null);
    $('#fhayma-entry-art').textContent = t.emoji;
    $('#fhayma-entry-icon').textContent = t.emoji;
    $('#fhayma-entry-title').textContent = t.name;
    $('#fhayma-entry-sub').textContent = L.fhayma.entry;
    $('#fhayma-entry-tag').textContent = best !== null ? L.tileBest(best) : (t.ribbon || '');
    el.fhaymaBtn.setAttribute('aria-label', `${t.name} — ${t.description}`);
  }

  function renderTopics() {
    renderEntry();
    layoutModes();
    el.grid.innerHTML = '';
    const quiz = TOPICS.filter((t) => t.type === 'quiz' && !t.mix && !isPinned(t));
    const ordered = [
      ...quiz.filter((t) => t.featured),
      ...quiz.filter((t) => !t.featured),
      ...TOPICS.filter((t) => t.mix),
      ...TOPICS.filter((t) => t.type === 'love'),
    ];

    const isWide = (t) => !!(t.featured || t.mix || t.type === 'love');
    // Grille à 2 colonnes : si le nombre de petites tuiles est impair, la dernière prend toute la largeur
    const small = ordered.filter((t) => !isWide(t));
    const stretch = small.length % 2 === 1 ? small[small.length - 1] : null;

    ordered.forEach((t, i) => {
      const wide = isWide(t) || t === stretch;
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = ['tile', wide && 'wide', t.featured && 'featured', t.type === 'love' && 'love']
        .filter(Boolean).join(' ');
      if (t.ribbon) tile.dataset.ribbon = t.ribbon;
      tile.style.setProperty('--c1', t.colors[0]);
      tile.style.setProperty('--c2', t.colors[1]);
      // Apparition en cascade courte : toute la grille est là en moins de 0,3 s
      tile.style.animationDelay = `${Math.min(i, 6) * 40}ms`;

      const span = (cls, txt) => {
        const s = document.createElement('span');
        s.className = cls;
        if (txt !== undefined) s.textContent = txt;
        return s;
      };
      const total = Core.countQuestions(t);
      const seen = Core.seenCount(t);
      const best = store.get(`best.${t.id}`, null);

      const art = span('tile-art', t.emoji); // grand emoji en filigrane (décor)
      art.setAttribute('aria-hidden', 'true');
      const medal = span('tile-medal'); // emoji « autocollant » qui flotte sur la carte
      Core.fillMedal(medal, t);
      // Anneau de progression autour de l'emoji : part des questions déjà découvertes (sans chiffre)
      const ring = span('tile-ring');
      ring.style.setProperty('--p', `${Math.round((seen / Math.max(1, total)) * 100)}%`);
      ring.appendChild(medal);
      const go = span('tile-go', '←');
      go.setAttribute('aria-hidden', 'true');
      const top = span('tile-top');
      top.append(ring, go);

      // Pas de nombre de questions : seulement le meilleur score (si déjà joué)
      const meta = span('tile-meta');
      if (t.type === 'love') meta.append(span('tile-chip', L.loveBadge));
      if (best !== null && t.type !== 'love') meta.append(span('tile-chip gold', L.tileBest(best)));

      const text = span('tile-text');
      text.append(span('tile-name', t.name), span('tile-desc', t.description), meta);
      tile.append(art, top, text);
      tile.setAttribute('aria-label', `${t.name} — ${t.description}`);

      // Effet 3D : la carte s'incline et le reflet suit le doigt / la souris
      if (window.matchMedia('(hover: hover)').matches) {
        tile.addEventListener('pointermove', (e) => {
          const r = tile.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          tile.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(2)}deg`);
          tile.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`);
          tile.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
          tile.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        });
        tile.addEventListener('pointerleave', () => {
          ['--rx', '--ry', '--mx', '--my'].forEach((p) => tile.style.removeProperty(p));
        });
      }

      tile.addEventListener('click', () => {
        if (tile.classList.contains('picked')) return;
        Sound.unlock();
        Sound.play('pick');
        tile.classList.add('picked'); // petite animation d'ouverture avant l'écran de réglages
        Core.later(() => openSetup(t), 260);
      });
      el.grid.appendChild(tile);
    });
  }

  function renderDaily() {
    const key = Core.dayKey();
    const done = store.get(`daily.${key}`, null);
    const streak = Core.dailyStreak();
    el.dailyTitle.textContent = L.daily.title(Core.dayNumber(key));
    el.dailyStatus.textContent = done ? L.daily.done(done.score) : L.daily.todo;
    el.dailyStreak.textContent = streak ? L.daily.streak(streak) : '';
    el.dailyBtn.classList.toggle('done', !!done);
    // Bouton d'action : « ابدا ← », ou compte à rebours jusqu'au prochain défi
    $('#daily-cta').textContent = done ? L.daily.next(Core.timeToMidnight()) : L.home.dailyGo;
    renderHello();
  }

  // Bandeau d'accueil : salutation selon l'heure (+ pseudo), niveau et XP du compte, série du défi du jour
  function renderHello() {
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : null;
    const p = st && st.profile;
    const part = L.home.greet(new Date().getHours());
    $('#home-hello').textContent = p ? L.home.hello(part, p.pseudo) : L.home.helloGuest(part);
    const chips = [];
    if (p && st.level) chips.push(L.home.level(st.level.icon, st.level.name), L.home.xp(p.xp));
    const streak = Core.dailyStreak();
    if (streak) chips.push(L.home.streak(streak));
    $('#home-stats').replaceChildren(...chips.map((c) => {
      const s = document.createElement('span');
      s.className = 'home-chip';
      s.textContent = c;
      return s;
    }));
  }

  // Cartes « طرق اللعب » : si leur nombre est impair, la première prend toute la largeur
  function layoutModes() {
    const cards = $$('#home-modes .mode-card').filter((c) => !c.hidden && !c.closest('[hidden]'));
    cards.forEach((c, i) => c.classList.toggle('wide', cards.length % 2 === 1 && i === 0));
  }

  // ⚡ Partie rapide : 10 cartes « خلطة », seul, avec le niveau et le minuteur habituels — sans écran de réglages
  function quickPlay() {
    Sound.unlock();
    Sound.play('pick');
    topic = MIX;
    special = null;
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : null;
    const name = (st && st.profile && st.profile.pseudo) || loadNames(false)[0] || defaultName('solo', 0);
    Single.start({ mode: 'solo', topic: MIX, names: [name], timeLimit: savedTimer(), level: Core.levelFor(MIX, level) });
  }

  function home() {
    Duel.stop();
    Single.stop();
    Kelma.stop();
    Online.stop();
    Core.clearLater();
    Core.clearConfetti();
    Core.releaseWake();
    special = null;
    renderTopics();
    renderDaily();
    Social.renderHome();
    Social.syncDaily(); // défi du jour (même abandonné en cours) → classement
    Core.showScreen('screen-home');
  }

  /* ---------- Défi du jour ---------- */
  function openDaily() {
    const key = Core.dayKey();
    const num = Core.dayNumber(key);
    const done = store.get(`daily.${key}`, null);
    if (done) {
      Single.showDaily(done, num);
      return;
    }
    const dailyTopic = {
      id: 'daily',
      name: L.daily.title(num),
      emoji: '🗓️',
      description: L.daily.desc,
      colors: ['#F7A43B', '#C2410C'],
      type: 'quiz',
      mix: true,
    };
    openSetup(dailyTopic, {
      kind: 'daily',
      timeLimit: DAILY_TIME,
      level: 'medium', // même niveau pour tout le monde → résultats comparables
      context: { kind: 'daily', key, num, deck: Core.dailyDeck(key) },
    });
  }

  /* ---------- Défi reçu par lien ---------- */
  function openChallenge(code) {
    const data = Core.decode(code);
    const deck = data && typeof data === 'object' ? Core.deckFromIds(data.q, { hot: data.h, khamsa: data.k }) : null;
    if (!deck) {
      Core.toast(L.challenge.invalid);
      return;
    }
    const real = TOPICS.find((t) => t.id === data.t && t.type === 'quiz') || MIX;
    const from = {
      name: String(data.n || '').trim().slice(0, 14) || L.defaultNames.p(1),
      score: Math.max(0, parseInt(data.s, 10) || 0),
    };
    const lvl = Core.levelFor(real, Core.isLevel(data.d) ? data.d : 'medium');
    const lvlText = `${L.levels[lvl].emoji} ${L.levels[lvl].label}`;
    openSetup(real, {
      kind: 'challenge',
      timeLimit: TIMES.includes(data.l) ? data.l : 30,
      level: lvl,
      context: { kind: 'challenge', from, deck },
      hero: { emoji: '🤝', name: L.challenge.title(from.name), desc: L.challenge.desc(from.score, real.name, lvlText) },
    });
  }

  /* ---------- Configuration ---------- */
  function loadNames(love) {
    if (love) {
      const n = store.get('loveNames', {});
      return [n.p1 || '', n.p2 || ''];
    }
    const list = store.get('playerNames', null);
    if (Array.isArray(list)) return list.slice(0, MAX_PLAYERS).map((n) => String(n || ''));
    const n = store.get('names', {}); // ancien format
    return [n.p1 || '', n.p2 || ''];
  }

  function saveNames(love, raw) {
    if (love) {
      store.set('loveNames', { p1: raw[0], p2: raw[1] });
      return;
    }
    const list = loadNames(false);
    raw.forEach((r, i) => { list[i] = r; });
    store.set('playerNames', list);
  }

  const defaultName = (m, i) => (m === 'love' ? L.defaultNames.love[i] : L.defaultNames.p(i + 1));

  // Deux joueurs ne peuvent pas avoir le même nom
  function uniqueNames(list) {
    const seen = new Set();
    return list.map((n) => {
      let name = n;
      let k = 2;
      while (seen.has(name.toLowerCase())) name = `${n} ${k++}`;
      seen.add(name.toLowerCase());
      return name;
    });
  }

  function openSetup(t, sp = null) {
    topic = t;
    special = sp;
    const hero = (sp && sp.hero) || { name: t.name, desc: t.description };

    el.panel.style.setProperty('--c1', t.colors[0]);
    el.panel.style.setProperty('--c2', t.colors[1]);
    if (hero.emoji) el.medal.textContent = hero.emoji;
    else Core.fillMedal(el.medal, t);
    el.name.textContent = hero.name;
    el.desc.textContent = hero.desc;
    const tribute = !sp && L.tributes && L.tributes[t.id];
    el.tribute.textContent = tribute || '';
    el.tribute.hidden = !tribute;

    const love = t.type === 'love';
    el.modeSwitch.hidden = love || !!sp;
    el.timerField.hidden = love || !!sp || Core.isThinkTopic(t); // « للفهايمية » : jamais de minuteur
    el.levelSwitch.hidden = love || !!sp || Core.isHardOnly(t); // « كمّل المثل » : toujours صعيب
    el.levelDesc.hidden = love;
    el.panel.classList.toggle('theme-love', love);

    draft = loadNames(love);
    applyMode();
    Core.showScreen('screen-setup');
  }

  function applyMode() {
    const m = currentMode();
    const info = L.modes[m];
    el.form.dataset.mode = m;
    el.modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    el.modeDesc.textContent = info.desc;
    el.modeDesc.hidden = !!special;
    el.tip.hidden = m !== 'duel';
    el.startBtn.textContent = special ? L[special.kind].start : info.start;
    applyLevel();
    renderFields();
  }

  // Niveau : imposé par le défi du jour / le lien / le thème (« كمّل المثل » : صعيب), sinon choisi (et mémorisé)
  function applyLevel() {
    const lvl = special ? special.level : Core.levelFor(topic, level);
    const info = L.levels[lvl];
    const duel = lvl === 'hard' && currentMode() === 'duel';
    el.levelBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === lvl)));
    el.levelDesc.textContent = !special && Core.isHardOnly(topic)
      ? (duel ? L.levels.hardOnly.duel : L.levels.hardOnly.desc)
      : duel ? info.duel : info.desc;
  }

  function renderFields() {
    const m = currentMode();
    const count = m === 'solo' ? 1 : m === 'group' ? groupSize : 2;
    el.fields.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const field = document.createElement('div');
      field.className = `field p${i + 1}`;
      const dot = document.createElement('span');
      dot.className = 'dot';
      const input = document.createElement('input');
      input.maxLength = 14;
      input.value = draft[i] || '';
      input.placeholder = L.modes[m].p(i);
      input.enterKeyHint = i === count - 1 ? 'go' : 'next';
      input.setAttribute('aria-label', L.playerLabel(i + 1));
      input.addEventListener('input', () => { draft[i] = input.value; });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && i < count - 1) { // « Entrée » → champ suivant
          e.preventDefault();
          $$('input', el.fields)[i + 1].focus();
        }
      });
      field.append(dot, input);

      if (m === 'duel') {
        const seat = document.createElement('span');
        seat.className = 'seat';
        seat.textContent = L.seats[i];
        field.appendChild(seat);
      }
      if (m === 'group' && count > 2) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove';
        remove.textContent = '✕';
        remove.setAttribute('aria-label', L.removePlayer);
        remove.addEventListener('click', () => {
          draft.splice(i, 1);
          groupSize -= 1;
          store.set('groupSize', groupSize);
          renderFields();
        });
        field.appendChild(remove);
      }
      el.fields.appendChild(field);
    }
    el.addPlayer.hidden = !(m === 'group' && count < MAX_PLAYERS);
  }

  el.addPlayer.addEventListener('click', () => {
    if (groupSize >= MAX_PLAYERS) return;
    groupSize += 1;
    store.set('groupSize', groupSize);
    Sound.play('pick');
    renderFields();
    const inputs = $$('input', el.fields);
    inputs[inputs.length - 1].focus();
  });

  el.modeBtns.forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    store.set('mode', mode);
    Sound.play('pick');
    applyMode();
  }));

  el.levelBtns.forEach((b) => b.addEventListener('click', () => {
    level = b.dataset.level;
    store.set('level', level);
    Sound.play('pick');
    applyLevel();
  }));

  el.back.addEventListener('click', home);

  el.form.addEventListener('submit', (e) => {
    e.preventDefault();
    Sound.unlock();

    const m = currentMode();
    const raw = $$('input', el.fields).map((input) => input.value.trim());
    const names = uniqueNames(raw.map((r, i) => r || defaultName(m, i)));
    saveNames(m === 'love', raw);

    if (special) {
      Single.start({
        mode: 'solo', topic, names, timeLimit: special.timeLimit, level: special.level, context: special.context,
      });
      return;
    }
    const timeLimit = parseInt(el.timerSelect.value, 10) || 0;
    store.set('timer', timeLimit);
    const lvl = Core.levelFor(topic, level); // le niveau mémorisé n'est pas modifié

    if (m === 'love') Single.start({ mode: 'love', topic, names });
    else if (m === 'duel') Duel.start({ topic, names, timeLimit, level: lvl });
    else Single.start({ mode: m, topic, names, timeLimit, level: lvl });
  });

  /* ---------- Raccourcis de l'accueil ---------- */
  el.dailyBtn.addEventListener('click', () => {
    Sound.unlock();
    Sound.play('pick');
    openDaily();
  });

  el.fhaymaBtn.addEventListener('click', () => {
    const t = TOPICS.find((x) => x.id === ENTRY_TOPIC && x.type === 'quiz');
    if (!t) return;
    Sound.unlock();
    Sound.play('pick');
    openSetup(t);
  });

  /* ---------- Partenaires : carte sponsor + lien « أعلن معانا » (js/config.js) ---------- */
  function renderPartners() {
    const cfg = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
    const sp = cfg.sponsor;
    const safeUrl = (u) => (/^https:\/\//i.test(String(u || '')) ? String(u) : '');
    if (sp && sp.title && safeUrl(sp.url)) {
      el.sponsor.href = safeUrl(sp.url);
      $('#sponsor-title').textContent = sp.title;
      $('#sponsor-desc').textContent = sp.text || '';
      const ico = $('#sponsor-ico');
      ico.textContent = '';
      if (safeUrl(sp.image)) {
        const img = document.createElement('img');
        img.src = safeUrl(sp.image);
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        ico.appendChild(img);
      } else ico.textContent = sp.emoji || '⭐';
      el.sponsor.hidden = false;
    }
    if (/^[^@\s]+@[^@\s]+$/.test(cfg.contactEmail || '')) {
      el.adsLink.href = `mailto:${cfg.contactEmail}?subject=${encodeURIComponent(L.adsSubject)}`;
      el.adsLink.hidden = false;
    }
  }


  /* ---------- Aide ---------- */
  function renderHelp() {
    el.helpTitle.textContent = L.help.title;
    el.helpClose.textContent = L.help.ok;
    el.helpSteps.innerHTML = '';
    L.help.steps.forEach((s) => {
      const li = document.createElement('li');
      const ico = document.createElement('span');
      ico.className = 'ico';
      ico.textContent = s.icon;
      const body = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = s.title;
      const text = document.createElement('p');
      text.textContent = s.text;
      body.append(title, text);
      li.append(ico, body);
      el.helpSteps.appendChild(li);
    });
  }

  function openHelp() {
    el.help.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.help.classList.add('open')));
  }

  function closeHelp() {
    store.set('helpSeen', true);
    el.help.classList.remove('open');
    setTimeout(() => { el.help.hidden = true; }, 250);
  }

  el.helpBtn.addEventListener('click', () => {
    Sound.play('pick');
    openHelp();
  });
  el.helpClose.addEventListener('click', closeHelp);
  el.help.addEventListener('click', (e) => { if (e.target === el.help) closeHelp(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.help.hidden) closeHelp();
  });

  /* ---------- Installation (Android / Chrome) ---------- */
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    el.installBtn.hidden = false;
  });
  el.installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch (_) { /* ignoré */ }
    installPrompt = null;
    el.installBtn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { el.installBtn.hidden = true; });

  // Hors ligne : le service worker garde le jeu en cache (inutile dans l'application : tout est déjà installé)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !Core.isNative()) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* ignoré */ });
    });
  }

  /* ---------- Bouton « retour » du téléphone (application Android ET navigateur) ---------- */
  // Ferme d'abord la fenêtre ouverte, puis revient à l'écran précédent de l'appli (avec la fenêtre
  // « تحبّ تخرج؟ » de l'appli pendant une partie) ; on ne quitte que depuis l'accueil.
  const BACK = {
    'screen-setup': '#setup-back',
    'screen-single': '#single-quit',
    'screen-duel': '#duel-quit',
    'screen-end': '#end-menu',
    'screen-ranking': '#ranking-back',
    'screen-kelma': '#kelma-quit',
    'screen-online': '#online-quit',
    'screen-friends': '#friends-back',
    'screen-profile': '#profile-back',
  };
  const accountSheet = $('#account');
  const isShown = (node) => !!node && !node.hidden;

  // true = le retour a servi dans l'appli ; false = accueil sans fenêtre ouverte (on peut quitter)
  function goBack() {
    if (Core.askOpen()) { Core.closeAsk(); return true; }
    if (Moderation.isOpen()) { Moderation.close(); return true; }
    if (Friends.bannerOpen()) { Friends.closeBanner(); return true; }
    if (isShown(el.help)) { closeHelp(); return true; }
    if (isShown(accountSheet)) { $('#acc-close').click(); return true; }
    const active = $('.screen.active');
    const target = active && BACK[active.id] && $(BACK[active.id]);
    if (target) { target.click(); return true; }
    return false;
  }

  const NativeApp = Core.isNative() && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (NativeApp) {
    NativeApp.addListener('backButton', () => { if (!goBack()) NativeApp.exitApp(); });
  } else if (window.history && history.pushState) {
    // Navigateur : une entrée d'historique « garde » tant qu'on n'est pas sur l'accueil (ou qu'une fenêtre est
    // ouverte). Le retour du téléphone la consomme → popstate → retour DANS l'appli au lieu de quitter le site.
    const KEY = 'kartaBack';
    let skipPop = false;
    const guarded = () => !!(history.state && history.state[KEY]);
    const idle = () => el.home.classList.contains('active')
      && !Core.askOpen() && !Moderation.isOpen() && !isShown(el.help) && !isShown(accountSheet) && !isShown($('#ask'));
    function syncBack() {
      if (!idle()) {
        if (!guarded()) history.pushState({ [KEY]: true }, '');
      } else if (guarded()) {
        skipPop = true; // revenu à l'accueil par un bouton de l'appli : on retire la garde, sans effet
        history.back();
      }
    }
    window.addEventListener('popstate', () => {
      if (skipPop) { skipPop = false; return; }
      goBack();
      setTimeout(syncBack, 0); // toujours dans l'appli (ex. fenêtre « تحبّ تخرج؟ ») → nouvelle garde
    });
    let syncId = null;
    const watch = new MutationObserver(() => { clearTimeout(syncId); syncId = setTimeout(syncBack, 0); });
    $$('.screen').forEach((s) => watch.observe(s, { attributes: true, attributeFilter: ['class'] }));
    [el.help, accountSheet, $('#ask'), $('#player')].forEach((n) => n && watch.observe(n, { attributes: true, attributeFilter: ['hidden'] }));
  }

  /* ---------- Liens partagés ---------- */
  // fromApp : lien reçu par l'application (kartaharra://open?h=…) ; sinon l'adresse de la page (#…)
  function handleLink(fromApp = null) {
    const hash = fromApp !== null ? `#${String(fromApp).replace(/^#/, '')}` : location.hash;
    if (!hash || hash.length < 2) return false;
    if (fromApp === null) history.replaceState(null, '', location.href.split('#')[0]);
    if (hash === '#daily') {
      openDaily();
      return true;
    }
    if (hash.startsWith('#c=')) {
      openChallenge(hash.slice(3));
      return true;
    }
    if (hash === '#rank') {
      Social.openRanking('daily');
      return true;
    }
    if (hash.startsWith('#room=')) return Online.openLink(hash.slice(6)); // 🌐 invitation à une salle en ligne
    return false;
  }

  /* ---------- Initialisation ---------- */
  // Rubriques de l'accueil
  $('#home-modes-title').textContent = L.home.modes;
  $('#home-topics-title').textContent = L.home.topicsTitle;
  $('#home-topics-label').textContent = L.home.topics;
  $('#quick-title').textContent = L.home.quick;
  $('#quick-sub').textContent = L.home.quickSub;
  $('#quick-btn').addEventListener('click', quickPlay);

  // Barre du bas (avec les comptes) : 🏠 · 🏆 الترتيب · 👥 صحابي · 👤 حسابي (bouton #home-avatar : js/social.js)
  const nav = $('#home-nav');
  nav.hidden = !(typeof Account !== 'undefined' && Account.enabled);
  $('#nav-home-label').textContent = L.home.nav.home;
  $('#nav-rank-label').textContent = L.home.nav.rank;
  $('#nav-friends-label').textContent = L.home.nav.friends;
  $('#nav-me-label').textContent = L.home.nav.me;
  $('#nav-friends').hidden = !(typeof Realtime !== 'undefined' && Realtime.enabled);
  $('#nav-home').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  $('#nav-rank').addEventListener('click', () => {
    Sound.play('pick');
    Social.openRanking('daily');
  });
  $('#nav-friends').addEventListener('click', () => {
    Sound.play('pick');
    Friends.open();
  });
  if (typeof Account !== 'undefined' && Account.enabled) Account.onChange(renderHello);
  // Compte à rebours du prochain défi du jour : mis à jour chaque minute sur l'accueil
  setInterval(() => {
    if (el.home.classList.contains('active') && document.visibilityState === 'visible') renderDaily();
  }, 60 * 1000);
  el.timerSelect.value = String(savedTimer());
  renderTopics();
  renderDaily();
  renderHelp();
  renderPartners();
  Core.updateSoundButtons();
  Moderation.init(); // 🚩 / 🚫 : liste des joueurs bloqués (avant les écrans qui l'utilisent)
  Social.init(); // avant handleLink : récupère d'abord le retour de Google (#access_token=…)
  Friends.init(); // 👥 amis : demandes et invitations reçues (bandeau / notification)

  // 1ʳᵉ visite : pas de fenêtre qui bloque l'accueil, juste un mot de bienvenue (l'aide reste sur « ؟ »)
  const linked = handleLink();
  if (!linked && !store.get('helpSeen', false)) {
    store.set('helpSeen', true);
    setTimeout(() => Core.toast(L.welcome), 600);
  }

  /* ---------- 📲 Liens kartaharra://open?h=… (page telecharger.html du site, version web désactivée) ---------- */
  // h = « c=… » (défi), « room=… » (salle en ligne), « daily », « rank », ou « access_token=… » (lien de l'e-mail)
  async function openAppUrl(url) {
    let h = '';
    try {
      const u = new URL(String(url || ''));
      h = (u.searchParams.get('h') || u.hash || '').replace(/^#/, '');
    } catch (_) { return; }
    if (!h) return;
    if (/(^|&)(access_token|error)=/.test(h)) { // connexion par le lien reçu par e-mail
      Social.onRedirect(await Account.acceptRedirect(h), true);
      return;
    }
    const active = $('.screen.active');
    const playing = active && ['screen-single', 'screen-duel', 'screen-kelma', 'screen-online'].includes(active.id);
    if (playing && !(await Core.ask(L.friends.joinAsk))) return; // une partie en cours n'est jamais coupée sans accord
    if (playing) home();
    handleLink(h);
  }
  if (NativeApp) {
    NativeApp.addListener('appUrlOpen', (e) => { openAppUrl(e && e.url); });
    // Appli lancée par le lien (elle était fermée)
    NativeApp.getLaunchUrl().then((r) => { if (r && r.url) openAppUrl(r.url); }).catch(() => { /* ignoré */ });
  }

  /* ---------- Questions de la base de données (js/data.js) ---------- */
  // Nouveau catalogue reçu : l'accueil se met à jour (les parties en cours gardent leurs cartes)
  Data.onChange(({ added }) => {
    if (!el.home.classList.contains('active')) return;
    renderTopics();
    renderDaily();
    if (added > 0) Core.toast(L.data.fresh(added));
  });
  Data.refresh({ force: true });

  // 🔔 Rappels du défi du jour (appli) : reprogrammés à chaque ouverture ; la notification ouvre le défi
  // (seulement depuis l'accueil : une partie en cours n'est jamais interrompue)
  Reminder.onOpenDaily(() => { if (el.home.classList.contains('active')) openDaily(); });
  Reminder.refresh();

  // La tuile du jour se met à jour quand on revient dans l'appli (ex. après minuit) ; nouvelles questions ?
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (el.home.classList.contains('active')) renderDaily();
    Data.refresh();
    Reminder.refresh();
  });

  return { home };
})();


