/**
 * Outils partagés par tous les modes de jeu.
 */
const Core = (() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const CARD_COUNT = 10;

  /* ---------- Aléatoire ---------- */
  function shuffle(arr, rng = Math.random) { // Fisher–Yates (non biaisé)
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pickRandom = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

  // Graine (FNV-1a) + générateur reproductible (mulberry32) : même graine → même tirage pour tout le monde
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seededRandom(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Divers ---------- */
  function vibrate(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) { /* ignoré */ }
  }

  function restartAnim(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function showScreen(id) {
    $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    window.scrollTo(0, 0);
  }

  // Médaillon d'un thème : image (ex. drapeau, Einstein) si fournie, sinon emoji — les deux se règlent dans la page admin
  function fillMedal(node, topic) {
    node.innerHTML = '';
    const src = topic.image;
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      node.appendChild(img);
    } else {
      node.textContent = topic.emoji;
    }
  }

  // Petit message temporaire en bas de l'écran
  let toastId = null;
  function toast(msg) {
    const node = $('#toast');
    if (!node) return;
    node.textContent = msg;
    node.classList.add('show');
    clearTimeout(toastId);
    toastId = setTimeout(() => node.classList.remove('show'), 2600);
  }

  /* ---------- Stockage local ---------- */
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(`quizcards.${key}`);
        return v === null ? fallback : JSON.parse(v);
      } catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(`quizcards.${key}`, JSON.stringify(value)); } catch (_) { /* ignoré */ }
    },
  };

  /* ---------- setTimeout annulables (quand on quitte une partie) ---------- */
  const pending = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => { pending.delete(id); fn(); }, ms);
    pending.add(id);
  }
  function clearLater() {
    pending.forEach(clearTimeout);
    pending.clear();
  }

  /* ---------- Écran toujours allumé ---------- */
  let wakeLock = null;
  let wantAwake = false;
  async function requestWake() {
    try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (_) { /* ignoré */ }
  }
  function keepAwake() { wantAwake = true; requestWake(); }
  function releaseWake() {
    wantAwake = false;
    try { if (wakeLock) wakeLock.release(); } catch (_) { /* ignoré */ }
    wakeLock = null;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wantAwake) requestWake();
  });

  /* ---------- Questions ---------- */

  // Identifiant stable (liens de défi, défi du jour, réponses acceptées) : celui de la base de données,
  // sinon « theme-position » pour les questions intégrées (ce sont les mêmes : voir tools/export-seed.js)
  // Thèmes « à réfléchir » (énigmes en image) : sans minuteur et image jamais rognée
  const THINK_TOPICS = new Set(['fhayma']);
  function toQuestion(topic, raw, i) {
    const obj = raw !== null && typeof raw === 'object';
    const base = {
      id: (obj && raw.id) || `${topic.id}-${i}`,
      topic: topic.name,
      emoji: topic.emoji,
      image: topic.image || null,
      since: (obj && raw.since) || null, // date de publication dans la base (défi du jour)
    };
    return topic.type === 'love'
      ? { ...base, question: obj ? raw.q : raw }
      : {
        ...base,
        question: raw.q,
        answers: raw.a,
        correct: raw.c,
        fact: raw.f || '',
        img: raw.img || null,       // photo (questions « 📍 وين هاذي ؟ ») ou énigme dessinée
        credit: raw.credit || '',  // auteur & licence de la photo
        think: THINK_TOPICS.has(topic.id),
      };
  }

  const quizTopics = () => TOPICS.filter((t) => t.type === 'quiz' && !t.mix);

  function questionsOf(topic) {
    if (topic.mix) return quizTopics().flatMap(questionsOf);
    return topic.questions.map((raw, i) => toQuestion(topic, raw, i));
  }

  // Index « identifiant → question », reconstruit quand le catalogue change (js/data.js)
  let byId = null;
  function questionById(id) {
    if (!byId) {
      byId = new Map();
      quizTopics().forEach((t) => questionsOf(t).forEach((q) => byId.set(q.id, q)));
    }
    return byId.get(id) || null;
  }
  if (typeof Data !== 'undefined') Data.onChange(() => { byId = null; });

  function shuffleAnswers(q, rng = Math.random) {
    const order = shuffle(q.answers.map((_, i) => i), rng);
    return { ...q, answers: order.map((i) => q.answers[i]), correct: order.indexOf(q.correct) };
  }

  /* ---------- Anti-répétition (mémorisée d'une ouverture du jeu à l'autre) ---------- */
  // Chaque question retournée reçoit un numéro croissant : plus il est petit, plus elle est ancienne.
  // Le tirage prend d'abord les questions jamais vues, puis les plus anciennes.
  const SEEN_MAX = 5000;
  let seenCache = null;
  // Indépendant de la position dans la liste ; la photo distingue les questions « 📍 » au même texte
  const seenKey = (q) => hashString(q.img ? `${q.question}|${q.img}` : q.question).toString(36);

  function seenData() {
    if (!seenCache) {
      const d = store.get('seen', null);
      seenCache = d && typeof d === 'object' && d.m && typeof d.n === 'number' ? d : { n: 0, m: {} };
    }
    return seenCache;
  }

  // Appelée quand une carte est retournée
  function markSeen(q) {
    const d = seenData();
    d.n += 1;
    d.m[seenKey(q)] = d.n;
    const keys = Object.keys(d.m);
    if (keys.length > SEEN_MAX) {
      keys.sort((a, b) => d.m[a] - d.m[b]).slice(0, keys.length - SEEN_MAX).forEach((k) => { delete d.m[k]; });
    }
    store.set('seen', d);
  }

  // Nouveautés ✨ : question publiée dans la base depuis moins de NEW_DAYS jours
  const NEW_DAYS = 30;
  const newSince = () => shiftKey(dayKey(), -NEW_DAYS);
  const isNew = (q, since = newSince()) => !!q.since && q.since >= since;

  // Jamais vues d'abord — avec les nouveautés ✨ en tête — puis les plus anciennes ; ordre aléatoire à égalité.
  // Une question ajoutée dans l'admin sort donc dès la partie suivante chez chaque joueur qui ne l'a pas vue.
  function freshest(list) {
    const { m } = seenData();
    const since = newSince();
    const rank = (q) => m[seenKey(q)] || (isNew(q, since) ? -1 : 0);
    return shuffle(list)
      .map((q) => ({ q, r: rank(q) }))
      .sort((a, b) => a.r - b.r)
      .map((x) => x.q);
  }

  // Alterne les thèmes : t1, t2, t3… t1, t2… (sans doublon de texte)
  function interleave(queues, n = Infinity) {
    const out = [];
    const keys = new Set();
    while (out.length < n && queues.some((list) => list.length)) {
      queues.forEach((list) => {
        while (list.length && out.length < n) {
          const q = list.shift();
          const k = seenKey(q);
          if (!keys.has(k)) {
            keys.add(k);
            out.push(q);
            break;
          }
        }
      });
    }
    return out;
  }

  // typed : niveau صعيب → uniquement les questions qu'on peut corriger de façon fiable à l'écrit
  // level : niveau de la partie ; dans « خلطة », les thèmes « صعيب برك » ne sortent qu'au niveau صعيب
  function draw(topic, n, { typed = false, level = null } = {}) {
    const hard = typed || level === 'hard';
    const pool = (t) => (topic.mix && !hard && isHardOnly(t) ? [] : questionsOf(t))
      .filter((q) => !typed || Answer.typable(q));
    const chosen = topic.mix
      ? interleave(mixQueues(pool), n)
      : freshest(pool(topic)).slice(0, n);
    return shuffle(chosen).map((q) => (q.answers ? shuffleAnswers(q) : q));
  }

  // « خلطة » : une file par thème, dans un ordre aléatoire… sauf les thèmes qui ont une nouveauté ✨ pas encore vue,
  // placés en tête : elle sort même quand il y a plus de thèmes que de cartes (un thème est alors laissé de côté)
  function mixQueues(pool) {
    const { m } = seenData();
    const since = newSince();
    const hasNew = (list) => (list.length && !m[seenKey(list[0])] && isNew(list[0], since) ? 1 : 0);
    return shuffle(quizTopics()).map((t) => freshest(pool(t))).sort((a, b) => hasNew(b) - hasNew(a));
  }

  const countQuestions = (topic) => questionsOf(topic).length;
  // Questions d'un thème déjà découvertes (barre de progression des tuiles de l'accueil)
  const seenCount = (topic) => {
    const { m } = seenData();
    return questionsOf(topic).filter((q) => m[seenKey(q)]).length;
  };

  /* ---------- Niveaux ---------- */
  const LEVELS = ['easy', 'medium', 'hard'];
  const LEVEL_POINTS = { easy: 1, medium: 2, hard: 3 };
  const isLevel = (l) => LEVELS.includes(l);
  // Écrire prend du temps : +50 % au niveau صعيب (arrondi à 5 s)
  const timeFor = (level, seconds) => (level === 'hard' && seconds ? Math.round((seconds * 1.5) / 5) * 5 : seconds);
  // Énigme à réfléchir (thème « للفهايمية ») : pas de minuteur, on prend son temps
  const secondsFor = (q, seconds) => (q && q.think ? 0 : seconds);
  const isThinkTopic = (topic) => !!topic && THINK_TOPICS.has(topic.id);
  // Thèmes joués UNIQUEMENT au niveau صعيب, sans choix (trop faciles avec des choix) : « كمّل المثل », « إختبر ذكائك »…
  // Réglage « hard_only » du thème dans la page admin (js/data.js → topic.hardOnly ; thèmes intégrés : hardOnly: true)
  const isHardOnly = (topic) => !!topic && topic.hardOnly === true;
  const levelFor = (topic, level) => (isHardOnly(topic) ? 'hard' : level);
  // Indices des choix affichés : ساهل → la bonne réponse + 1 mauvaise
  function choicesFor(q, level) {
    const all = q.answers.map((_, i) => i);
    if (level !== 'easy') return all;
    return shuffle([q.correct, pickRandom(all.filter((i) => i !== q.correct))]);
  }

  /* ---------- Cartes spéciales ---------- */
  // UNE 🌶️ « حارّة » (cachée parmi les autres : 2× les points si bonne réponse) et UNE 🧿 « خمسة » (cachée : seconde chance)
  function randomLayout(count, rng = Math.random) {
    if (count < 6) return { hot: [], khamsa: -1 };
    const order = shuffle([...Array(count).keys()], rng);
    return { hot: [order[0]], khamsa: order[1] };
  }

  function cleanLayout(layout, count) {
    const ok = (i) => Number.isInteger(i) && i >= 0 && i < count;
    const hot = layout && Array.isArray(layout.hot) ? [...new Set(layout.hot.filter(ok))].slice(0, 3) : [];
    const khamsa = layout && ok(layout.khamsa) && !hot.includes(layout.khamsa) ? layout.khamsa : -1;
    return { hot, khamsa };
  }

  const layoutOf = (cards) => ({
    hot: cards.filter((c) => c.special === 'hot').map((c) => c.index),
    khamsa: (cards.find((c) => c.special === 'khamsa') || { index: -1 }).index,
  });

  const pointsFor = (card, level = 'medium') => (LEVEL_POINTS[level] || 2) * (card.special === 'hot' ? 2 : 1);

  const praise = (points, streak) => [pickRandom(L.bravo), L.plus(points), streak >= 3 ? L.streak(streak) : '']
    .filter(Boolean).join(' ');

  // Grille d'emojis à partager (une case par carte)
  const gridOf = (cards) => cards
    .map((c) => (!c.played ? '⬜' : !c.correct ? '🟥' : c.special === 'hot' ? '🌶️' : c.chanceUsed ? '🧿' : '🟩'))
    .join('');

  /* ---------- Paquets prédéfinis : défi du jour & liens de défi ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function shiftKey(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + delta));
  }
  const DAILY_EPOCH = Date.UTC(2026, 10, 22); // تحدّي #1
  // Graine du tirage du défi du jour (nom du jeu). La nouvelle graine ne s'applique qu'aux cycles qui COMMENCENT
  // après le 13/12/2026 : le cycle en cours garde l'ancienne → défis identiques pour tous (même sur une version pas
  // encore à jour) et aucune question répétée dans le cycle. Quand ce cycle sera fini, l'ancienne graine pourra être retirée.
  const SEED_SWITCH = '2026-12-13';
  const dailySeed = (day, perCycle) => (Math.floor(day / perCycle) * perCycle >= dayNumber(SEED_SWITCH) - 1
    ? 'karta-harra'
    : 'qalleb'); // ancienne graine : temporaire
  function dayNumber(key) {
    const [y, m, d] = key.split('-').map(Number);
    return Math.max(1, Math.floor((Date.UTC(y, m - 1, d) - DAILY_EPOCH) / 86400000) + 1);
  }
  function timeToMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const min = Math.max(0, Math.ceil((next - now) / 60000));
    return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
  }

  // Une question publiée dans la base n'entre dans le défi que 2 jours plus tard : ainsi, quel que soit
  // le fuseau horaire, tout le monde a exactement le même paquet du début à la fin de la journée.
  const inDaily = (q, key) => !q.since || q.since < shiftKey(key, -1);

  // Les mêmes 10 questions (et cartes spéciales) pour tout le monde le même jour.
  // Toutes les questions sont rangées dans une suite où chaque thème est réparti régulièrement
  // (au prorata de sa taille) ; chaque jour prend les 10 suivantes → aucune répétition d'un jour
  // à l'autre tant que la suite n'est pas épuisée, et chaque jour mélange les thèmes.
  // Thèmes pris par ordre d'identifiant : réordonner les tuiles dans l'admin ne change pas le défi.
  function dailyDeck(key) {
    const day = dayNumber(key) - 1;
    const pools = quizTopics()
      .map((t) => ({ id: t.id, list: questionsOf(t).filter((q) => inDaily(q, key)) }))
      .filter((p) => p.list.length)
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const total = pools.reduce((sum, p) => sum + p.list.length, 0);
    const perCycle = Math.max(1, Math.floor(total / CARD_COUNT));
    const seed = dailySeed(day, perCycle);
    const cycleRng = seededRandom(hashString(`${seed}:cycle:${Math.floor(day / perCycle)}`));
    const spread = [];
    shuffle(pools, cycleRng).forEach((p) => {
      const list = shuffle(p.list, cycleRng);
      const offset = cycleRng();
      list.forEach((q, i) => spread.push({ q, pos: (i + offset) / list.length }));
    });
    const keys = new Set();
    const sequence = spread
      .sort((a, b) => a.pos - b.pos)
      .map((x) => x.q)
      .filter((q) => !keys.has(seenKey(q)) && keys.add(seenKey(q)));
    const start = (day % perCycle) * CARD_COUNT;
    const rng = seededRandom(hashString(`${seed}:${key}`));
    const questions = shuffle(sequence.slice(start, start + CARD_COUNT), rng).map((q) => shuffleAnswers(q, rng));
    return { questions, layout: randomLayout(questions.length, rng) };
  }

  function deckFromIds(ids, layout) {
    if (!Array.isArray(ids) || ids.length < 6 || ids.length > 12) return null;
    const questions = ids.map((id) => questionById(String(id)));
    if (questions.some((q) => !q)) return null;
    return { questions: questions.map((q) => shuffleAnswers(q)), layout: cleanLayout(layout, questions.length) };
  }

  function saveDaily(key, result) {
    store.set(`daily.${key}`, result);
    const st = store.get('daily.streak', { last: null, count: 0 });
    if (st.last !== key) {
      st.count = st.last === shiftKey(key, -1) ? st.count + 1 : 1;
      st.last = key;
      store.set('daily.streak', st);
    }
    return st.count;
  }

  function dailyStreak() {
    const st = store.get('daily.streak', null);
    if (!st || !st.last) return 0;
    const today = dayKey();
    return st.last === today || st.last === shiftKey(today, -1) ? st.count : 0;
  }

  /* ---------- Liens & partage ---------- */
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    try {
      const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    } catch (_) { return null; }
  }

  // Dans l'application Android (Capacitor), les liens partagés pointent vers le site public
  const isNative = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function'
    && window.Capacitor.isNativePlatform());
  const pageUrl = () => (isNative() && typeof CONFIG === 'object' && CONFIG && CONFIG.siteUrl
    ? CONFIG.siteUrl
    : location.href.split('#')[0]);
  const link = (hash) => `${pageUrl()}#${hash}`;

  // Partage : menu natif d'Android (application) → partage du navigateur → copie → WhatsApp Web
  async function share(text, url) {
    const full = url ? `${text}\n${url}` : text;
    const native = isNative() && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    if (native) {
      try {
        await native.share({ text: full });
        return;
      } catch (e) {
        if (/cancel/i.test(String(e && (e.message || e)))) return;
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ text: full });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(full);
      toast(L.share.copied);
    } catch (_) {
      window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, '_blank', 'noopener');
    }
  }

  /* ---------- Cartes ---------- */
  function createCards(questions, layout = null) {
    return questions.map((q, index) => {
      let special = null;
      if (layout && layout.hot.includes(index)) special = 'hot';
      else if (layout && layout.khamsa === index) special = 'khamsa';
      return { index, q, special, played: false, el: null };
    });
  }

  function makeTag(cls, content) {
    const tag = document.createElement('span');
    tag.className = `tag ${cls}`;
    tag.setAttribute('aria-hidden', 'true');
    fillMedal(tag, content);
    return tag;
  }

  // La 🌶️ n'est PAS visible sur le plateau : toutes les cartes se ressemblent, la surprise est au moment de la retourner
  function renderBoard(container, cards, onPick, { showTopic = false } = {}) {
    container.innerHTML = '';
    container.dataset.count = String(cards.length);
    cards.forEach((card) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card';
      btn.style.animationDelay = `${card.index * 60}ms`;
      const label = [L.card(card.index + 1)];
      if (showTopic) label.push(card.q.topic);
      btn.setAttribute('aria-label', label.join(' · '));
      btn.innerHTML = `
        <div class="card-inner">
          <div class="face front"><span class="num">${card.index + 1}</span></div>
          <div class="face back"><span class="result">?</span><span class="by"></span></div>
        </div>`;
      const front = $('.front', btn);
      // En « خلطة » : le thème est visible sur la carte → le choix devient stratégique
      if (showTopic) front.appendChild(makeTag('topic', { emoji: card.q.emoji, image: card.q.image }));
      btn.addEventListener('click', () => onPick(card));
      card.el = btn;
      container.appendChild(btn);
    });
    container.classList.add('dealing');
    later(() => container.classList.remove('dealing'), 1400);
  }

  function markCard(card, symbol, label, classes = []) {
    const c = card.el;
    c.classList.remove('picked');
    c.classList.add('played', ...classes);
    if (card.special === 'khamsa') c.classList.add('khamsa');
    if (card.special === 'hot') c.classList.add('hot'); // révélée après coup (trace 🌶️ sur le plateau)
    c.querySelector('.result').textContent = symbol;
    c.querySelector('.by').textContent = label || '';
    c.disabled = true;
  }

  // 🌶️ La carte حارّة vient de sortir : pluie de piments qui jaillit du centre de l'écran
  function pepperBurst() {
    if (!confettiEl) return;
    const N = 16;
    const made = [];
    for (let i = 0; i < N; i++) {
      const p = document.createElement('i');
      p.className = 'pepper';
      p.textContent = '🌶️';
      const a = (Math.PI * 2 * i) / N + Math.random() * 0.4;
      const r = 120 + Math.random() * 110;
      p.style.setProperty('--dx', `${Math.round(Math.cos(a) * r)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(a) * r)}px`);
      p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 540)}deg`);
      p.style.animationDelay = `${Math.round(Math.random() * 120)}ms`;
      confettiEl.appendChild(p);
      made.push(p);
    }
    vibrate([30, 40, 30]);
    later(() => made.forEach((p) => p.remove()), 1700);
  }

  // index = position d'origine de la réponse (pour la correction) ; pos = rang affiché (lettre أ ب ج)
  function makeOption(tag, index, text, pos = index) {
    const node = document.createElement(tag);
    node.className = 'opt';
    node.dataset.i = String(index);
    if (tag === 'button') node.type = 'button';
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = L.letters[pos];
    const label = document.createElement('span');
    label.className = 'txt';
    label.textContent = text;
    node.append(letter, label);
    return node;
  }

  /* ---------- Minuteur ---------- */
  // Photo d'une question « 📍 » : <figure><img><figcaption> (auteur & licence obligatoires)
  function fillFigure(figure, q) {
    const img = figure.querySelector('img');
    const caption = figure.querySelector('figcaption');
    figure.hidden = !q.img;
    figure.classList.toggle('puzzle', !!q.think); // énigme : dessin entier, jamais rogné
    if (!q.img) {
      img.removeAttribute('src');
      caption.textContent = '';
      return;
    }
    img.src = q.img;
    img.alt = '';
    caption.textContent = q.credit ? `📷 ${q.credit}` : '';
  }
  // Tout ce qui compte le temps s'enregistre ici : une fenêtre « تحبّ تخرج؟ » met le jeu en pause
  // (comme le faisait confirm() du navigateur, qui bloquait tout).
  const pausables = new Set();
  function pausable(p) { pausables.add(p); return p; }

  function createTimer({ onTick, onEnd }) {
    let id = null;
    let deadline = 0;
    let total = 0;
    let lastSec = null;
    let pausedLeft = null;

    function stop() {
      clearInterval(id);
      id = null;
      pausedLeft = null;
    }
    function tick() {
      const left = Math.max(0, deadline - Date.now());
      const sec = Math.ceil(left / 1000);
      onTick(left / total, sec);
      if (sec !== lastSec) {
        lastSec = sec;
        if (sec > 0 && sec <= 5) Sound.play('tick');
      }
      if (left <= 0) {
        stop();
        onEnd();
      }
    }
    function start(seconds) {
      stop();
      if (!seconds) return;
      total = seconds * 1000;
      deadline = Date.now() + total;
      lastSec = null;
      tick();
      id = setInterval(tick, 100);
    }
    pausable({
      pause() {
        if (!id) return;
        pausedLeft = Math.max(0, deadline - Date.now());
        clearInterval(id);
        id = null;
      },
      resume() {
        if (pausedLeft === null) return;
        deadline = Date.now() + pausedLeft;
        pausedLeft = null;
        id = setInterval(tick, 100);
      },
    });
    return { start, stop };
  }

  /* ---------- Fenêtre de confirmation de l'appli (remplace confirm() du navigateur) ---------- */
  // Core.ask({ icon, title, text, ok, cancel }) → Promise<boolean> ; « retour », fond ou Échap = non
  const askEl = {
    box: $('#ask'), icon: $('#ask-icon'), title: $('#ask-title'), text: $('#ask-text'), ok: $('#ask-ok'), cancel: $('#ask-cancel'),
  };
  let asking = null;
  function ask({ icon = '🤔', title = '', text = '', ok = '✓', cancel = '✕' } = {}) {
    if (!askEl.box) return Promise.resolve(window.confirm(title)); // sécurité : page sans la fenêtre
    if (asking) asking(false);
    askEl.icon.textContent = icon;
    askEl.title.textContent = title;
    askEl.text.textContent = text;
    askEl.ok.textContent = ok;
    askEl.cancel.textContent = cancel;
    askEl.box.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => askEl.box.classList.add('open')));
    pausables.forEach((p) => p.pause());
    Sound.play('pick');
    return new Promise((resolve) => {
      const done = (answer) => {
        if (asking !== done) return;
        asking = null;
        askEl.box.classList.remove('open');
        setTimeout(() => { if (!asking) askEl.box.hidden = true; }, 250);
        pausables.forEach((p) => p.resume());
        resolve(answer);
      };
      asking = done;
      setTimeout(() => askEl.cancel.focus(), 50);
    });
  }
  const askOpen = () => !!asking;
  const closeAsk = () => { if (asking) asking(false); };
  if (askEl.box && askEl.box.addEventListener && askEl.ok && askEl.cancel) {
    askEl.ok.addEventListener('click', () => { if (asking) asking(true); });
    askEl.cancel.addEventListener('click', closeAsk);
    askEl.box.addEventListener('click', (e) => { if (e.target === askEl.box) closeAsk(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAsk(); });
  }

  /* ---------- Confettis / cœurs ---------- */
  const confettiEl = $('#confetti');
  function clearConfetti() { confettiEl.innerHTML = ''; }
  function launchConfetti({ hearts = false } = {}) {
    const colors = ['#E70013', '#0E5AA7', '#F2C14E', '#1F8A5B', '#D6336C'];
    clearConfetti();
    for (let i = 0; i < (hearts ? 40 : 90); i++) {
      const piece = document.createElement('i');
      if (hearts) {
        piece.className = 'heart';
        piece.textContent = pickRandom(['💖', '💕', '💘', '❤️', '🌸']);
      } else {
        piece.style.background = colors[i % colors.length];
      }
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.animationDelay = `${Math.random() * 1.2}s`;
      piece.style.animationDuration = `${2.5 + Math.random() * 2}s`;
      confettiEl.appendChild(piece);
    }
    later(clearConfetti, 5500);
  }

  /* ---------- Boutons son (tous les .sound-toggle) ---------- */
  function updateSoundButtons() {
    const muted = Sound.isMuted();
    $$('.sound-toggle').forEach((b) => {
      b.textContent = muted ? '🔇' : '🔊';
      b.setAttribute('aria-label', muted ? L.soundOn : L.soundOff);
    });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.sound-toggle')) {
      Sound.toggle();
      updateSoundButtons();
    }
  });

  return {
    $, $$, shuffle, pickRandom, vibrate, restartAnim, showScreen, fillMedal, toast, store,
    later, clearLater, keepAwake, releaseWake,
    draw, countQuestions, seenCount, markSeen, createCards, renderBoard, markCard, makeOption, createTimer, pausable,
    ask, askOpen, closeAsk,
    isNew, questionById,
    LEVELS, isLevel, timeFor, secondsFor, isThinkTopic, isHardOnly, levelFor, choicesFor, fillFigure,
    randomLayout, layoutOf, pointsFor, praise, gridOf, pepperBurst,
    dayKey, dayNumber, timeToMidnight, dailyDeck, deckFromIds, saveDaily, dailyStreak,
    encode, decode, link, share, isNative,
    launchConfetti, clearConfetti, updateSoundButtons,
  };
})();



