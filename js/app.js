/**
 * Navigation : accueil (طرق اللعب, thèmes) → fenêtre pas à pas « avant de jouer » (mode → niveau → noms) → partie.
 * Gère aussi les liens partagés : « #c=… » (défi d'un ami), « #room=… » (salle en ligne), « #rank ».
 */
const App = (() => {
  'use strict';

  const { $, $$, store } = Core;
  const MAX_PLAYERS = 6;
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
    sponsor: $('#sponsor'),
    adsLink: $('#ads-link'),
    installBtn: $('#install-btn'),
    helpBtn: $('#help-btn'),
    help: $('#help'),
    helpTitle: $('#help-title'),
    helpSteps: $('#help-steps'),
    helpClose: $('#help-close'),
    // Fenêtre « avant de jouer » (pas à pas)
    play: $('#play'),
    playBack: $('#play-back'),
    playClose: $('#play-close'),
    playDots: $('#play-dots'),
    playMedal: $('#play-medal'),
    playTitle: $('#play-title'),
    playSub: $('#play-sub'),
    tribute: $('#play-tribute'),
    options: $('#play-options'),
    form: $('#play-form'),
    playAs: $('#play-as'),
    fields: $('#name-fields'),
    addPlayer: $('#add-player'),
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
  // Sujets regroupés sous une seule tuile (les sujets sont proposés dans la fenêtre « avant de jouer »)
  const GROUPS = [{ id: 'tunisie', members: ['tunisie', 'choufli', 'amthal'] }];
  const groupOf = (t) => GROUPS.find((g) => g.members.includes(t.id)) || null;
  const subLabel = (t) => (L.play.subLabels && L.play.subLabels[t.id]) || t.name;

  // Tuile = logo + titre en dessous, sur fond blanc cassé avec la silhouette du thème en filigrane
  function makeTile(t, name, i, onPick, wide = false) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = ['tile', 'tile-simple', wide && 'tile-wide', t.type === 'love' && 'love'].filter(Boolean).join(' ');
    tile.style.setProperty('--c1', t.colors[0]);
    tile.style.setProperty('--c2', t.colors[1]);
    tile.style.animationDelay = `${Math.min(i, 8) * 35}ms`;
    const art = document.createElement('span');
    art.className = 'tile-art';
    art.setAttribute('aria-hidden', 'true');
    Core.fillMedal(art, t);
    const medal = document.createElement('span');
    medal.className = 'tile-medal';
    Core.fillMedal(medal, t);
    const label = document.createElement('span');
    label.className = 'tile-name';
    label.textContent = name;
    tile.append(art, medal, label);
    tile.setAttribute('aria-label', name);
    tile.addEventListener('click', () => {
      if (tile.classList.contains('picked')) return;
      Sound.unlock();
      Sound.play('pick');
      tile.classList.add('picked');
      Core.later(() => {
        tile.classList.remove('picked');
        onPick();
      }, 180);
    });
    return tile;
  }

  function renderTopics() {
    layoutModes();
    el.grid.innerHTML = '';
    const quiz = TOPICS.filter((t) => t.type === 'quiz' && !t.mix); // « إختبر ذكائك » compris
    const ordered = [
      ...quiz.filter((t) => t.featured),
      ...quiz.filter((t) => !t.featured),
      ...TOPICS.filter((t) => t.type === 'love'),
    ];
    // 🎲 خلطة : à part, en bas, sur toute la ligne
    const mixGrid = $('#mix-grid');
    mixGrid.replaceChildren(...TOPICS.filter((t) => t.mix).map((t) => makeTile(t, t.name, 0, () => openSetup(t), true)));
    const done = new Set();
    let i = 0;
    ordered.forEach((t) => {
      const g = groupOf(t);
      if (!g) {
        el.grid.appendChild(makeTile(t, t.name, i++, () => openSetup(t)));
        return;
      }
      // Groupe : une seule tuile, à la place du 1ᵉʳ sujet du groupe ; un seul sujet disponible → ouvert directement
      if (done.has(g.id)) return;
      done.add(g.id);
      const members = g.members.map((id) => quiz.find((x) => x.id === id)).filter(Boolean);
      const lead = members.find((x) => x.id === g.id) || members[0];
      const name = L.play.groups[g.id] || lead.name;
      el.grid.appendChild(makeTile(lead, name, i++, () => (members.length > 1 ? openGroup(name, lead, members) : openSetup(lead))));
    });
  }

  // Barre du haut : mon avatar + mon pseudo + ma médaille (🥉 / 🥈 / 🥇) → menu « 👤 حسابي »
  function renderHello() {
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : null;
    const p = st && st.profile;
    const me = $('#home-me');
    me.hidden = !st;
    if (!st) return;
    me.classList.toggle('guest', !p);
    $('#home-me-av').textContent = p ? p.avatar : '👤';
    $('#home-me-name').textContent = p ? p.pseudo : L.home.meGuest;
    $('#home-me-badge').textContent = p && st.level ? L.home.level(st.level.icon, st.level.name) : L.home.meGuestSub;
    me.setAttribute('aria-label', p ? `${L.profile.title} · ${p.pseudo}` : L.home.meGuest);
  }

  // Logo du jeu (bandeau) : dans la version web, il mène à l'application (Google Play / App Store / page de téléchargement)
  function openStore() {
    const cfg = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
    const ua = navigator.userAgent || '';
    const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const url = (/Android/i.test(ua) && (cfg.apkUrl || cfg.playStoreUrl)) || (ios && cfg.appStoreUrl) || 'telecharger.html';
    window.open(url, '_blank', 'noopener');
  }

  // Cartes « طرق اللعب » : si leur nombre est impair, la première prend toute la largeur
  function layoutModes() {
    const cards = $$('#home-modes .mode-card').filter((c) => !c.hidden && !c.closest('[hidden]'));
    cards.forEach((c, i) => c.classList.toggle('wide', cards.length % 2 === 1 && i === 0));
  }

  function home() {
    Duel.stop();
    Single.stop();
    Kelma.stop();
    Online.stop();
    Core.clearLater();
    Core.clearConfetti();
    Core.releaseWake();
    closePlay(true);
    special = null;
    renderTopics();
    renderHello();
    Social.renderHome();
    Core.showScreen('screen-home');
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

  /* ---------- Avant de jouer : fenêtre pas à pas ----------
     [sujet du groupe] → mode (وحدي · وجه لوجه · جماعة) → niveau (+ minuteur) → noms.
     Une seule question à la fois ; toucher un choix passe à l'étape suivante. Connecté et seul : pas de nom à saisir. */
  let wz = null; // { group: { name, lead, members } | null, step }
  const MODE_ORDER = ['solo', 'duel', 'group'];
  const LEVELS = ['easy', 'medium', 'hard'];

  const profileName = () => {
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : null;
    return (st && st.profile && st.profile.pseudo) || '';
  };

  // Parcours en ligne : depuis un thème (« 🌐 أونلاين ») ou depuis « 🎮 العب » d'un ami / « 🔁 عاود »
  const isOnlineFlow = () => !!wz && (wz.fromOnline || wz.where === 'online');
  const onlineTail = () => [!Core.isHardOnly(topic) && 'level', !Core.isThinkTopic(topic) && 'timer'].filter(Boolean);

  function stepsFor() {
    const s = [];
    if (wz.fromOnline) { // [اعمل بيت / ادخل بالكود] → (code) ou (sujet → niveau → temps)
      if (!wz.invite) s.push('online');
      if (wz.choice === 'join') return [...s, 'code'];
      if (wz.choice !== 'create') return s;
      s.push('topics');
      if (!topic) return s;
      return s.concat(onlineTail());
    }
    if (wz.group) s.push('topic');
    if (!topic) return s;
    const love = topic.type === 'love';
    // 1ʳᵉ question après le thème : 🌐 أونلاين ou 📱 على التليفون (pas pour « للكوبلوات », ni un défi reçu)
    if (!love && !special && Online.enabled()) s.push('where');
    if (wz.where === 'online') { // اعمل بيت / ادخل بالكود → niveau → temps
      s.push('online');
      if (wz.choice === 'join') return [...s, 'code'];
      if (wz.choice !== 'create') return s;
      return s.concat(onlineTail());
    }
    if (!love && !special) s.push('mode');
    if (!love && !special && !Core.isHardOnly(topic)) s.push('level'); // « كمّل المثل » : toujours صعيب
    if (!love && !special && !Core.isThinkTopic(topic)) s.push('timer'); // « للفهايمية » : jamais de minuteur
    if (love || special || currentMode() !== 'solo' || !profileName()) s.push('names');
    return s;
  }

  function openSetup(t, sp = null) {
    topic = t;
    special = sp;
    wz = { group: null, step: null };
    draft = loadNames(t.type === 'love');
    firstStep();
  }

  function openGroup(name, lead, members) {
    topic = null;
    special = null;
    wz = { group: { name, lead, members }, step: null };
    firstStep();
  }

  // 🌐 En ligne (compte obligatoire) ; invite = ami à inviter dès que la salle est créée (« 🎮 العب » d'un ami)
  function openOnline({ invite = null } = {}) {
    if (!Online.enabled()) return;
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : {};
    if (!st.profile || !Account.userId()) {
      Online.open(); // demande de se connecter
      return;
    }
    topic = null;
    special = null;
    wz = { fromOnline: true, choice: invite ? 'create' : null, invite, group: null, step: null };
    firstStep();
  }

  // Compte connecté (obligatoire pour jouer en ligne)
  const hasAccount = () => {
    const st = typeof Account !== 'undefined' && Account.enabled ? Account.state() : {};
    return !!(st.profile && Account.userId());
  };

  function firstStep() {
    const s = stepsFor();
    if (!s.length) {
      launch();
      return;
    }
    showStep(s[0]);
    el.play.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.play.classList.add('open')));
  }

  function nextStep() {
    const s = stepsFor();
    const n = s[s.indexOf(wz.step) + 1];
    if (n) showStep(n);
    else launch();
  }

  function prevStep() {
    if (!wz) return;
    const s = stepsFor();
    const i = s.indexOf(wz.step);
    if (i > 0) {
      Sound.play('pick');
      showStep(s[i - 1]);
    } else closePlay();
  }

  function closePlay(instant = false) {
    wz = null;
    if (!el.play || el.play.hidden) return;
    el.play.classList.remove('open');
    if (instant) el.play.hidden = true;
    else setTimeout(() => { if (!wz) el.play.hidden = true; }, 250);
  }

  const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  // Un choix (grande ligne) : icône · titre + précision · flèche. Rien n'est présélectionné : le joueur choisit.
  function option({ icon, medal, title, sub, cls, colors, onPick }) {
    const b = node('button', `play-opt${cls ? ` ${cls}` : ''}`);
    b.type = 'button';
    if (colors) {
      b.style.setProperty('--c1', colors[0]);
      b.style.setProperty('--c2', colors[1]);
    }
    const ico = node('span', `po-ico${medal ? ' medal' : ''}`);
    if (medal) Core.fillMedal(ico, medal);
    else ico.textContent = icon;
    const txt = node('span', 'po-text');
    txt.append(node('b', '', title));
    if (sub) txt.append(node('small', '', sub));
    b.append(ico, txt, node('span', 'po-go', '←'));
    b.addEventListener('click', () => {
      Sound.play('pick');
      onPick();
    });
    return b;
  }

  const ONLINE_T = { id: 'online', emoji: '🌐', colors: ['#1FB5B0', '#0B4F4A'] };

  function showStep(step) {
    wz.step = step;
    const steps = stepsFor();
    // En-tête « 🌐 أونلاين » quand aucun thème n'est encore choisi (ou pour le code) ; sinon le thème
    const onlineHead = step === 'topics' || step === 'code' || (step === 'online' && (wz.fromOnline || !topic)) || !topic;
    const t = step === 'topic' ? wz.group.lead : (onlineHead ? ONLINE_T : topic);
    const hero = special && special.hero;
    const card = $('.play-card', el.play);
    card.style.setProperty('--c1', t.colors[0]);
    card.style.setProperty('--c2', t.colors[1]);
    card.classList.toggle('theme-love', t.type === 'love');

    // En-tête : logo + titre du sujet (ou du groupe, du défi reçu, du mode en ligne)
    if (hero && hero.emoji) el.playMedal.textContent = hero.emoji;
    else Core.fillMedal(el.playMedal, t);
    el.playTitle.textContent = step === 'topic' ? wz.group.name : onlineHead ? L.play.online.title
      : hero ? hero.name : (wz.group || wz.fromOnline ? subLabel(topic) : topic.name);
    const m = isOnlineFlow() ? 'solo' : currentMode();
    el.playSub.textContent = {
      where: L.play.pickWhere,
      online: L.play.online.pick,
      code: L.play.online.codeSub,
      topics: L.play.pickTopic,
      topic: L.play.pickTopic,
      mode: L.play.pickMode,
      level: L.play.pickLevel,
      timer: L.play.pickTimer,
      names: hero ? hero.desc : L.play.names[m],
    }[step];
    const tribute = !isOnlineFlow() && step !== 'topic' && step === steps.find((x) => x !== 'topic') && !special
      && L.tributes && L.tributes[topic.id];
    el.tribute.textContent = tribute || '';
    el.tribute.hidden = !tribute;

    // Progression (points) et bouton retour (absent à la 1ʳᵉ étape)
    el.playDots.replaceChildren(...(steps.length > 1 ? steps.map((x, i) => node('i', [
      x === step && 'on', i < steps.indexOf(step) && 'done'].filter(Boolean).join(' '))) : []));
    el.playBack.style.visibility = steps.indexOf(step) > 0 ? 'visible' : 'hidden';

    el.options.replaceChildren();
    el.options.hidden = step === 'names';
    el.form.hidden = step !== 'names';

    if (step === 'where') {
      // 🌐 أونلاين (compte obligatoire) · 📱 على التليفون
      el.options.append(...['online', 'offline'].map((x) => option({
        icon: L.play.where[x].icon, title: L.play.where[x].title,
        onPick: () => {
          if (x === 'online' && !hasAccount()) {
            closePlay(true);
            Online.open(); // « ادخل لحسابك قبل » + fenêtre de connexion
            return;
          }
          wz.where = x;
          wz.choice = null;
          nextStep();
        },
      })));
    } else if (step === 'online') {
      el.options.append(...['create', 'join'].map((x) => option({
        icon: L.play.online[x].icon, title: L.play.online[x].title,
        onPick: () => {
          wz.choice = x;
          if (x === 'join' && wz.fromOnline) topic = null;
          nextStep();
        },
      })));
    } else if (step === 'code') {
      el.options.append(codeForm());
    } else if (step === 'topics') {
      // Tous les sujets (🎲 خلطة d'abord), les sujets du groupe « تونس » un par un
      const quiz = TOPICS.filter((x) => x.type === 'quiz');
      [...quiz.filter((x) => x.mix), ...quiz.filter((x) => !x.mix)].forEach((x) => el.options.append(option({
        medal: x, colors: x.colors, title: subLabel(x),
        onPick: () => {
          topic = x;
          nextStep();
        },
      })));
    } else if (step === 'topic') {
      el.options.append(...wz.group.members.map((x) => option({
        medal: x, colors: x.colors, title: subLabel(x),
        onPick: () => {
          topic = x;
          draft = loadNames(false);
          nextStep();
        },
      })));
    } else if (step === 'mode') {
      el.options.append(...MODE_ORDER.map((x) => option({
        icon: L.play.modes[x].icon, title: L.play.modes[x].title, sub: L.play.modes[x].sub,
        onPick: () => {
          mode = x;
          store.set('mode', x);
          nextStep();
        },
      })));
    } else if (step === 'level') {
      el.options.append(...LEVELS.map((x) => {
        const info = L.levels[x];
        const desc = (x === 'hard' && m === 'duel' ? info.duel : info.desc).replace(/^\S+\s+/, ''); // sans l'emoji du début
        return option({
          icon: info.emoji, title: info.label, sub: desc, cls: `lv-${x}`,
          onPick: () => {
            level = x;
            store.set('level', x);
            nextStep();
          },
        });
      }));
    } else if (step === 'timer') {
      // ⏱️ Fenêtre à part : « مدّة الإجابة » (en ligne : toujours un temps limité)
      const times = isOnlineFlow() ? Online.times : TIMES;
      el.options.append(...times.map((s) => {
        const o = L.play.timerOpts[s];
        return option({
          icon: o.icon, title: o.title, sub: o.sub,
          onPick: () => {
            store.set('timer', s);
            nextStep();
          },
        });
      }));
    } else {
      // Noms : connecté et seul (défi reçu) → pas de champ ; à plusieurs → 1ᵉʳ joueur = mon pseudo
      const me = profileName();
      el.form.dataset.mode = m;
      el.playAs.hidden = !(me && m === 'solo');
      el.playAs.textContent = me ? L.play.as(me) : '';
      if (me && m === 'solo') {
        el.fields.replaceChildren();
        el.addPlayer.hidden = true;
      } else {
        if (me) draft[0] = me;
        renderFields();
      }
      el.tip.hidden = m !== 'duel';
      el.startBtn.textContent = special ? L[special.kind].start : L.modes[m].start;
      const empty = $$('input', el.fields).find((i) => !i.value);
      if (empty) setTimeout(() => { try { empty.focus(); } catch (_) { /* ignoré */ } }, 320);
    }
  }

  // 🌐 « ادخل بالكود » : un seul champ + « ادخل »
  function codeForm() {
    const T = L.play.online;
    const f = node('form', 'play-code');
    f.autocomplete = 'off';
    const input = node('input', 'play-code-input');
    Object.assign(input, { maxLength: 5, placeholder: T.codePh, dir: 'ltr', autocapitalize: 'characters', spellcheck: false });
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('enterkeyhint', 'go');
    input.setAttribute('aria-label', T.codePh);
    const err = node('p', 'acc-error');
    const go = node('button', 'btn primary', T.go);
    go.type = 'submit';
    input.addEventListener('input', () => {
      const v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (v !== input.value) input.value = v;
      err.textContent = '';
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Online.codeOk(input.value)) {
        err.textContent = T.badCode;
        input.focus();
        return;
      }
      Sound.unlock();
      const c = input.value;
      closePlay(true);
      Online.openLink(c);
    });
    f.append(input, err, go);
    setTimeout(() => { try { input.focus(); } catch (_) { /* ignoré */ } }, 320);
    return f;
  }

  function launch() {
    Sound.unlock();
    if (wz && isOnlineFlow()) { // 🌐 salle créée avec les réglages choisis (+ invitation de l'ami, le cas échéant)
      const t = savedTimer();
      const s = { topic: topic.id, level, time: Online.times.includes(t) ? t : 30 };
      const invite = wz.invite;
      closePlay(true);
      Online.start(s, invite);
      return;
    }
    const m = currentMode();
    const inputs = wz && wz.step === 'names' ? $$('input', el.fields) : [];
    let names;
    if (inputs.length) {
      const raw = inputs.map((input) => input.value.trim());
      names = uniqueNames(raw.map((r, i) => r || defaultName(m, i)));
      saveNames(m === 'love', raw);
    } else {
      names = [profileName() || loadNames(false)[0] || defaultName(m, 0)];
    }
    closePlay(true);
    if (special) {
      Single.start({
        mode: 'solo', topic, names, timeLimit: special.timeLimit, level: special.level, context: special.context,
      });
      return;
    }
    const timeLimit = savedTimer();
    const lvl = Core.levelFor(topic, level); // le niveau mémorisé n'est pas modifié
    if (m === 'love') Single.start({ mode: 'love', topic, names });
    else if (m === 'duel') Duel.start({ topic, names, timeLimit, level: lvl });
    else Single.start({ mode: m, topic, names, timeLimit, level: lvl });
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

  el.form.addEventListener('submit', (e) => {
    e.preventDefault();
    launch();
  });
  el.playBack.setAttribute('aria-label', L.play.back);
  el.playClose.setAttribute('aria-label', L.play.close);
  el.playBack.addEventListener('click', prevStep);
  el.playClose.addEventListener('click', () => closePlay());
  el.play.addEventListener('click', (e) => { if (e.target === el.play) closePlay(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wz) closePlay(); });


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
    if (wz && isShown(el.play)) { prevStep(); return true; } // fenêtre « avant de jouer » : étape précédente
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
    const idle = () => el.home.classList.contains('active') && !isShown(el.play)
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
    [el.help, accountSheet, $('#ask'), $('#player'), el.play].forEach((n) => n && watch.observe(n, { attributes: true, attributeFilter: ['hidden'] }));
  }

  /* ---------- Liens partagés ---------- */
  // fromApp : lien reçu par l'application (kartaharra://open?h=…) ; sinon l'adresse de la page (#…)
  function handleLink(fromApp = null) {
    const hash = fromApp !== null ? `#${String(fromApp).replace(/^#/, '')}` : location.hash;
    if (!hash || hash.length < 2) return false;
    if (fromApp === null) history.replaceState(null, '', location.href.split('#')[0]);
    if (hash.startsWith('#c=')) {
      openChallenge(hash.slice(3));
      return true;
    }
    if (hash === '#rank') {
      Social.openRanking('week');
      return true;
    }
    if (hash.startsWith('#room=')) return Online.openLink(hash.slice(6)); // 🌐 invitation à une salle en ligne
    return false; // (ancien lien « #daily » du défi du jour supprimé : simple ouverture de l'accueil)
  }

  /* ---------- Initialisation ---------- */
  // Rubriques de l'accueil (le 👇 final est un doigt animé qui pointe vers les tuiles)
  function secTitle(node, text) {
    const m = /^(.*?)\s*👇$/u.exec(text);
    if (!m) {
      node.textContent = text;
      return;
    }
    node.replaceChildren(node.ownerDocument.createTextNode(m[1]), Object.assign(document.createElement('span'), {
      className: 'sec-point', textContent: '👇',
    }));
    node.lastChild.setAttribute('aria-hidden', 'true');
  }
  secTitle($('#home-modes-title'), L.home.modes);
  secTitle($('#home-topics-title'), L.home.topicsTitle);
  secTitle($('#home-mix-title'), L.home.mixTitle);
  $('#home-me').addEventListener('click', () => {
    Sound.play('pick');
    Social.openProfile();
  });
  // Logo du bandeau : cliquable seulement dans la version web (→ télécharger l'application)
  const brand = $('#home-brand');
  if (Core.isNative()) {
    brand.disabled = true;
    brand.classList.add('static');
  } else {
    brand.setAttribute('aria-label', L.home.getApp);
    brand.title = L.home.getApp;
    brand.addEventListener('click', () => {
      Sound.play('pick');
      openStore();
    });
    // 📲 Badges Android / App Store sous le slogan (version web) : l'appli se télécharge
    const cfg = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
    const android = cfg.apkUrl || cfg.playStoreUrl;
    $('#store-android').href = android || 'telecharger.html';
    $('#store-android-sub').textContent = android ? L.home.storeGet : L.home.storeSoon;
    $('#store-ios').href = cfg.appStoreUrl || 'telecharger.html';
    $('#store-ios-sub').textContent = cfg.appStoreUrl ? L.home.storeGet : L.home.storeSoon;
    $('#home-stores').hidden = false;
  }

  // Bandeau animé (drapeau, chameaux… en SVG/SMIL) : immobile si le téléphone demande moins d'animations
  const heroArt = document.querySelector('.hero-art');
  if (heroArt && heroArt.pauseAnimations && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroArt.pauseAnimations();
  }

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
    Social.openRanking('week');
  });
  $('#nav-friends').addEventListener('click', () => {
    Sound.play('pick');
    Friends.open();
  });
  if (typeof Account !== 'undefined' && Account.enabled) Account.onChange(renderHello);
  renderTopics();
  renderHello();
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
    if (added > 0) Core.toast(L.data.fresh(added));
  });
  Data.refresh({ force: true });

  // 🔔 Rappels du défi du jour : fonctionnalité supprimée → refresh() annule d'éventuels rappels déjà programmés
  store.set('reminder', null);
  Reminder.refresh();

  // Nouvelles questions quand on revient dans l'appli ; salutation à jour (matin / soir)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (el.home.classList.contains('active')) renderHello();
    Data.refresh();
  });

  return { home, openOnline };
})();


