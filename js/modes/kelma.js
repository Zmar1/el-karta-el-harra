/**
 * Rubrique « 🔐 كلمة السرّ » — à la manière de « Mot de passe », à la tunisienne, en version CONTRE LA MONTRE.
 *
 *  - 2 équipes. Dans chaque équipe, un ملمّح tient le téléphone (caché aux autres) et fait deviner ses coéquipiers.
 *  - Chaque équipe joue SEULE pendant son tour (60 s par défaut) : le plus de mots possible.
 *    ✅ لقاها → +1 et le mot suivant s'affiche tout de suite ; ⏭️ فوّت → mot suivant, sans point.
 *  - 3 manches ; l'équipe qui commence alterne : M1 A puis B, M2 B puis A, M3 A puis B.
 *    Avant le 2ᵉ tour d'une manche, l'objectif à battre est affiché.
 *  - Après chaque tour : bilan des mots (trouvés / passés) — un tap sur un mot corrige une erreur de bouton.
 *  - À la fin : tableau des manches + total ; l'équipe qui a le plus de points sur les 3 manches gagne.
 *    Égalité : ⚡ manche en or (30 s par équipe), répétable, ou égalité acceptée.
 *  - 🎭 Gage : l'équipe perdante (les deux si égalité acceptée) choisit parmi 3 gages tirés au hasard
 *    (1 chant, 1 mouvement, 1 imitation / défi), « 🔄 » pour en tirer d'autres. Liste gérée dans la page admin
 *    (onglet « 🎭 Gages », table kelma_gages) ; sans base / hors ligne : dernière liste reçue ou L.kelma.gages.
 *  - Les mots récemment joués sont évités d'une partie à l'autre ; un mot trouvé ne revient pas dans la partie.
 */
const Kelma = (() => {
  'use strict';

  const { $, $$, store, shuffle } = Core;
  const T = L.kelma;
  const ROUNDS = 3;
  const ORDER = [[0, 1], [1, 0], [0, 1]]; // équipe qui joue en premier à chaque manche
  const TIMES = [45, 60, 90];
  const DEFAULT_TIME = 60;
  const GOLDEN_TIME = 30;
  const HURRY = 10;      // secondes : la barre passe au rouge
  const MIN_WORDS = 15;  // en dessous : pas assez de mots dans les sujets choisis
  const TAP_GUARD = 250; // ms : un double tap sur ✅ ne compte pas 2 mots
  const RECENT_MAX = 120;

  const el = {
    entry: $('#kelma-btn'),
    screen: $('#screen-kelma'),
    head: $('#kelma-head'),
    sub: $('#kelma-sub'),
    quit: $('#kelma-quit'),
    views: $$('.kelma-view'),
    setup: $('#kelma-setup'),
    form: $('#kelma-form'),
    t1: $('#kelma-t1'),
    t2: $('#kelma-t2'),
    cats: $('#kelma-cats'),
    len: $('#kelma-len'),
    ready: $('#kelma-ready'),
    play: $('#kelma-play'),
    turn: $('#kelma-turn'),
    card: $('#kelma-card'),
    ok: $('#kelma-ok'),
    skip: $('#kelma-skip'),
    recap: $('#kelma-recap'),
    end: $('#kelma-end'),
  };

  let state = null;
  let tick = null; // minuterie du tour en cours

  /* ---------- Utilitaires ---------- */
  const teamName = (i) => state.teams[i].name;
  const turnNow = () => state.turns[state.step];
  const roundOf = (t) => state.rounds[t.round];
  const turnTime = (t) => (roundOf(t).golden ? GOLDEN_TIME : state.time);
  const roundLabel = (r) => (state.rounds[r].golden ? T.goldenRound : T.round(r + 1, ROUNDS));

  function show(view) {
    el.views.forEach((v) => v.classList.toggle('active', v === view));
    window.scrollTo(0, 0);
  }

  function allCats() { return KELMA_WORDS.map((c) => c.id); }

  // Tous les mots des sujets choisis : jamais joués récemment d'abord, puis les plus anciens
  function drawWords(cats) {
    const recent = new Set(store.get('kelma.recent', []));
    const pool = [];
    KELMA_WORDS.filter((c) => cats.includes(c.id))
      .forEach((c) => c.words.forEach((w) => pool.push({ word: w, cat: c })));
    return [...shuffle(pool.filter((p) => !recent.has(p.word))), ...shuffle(pool.filter((p) => recent.has(p.word)))];
  }

  function remember(words) {
    if (!words.length) return;
    const recent = store.get('kelma.recent', []).filter((w) => !words.includes(w));
    store.set('kelma.recent', [...recent, ...words].slice(-RECENT_MAX));
  }

  // Mot suivant ; pioche vide → on remélange les mots pas encore trouvés (les « فوّت » reviennent)
  function draw() {
    if (!state.deck.length) {
      let refill = state.pool.filter((p) => !state.foundAll.has(p.word));
      if (!refill.length) refill = state.pool.slice();
      state.deck = shuffle(refill);
      const cur = state.word && state.word.word;
      if (state.deck.length > 1 && state.deck[0].word === cur) state.deck.push(state.deck.shift());
    }
    return state.deck.shift();
  }

  function recompute() {
    state.teams.forEach((t, i) => {
      t.score = state.rounds.reduce((s, rd) => s + (rd.n[i] || 0), 0);
    });
  }

  function renderScores(root, active = -1) {
    $$('.kscore', root).forEach((node, i) => {
      $('.kname', node).textContent = teamName(i);
      $('.kpts', node).textContent = state.teams[i].score;
      node.classList.toggle('active', i === active);
    });
  }

  /* ---------- Réglages ---------- */
  function renderSetup() {
    el.head.textContent = `🔐 ${T.title}`;
    el.sub.textContent = '';
    $('#kelma-title').textContent = T.title;
    $('#kelma-howto-label').textContent = T.howTo;
    $('#kelma-lead').textContent = T.lead;
    $('#kelma-rules').innerHTML = T.rules.map((r) => `<li>${r}</li>`).join('');
    // Règles repliées : affichées seulement si on touche « ℹ️ كيفاش نلعبو؟ »
    $('#kelma-howto').open = false;
    const names = store.get('kelma.teams', ['', '']);
    // Pas de nom imposé : le champ est vide (on écrit le nom), sinon « فريق 1 / فريق 2 »
    el.t1.value = names[0] && names[0] !== 'الياسمين' ? names[0] : '';
    el.t2.value = names[1] && names[1] !== 'الزيتونة' ? names[1] : '';
    el.t1.placeholder = T.teamLabel(1);
    el.t2.placeholder = T.teamLabel(2);
    el.t1.setAttribute('aria-label', T.teamLabel(1));
    el.t2.setAttribute('aria-label', T.teamLabel(2));

    // Catégories : rien de coché au départ = « 🎲 الكل ». Toucher un sujet le coche (et décoche « الكل »).
    $('#kelma-cats-label').textContent = T.cats;
    let chosen = store.get('kelma.cats', []);
    if (chosen.length >= allCats().length) chosen = [];
    el.cats.innerHTML = '';
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'kcat all';
    all.textContent = T.allCats;
    el.cats.appendChild(all);
    const syncAll = () => {
      const any = $$('.kcat[data-cat][aria-pressed="true"]', el.cats).length > 0;
      all.setAttribute('aria-pressed', String(!any));
    };
    all.addEventListener('click', () => {
      $$('.kcat[data-cat]', el.cats).forEach((b) => b.setAttribute('aria-pressed', 'false'));
      syncAll();
      Sound.play('pick');
    });
    KELMA_WORDS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kcat';
      b.dataset.cat = c.id;
      // Tuile : emoji au-dessus, nom en dessous (grille régulière)
      const ico = document.createElement('span');
      ico.className = 'kcat-ico';
      ico.textContent = c.emoji;
      const nm = document.createElement('span');
      nm.className = 'kcat-name';
      nm.textContent = c.name;
      b.append(ico, nm);
      b.setAttribute('aria-label', c.name);
      b.setAttribute('aria-pressed', String(chosen.includes(c.id)));
      b.addEventListener('click', () => {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        syncAll();
        Sound.play('pick');
      });
      el.cats.appendChild(b);
    });
    syncAll();

    // Durée d'un tour
    $('#kelma-len-label').textContent = T.length;
    const saved = store.get('kelma.time', DEFAULT_TIME);
    const time = TIMES.includes(saved) ? saved : DEFAULT_TIME;
    el.len.innerHTML = '';
    TIMES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.time = String(s);
      b.textContent = `⏱️ ${T.time(s)}`;
      b.setAttribute('aria-pressed', String(s === time));
      b.addEventListener('click', () => {
        $$('button', el.len).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        Sound.play('pick');
      });
      el.len.appendChild(b);
    });
    $('#kelma-start').textContent = T.start;
  }

  function open() {
    stop();
    renderSetup();
    refreshGages(); // 🎭 gages à jour pour la fin de partie
    Core.showScreen('screen-kelma');
    show(el.setup);
  }

  function addRound(golden) {
    const r = state.rounds.length;
    state.rounds.push({ golden, n: [null, null] });
    // Manches normales : ordre fixe (A-B, B-A, A-B) ; manche en or : l'ordre alterne d'une fois à l'autre
    const order = golden ? ORDER[(r - ROUNDS) % 2] : ORDER[r];
    order.forEach((team) => state.turns.push({ round: r, team }));
  }

  function start(e) {
    if (e) e.preventDefault();
    const picked = $$('.kcat[data-cat]', el.cats).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.cat);
    const cats = picked.length ? picked : allCats(); // rien de coché = tous les sujets
    const timeBtn = $$('button', el.len).find((b) => b.getAttribute('aria-pressed') === 'true');
    const time = timeBtn && TIMES.includes(Number(timeBtn.dataset.time)) ? Number(timeBtn.dataset.time) : DEFAULT_TIME;
    const typed = [el.t1.value.trim(), el.t2.value.trim()];
    const names = [typed[0] || T.team1, typed[1] || T.team2];
    const pool = drawWords(cats);
    if (pool.length < MIN_WORDS) { Core.toast(T.needMore); return; }
    store.set('kelma.teams', typed);
    store.set('kelma.cats', picked);
    store.set('kelma.time', time);
    store.set('kelma.rulesSeen2', true);

    state = {
      phase: 'ready',
      teams: names.map((name) => ({ name, score: 0 })),
      time,
      pool,
      deck: pool.slice(),
      foundAll: new Set(), // mots trouvés dans la partie : ils ne reviennent plus
      word: null,
      rounds: [],
      turns: [],
      step: 0,
      marks: null, // bilan du tour : mot → { w, ok }
      endAt: 0,
      total: 0,
      lastSec: null,
      lock: 0,
    };
    for (let r = 0; r < ROUNDS; r += 1) addRound(false);
    Sound.unlock();
    Core.keepAwake();
    openReady();
  }

  /* ---------- Avant un tour ---------- */
  function openReady() {
    const t = turnNow();
    const rd = roundOf(t);
    state.phase = 'ready';
    const label = roundLabel(t.round);
    el.sub.textContent = label;
    $('.kr-round', el.ready).textContent = label;
    $('.kr-emoji', el.ready).textContent = rd.golden ? '⚡' : '⏱️';
    $('.kr-team', el.ready).textContent = T.readyTeam(teamName(t.team));
    $('.kr-lead', el.ready).textContent = T.readyLead;
    el.ready.dataset.team = String(t.team + 1);
    el.ready.classList.toggle('golden', rd.golden);
    // 2ᵉ tour de la manche : l'objectif à battre
    const other = rd.n[1 - t.team];
    const goal = $('.kr-goal', el.ready);
    goal.hidden = other === null;
    if (other !== null) goal.textContent = T.readyGoal(teamName(1 - t.team), T.words, other);
    $('.kr-go', el.ready).textContent = T.go(T.time(turnTime(t)));
    renderScores(el.ready, t.team);
    show(el.ready);
    Sound.play('flip');
  }

  /* ---------- Tour chronométré ---------- */
  function startTurn() {
    if (!state || state.phase !== 'ready') return;
    const t = turnNow();
    state.phase = 'play';
    state.marks = new Map();
    state.total = turnTime(t);
    state.endAt = Date.now() + state.total * 1000;
    state.lastSec = null;
    el.turn.textContent = T.playing(teamName(t.team));
    el.play.dataset.team = String(t.team + 1);
    el.play.classList.remove('hurry');
    el.play.classList.toggle('golden', roundOf(t).golden);
    $('.kp-rule', el.play).textContent = T.rule;
    showWord(draw());
    renderCount();
    show(el.play);
    Core.keepAwake();
    Sound.play('special');
    updateClock();
    clearInterval(tick);
    tick = setInterval(updateClock, 200);
  }

  function showWord(w) {
    state.word = w;
    state.lock = Date.now() + TAP_GUARD;
    $('.kc-cat', el.card).textContent = `${w.cat.emoji} ${w.cat.name}`;
    $('.kc-word', el.card).textContent = w.word;
    Core.restartAnim(el.card, 'deal');
  }

  const foundCount = () => [...state.marks.values()].filter((m) => m.ok).length;

  function renderCount() {
    $('.kp-count', el.play).textContent = `✅ ${foundCount()}`;
  }

  function updateClock() {
    if (!state || state.phase !== 'play') return;
    const left = Math.max(0, state.endAt - Date.now());
    const sec = Math.ceil(left / 1000);
    if (sec !== state.lastSec) {
      state.lastSec = sec;
      $('.kp-time', el.play).textContent = `⏱️ ${sec}`;
      if (sec <= 5 && sec > 0) Sound.play('tick');
    }
    $('.kp-bar', el.play).style.width = `${(left / (state.total * 1000)) * 100}%`;
    el.play.classList.toggle('hurry', sec <= HURRY);
    if (left <= 0) endTurn();
  }

  function foundWord() {
    if (!state || state.phase !== 'play' || Date.now() < state.lock) return;
    const w = state.word;
    state.marks.set(w.word, { w, ok: true });
    state.foundAll.add(w.word);
    Sound.play('correct');
    Core.vibrate(30);
    renderCount();
    Core.restartAnim($('.kp-count', el.play), 'pulse');
    showWord(draw());
  }

  function passWord() {
    if (!state || state.phase !== 'play' || Date.now() < state.lock) return;
    const w = state.word;
    if (!state.marks.has(w.word)) state.marks.set(w.word, { w, ok: false });
    Sound.play('swap');
    showWord(draw());
  }

  function endTurn() {
    if (!state || state.phase !== 'play') return;
    clearInterval(tick);
    tick = null;
    state.phase = 'recap';
    // Le mot affiché au gong n'est ni trouvé ni passé : il retourne simplement dans la pioche
    if (state.word && !state.marks.has(state.word.word)) state.deck.push(state.word);
    remember([...state.marks.keys()]);
    Sound.play('timeout');
    Core.vibrate([80, 60, 80]);
    renderRecap();
    show(el.recap);
  }

  /* ---------- Bilan du tour ---------- */
  function renderRecap() {
    const t = turnNow();
    const rd = roundOf(t);
    const n = foundCount();
    rd.n[t.team] = n;
    recompute();
    el.recap.dataset.team = String(t.team + 1);
    $('.kq-title', el.recap).textContent = T.timeUp;
    $('.kq-score', el.recap).textContent = T.turnScore(teamName(t.team), T.words, n);

    // Mots du tour : un tap inverse trouvé ↔ passé (erreur de bouton pendant le rush)
    const box = $('.kq-words', el.recap);
    box.innerHTML = '';
    state.marks.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `kq-w ${m.ok ? 'ok' : 'pass'}`;
      b.textContent = `${m.ok ? '✅' : '⏭️'} ${m.w.word}`;
      b.setAttribute('aria-pressed', String(m.ok));
      b.addEventListener('click', () => {
        if (!state || state.phase !== 'recap') return;
        m.ok = !m.ok;
        if (m.ok) state.foundAll.add(m.w.word);
        else state.foundAll.delete(m.w.word);
        Sound.play('pick');
        renderRecap();
      });
      box.appendChild(b);
    });
    if (!state.marks.size) {
      const empty = document.createElement('span');
      empty.className = 'kq-empty';
      empty.textContent = T.noWords;
      box.appendChild(empty);
    }
    const fix = $('.kq-fix', el.recap);
    fix.textContent = T.fix;
    fix.hidden = !state.marks.size;

    // Manche terminée (les 2 équipes ont joué) : qui la remporte ?
    const res = $('.kq-round', el.recap);
    const done = rd.n[0] !== null && rd.n[1] !== null;
    res.hidden = !done;
    if (done) {
      const label = rd.golden ? T.goldenRound : T.roundName(t.round + 1);
      const [a, b] = rd.n;
      res.textContent = a === b ? T.roundTie(label, a) : T.roundWin(label, teamName(a > b ? 0 : 1), Math.max(a, b), Math.min(a, b));
    }

    const next = state.turns[state.step + 1];
    let label = T.seeResult;
    if (next && next.round === t.round) label = T.nextTurn(teamName(next.team));
    else if (next) label = T.nextRound(state.rounds[next.round].golden ? T.goldenRound : T.roundName(next.round + 1));
    $('.kq-next', el.recap).textContent = label;
    renderScores(el.recap, t.team);
  }

  function afterRecap() {
    if (!state || state.phase !== 'recap') return;
    state.step += 1;
    if (state.step < state.turns.length) openReady();
    else finish();
  }

  /* ---------- Fin : tableau des manches ---------- */
  function finish() {
    clearInterval(tick);
    tick = null;
    state.phase = 'end';
    Core.releaseWake();
    recompute();
    const [a, b] = state.teams;
    const root = el.end;
    const tie = a.score === b.score;
    const w = a.score > b.score ? 0 : 1;
    const hadGolden = state.rounds.some((rd) => rd.golden);

    $('.ke-title', root).textContent = tie ? T.endTie : T.endTitle(teamName(w));
    let sub = T.tieLead;
    if (!tie) {
      const won = state.rounds.filter((rd) => !rd.golden && rd.n[w] > rd.n[1 - w]).length;
      sub = hadGolden ? T.goldenNote : T.endSub(won, ROUNDS);
    }
    $('.ke-sub', root).textContent = sub;

    $('.ke-h-round', root).textContent = T.colRound;
    $('.ke-h.t1', root).textContent = teamName(0);
    $('.ke-h.t2', root).textContent = teamName(1);
    $('.ke-h-total', root).textContent = T.colTotal;
    const body = $('tbody', root);
    body.innerHTML = '';
    state.rounds.forEach((rd, i) => {
      const tr = document.createElement('tr');
      if (rd.golden) tr.className = 'golden';
      const th = document.createElement('th');
      th.textContent = rd.golden ? T.goldenShort : T.roundName(i + 1);
      tr.appendChild(th);
      [0, 1].forEach((k) => {
        const td = document.createElement('td');
        td.className = `t${k + 1}`;
        td.textContent = rd.n[k] === null ? '–' : rd.n[k];
        if ((rd.n[k] || 0) > (rd.n[1 - k] || 0)) td.classList.add('win');
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    [0, 1].forEach((k) => {
      const td = $(`.ke-total.t${k + 1}`, root);
      td.textContent = state.teams[k].score;
      td.classList.toggle('win', !tie && k === w);
    });

    const golden = $('.ke-golden', root);
    const accept = $('.ke-accept', root);
    golden.hidden = !tie;
    accept.hidden = !tie;
    golden.textContent = T.goldenGo;
    accept.textContent = T.acceptTie;
    $('.ke-replay', root).textContent = T.replay;
    $('.ke-menu', root).textContent = T.menu;
    if (tie) hideGage();
    else showGage(1 - w);
    el.sub.textContent = '';
    show(root);
    Sound.play(tie ? 'tie' : 'win');
    if (!tie) Core.launchConfetti();
  }

  /* ---------- 🎭 Gage des perdants ---------- */
  // 3 propositions : 1 chant 🎤, 1 mouvement 💃, 1 imitation / défi 🎭 (pas celles des dernières parties)
  const GAGE_KINDS = ['sing', 'move', 'act'];
  const GAGE_RECENT = 18;
  const GAGES_KEY = 'kelma.gagesRemote';
  let gagesLoading = null;

  // Gages gérés dans la page admin (onglet « 🎭 Gages », supabase/maj/53-kelma-gages.sql) : dernière liste reçue,
  // sinon (jamais reçue, SQL pas exécuté, aucun gage actif) la liste intégrée L.kelma.gages
  function gagePool() {
    const cached = store.get(GAGES_KEY, null);
    if (cached && Array.isArray(cached.list)) {
      const pool = { sing: [], move: [], act: [] };
      cached.list.forEach((g) => { if (g && pool[g.kind] && typeof g.text === 'string') pool[g.kind].push(g.text); });
      if (GAGE_KINDS.some((k) => pool[k].length)) return pool;
    }
    return T.gages;
  }

  // À l'ouverture de « كلمة السرّ » (avec Internet) : la liste à jour, en arrière-plan
  function refreshGages() {
    const api = typeof Data !== 'undefined' ? Data.api : null;
    if (!api || gagesLoading || typeof fetch !== 'function') return;
    const headers = { apikey: api.key };
    if (api.key.startsWith('eyJ')) headers.Authorization = `Bearer ${api.key}`;
    gagesLoading = fetch(`${api.base}/rest/v1/kelma_gages?select=kind,text&active=is.true&order=sort.asc,id.asc`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => {
        if (!Array.isArray(rows)) return; // table absente : on garde ce qu'on a
        const list = rows
          .filter((g) => g && GAGE_KINDS.includes(g.kind) && typeof g.text === 'string' && g.text.trim())
          .map((g) => ({ kind: g.kind, text: g.text.replace(/\s+/g, ' ').trim().slice(0, 160) }));
        store.set(GAGES_KEY, { at: Date.now(), list });
      })
      .catch(() => { /* hors ligne : dernière liste reçue */ })
      .finally(() => { gagesLoading = null; });
  }

  function drawGages() {
    const pool = gagePool();
    const recent = new Set(store.get('kelma.gagesRecent', []));
    const picks = GAGE_KINDS.map((k) => {
      const list = pool[k] || [];
      const fresh = list.filter((g) => !recent.has(g));
      return list.length ? Core.pickRandom(fresh.length ? fresh : list) : null;
    }).filter(Boolean);
    store.set('kelma.gagesRecent', [...store.get('kelma.gagesRecent', []).filter((g) => !picks.includes(g)), ...picks]
      .slice(-GAGE_RECENT));
    return shuffle(picks);
  }

  // loser : index de l'équipe perdante ; null = égalité acceptée (les 2 équipes)
  function showGage(loser) {
    const box = $('.ke-gage', el.end);
    const list = $('.ke-gage-list', box);
    const go = $('.ke-gage-go', box);
    state.gageLoser = loser;
    box.dataset.team = loser === null ? '' : String(loser + 1);
    $('.ke-gage-title', box).textContent = loser === null ? T.gageTitleTie : T.gageTitle(teamName(loser));
    $('.ke-gage-again', box).textContent = T.gageAgain;
    go.hidden = true;
    list.innerHTML = '';
    drawGages().forEach((g) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ke-gage-opt';
      b.textContent = g;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.addEventListener('click', () => {
        $$('.ke-gage-opt', list).forEach((x) => {
          x.setAttribute('aria-checked', String(x === b));
          x.classList.toggle('dim', x !== b);
        });
        go.textContent = state.gageLoser === null ? T.gageGoTie : T.gageGo(teamName(state.gageLoser));
        go.hidden = false;
        Core.restartAnim(b, 'pop');
        Sound.play('special');
      });
      list.appendChild(b);
    });
    box.hidden = false;
  }

  function hideGage() {
    $('.ke-gage', el.end).hidden = true;
  }

  // ⚡ Égalité : une manche en or de 30 s par équipe (on peut la rejouer si l'égalité persiste)
  function playGolden() {
    if (!state || state.phase !== 'end') return;
    state.step = state.turns.length;
    addRound(true);
    Core.keepAwake();
    openReady();
  }

  function acceptTie() {
    if (!state || state.phase !== 'end') return;
    $('.ke-golden', el.end).hidden = true;
    $('.ke-accept', el.end).hidden = true;
    $('.ke-sub', el.end).textContent = T.tieNote;
    showGage(null); // égalité acceptée : les 2 équipes prennent un gage
    Sound.play('pick');
  }

  function stop() {
    clearInterval(tick);
    tick = null;
    if (state && state.phase !== 'end') Core.releaseWake();
    state = null;
  }

  async function quit() {
    const playing = state && ['ready', 'play', 'recap'].includes(state.phase);
    if (playing && !(await Core.ask(L.quit))) return;
    stop();
    App.home();
  }

  // Fenêtre « تحبّ تخرج؟ » ouverte pendant un tour : le chrono s'arrête, puis repart d'où il était
  Core.pausable({
    pause() {
      if (!state || state.phase !== 'play' || !tick) return;
      state.pausedLeft = Math.max(0, state.endAt - Date.now());
      clearInterval(tick);
      tick = null;
    },
    resume() {
      if (!state || state.phase !== 'play' || state.pausedLeft == null) return;
      state.endAt = Date.now() + state.pausedLeft;
      state.pausedLeft = null;
      tick = setInterval(updateClock, 200);
    },
  });

  /* ---------- Branchements ---------- */
  $('#kelma-entry-title').textContent = `${T.title}`;
  $('#kelma-entry-sub').textContent = T.entry;
  $('#kelma-entry-tag').textContent = T.entryTag || '';
  el.entry.addEventListener('click', () => { Sound.unlock(); Sound.play('pick'); open(); });
  el.form.addEventListener('submit', start);
  el.quit.addEventListener('click', quit);
  el.ok.textContent = T.found;
  el.skip.textContent = T.skip;
  el.ok.addEventListener('click', foundWord);
  el.skip.addEventListener('click', passWord);
  el.card.addEventListener('contextmenu', (e) => e.preventDefault());
  $('.kr-go', el.ready).addEventListener('click', startTurn);
  $('.kq-next', el.recap).addEventListener('click', afterRecap);
  $('.ke-golden', el.end).addEventListener('click', playGolden);
  $('.ke-accept', el.end).addEventListener('click', acceptTie);
  $('.ke-gage-again', el.end).addEventListener('click', () => {
    if (!state || state.phase !== 'end') return;
    showGage(state.gageLoser);
    Sound.play('swap');
  });
  $('.ke-replay', el.end).addEventListener('click', open);
  $('.ke-menu', el.end).addEventListener('click', () => { stop(); App.home(); });

  return { open, stop };
})();

