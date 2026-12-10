/**
 * Rubrique « 🔐 كلمة السرّ » — le principe du jeu télévisé « Mot de passe », à la tunisienne.
 *
 *  - 2 équipes (ملمّح + لقّاي). Les 2 ملمّحين partagent le téléphone : le mot ne s'affiche QUE pendant qu'on
 *    garde le doigt sur la carte (« شدّ باش تشوف ») → les لقّايين en face ne le voient jamais.
 *  - Chaque mot vaut 5 points au départ ; à chaque tentative ratée, il perd 1 point et la main passe à l'autre
 *    équipe (comme dans l'émission). À 0 : personne ne marque. Équipe qui commence : alternée à chaque mot.
 *  - Cartes 🌶️ (2 par partie) : points ×2.
 *  - Finale « الشبكة » : l'équipe en tête a 60 s pour faire deviner 8 mots (indices libres d'un mot) ; chaque mot
 *    allume une case de la grille en zellige (+2), la grille complète rapporte +10.
 *  - Les mots récemment joués sont évités d'une partie à l'autre.
 */
const Kelma = (() => {
  'use strict';

  const { $, $$, store, shuffle } = Core;
  const T = L.kelma;
  const START_POT = 5;
  const FINAL_WORDS = 8;
  const FINAL_TIME = 60;
  const LENGTHS = [8, 12];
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
    play: $('#kelma-play'),
    turn: $('#kelma-turn'),
    card: $('#kelma-card'),
    pot: $('#kelma-pot'),
    ok: $('#kelma-ok'),
    no: $('#kelma-no'),
    skip: $('#kelma-skip'),
    result: $('#kelma-result'),
    final: $('#kelma-final'),
    end: $('#kelma-end'),
  };

  let state = null;
  let tick = null; // minuterie de la finale

  /* ---------- Utilitaires ---------- */
  const pts = (n) => T.pot(n);
  const teamName = (i) => state.teams[i].name;

  function show(view) {
    el.views.forEach((v) => v.classList.toggle('active', v === view));
    window.scrollTo(0, 0);
  }

  function allCats() { return KELMA_WORDS.map((c) => c.id); }

  // Pioche de mots : catégories choisies, mots récents évités (sauf s'il n'en reste pas assez)
  function drawWords(cats, n) {
    const recent = new Set(store.get('kelma.recent', []));
    const pool = [];
    KELMA_WORDS.filter((c) => cats.includes(c.id))
      .forEach((c) => c.words.forEach((w) => pool.push({ word: w, cat: c })));
    const fresh = shuffle(pool.filter((p) => !recent.has(p.word)));
    const old = shuffle(pool.filter((p) => recent.has(p.word)));
    return [...fresh, ...old].slice(0, n);
  }

  function remember(words) {
    const recent = store.get('kelma.recent', []).filter((w) => !words.includes(w));
    store.set('kelma.recent', [...recent, ...words].slice(-RECENT_MAX));
  }

  function renderScores(root) {
    $$('.kscore', root).forEach((node, i) => {
      $('.kname', node).textContent = `${i === 0 ? '🌼' : '🫒'} ${teamName(i)}`;
      $('.kpts', node).textContent = state.teams[i].score;
      node.classList.toggle('active', state.phase === 'play' && state.turn === i);
    });
  }

  /* ---------- Réglages ---------- */
  function renderSetup() {
    el.head.textContent = `🔐 ${T.title}`;
    el.sub.textContent = '';
    $('#kelma-title').textContent = T.title;
    $('#kelma-lead').textContent = T.lead;
    $('#kelma-rules').innerHTML = T.rules.map((r) => `<li>${r}</li>`).join('');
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
      b.textContent = `${c.emoji} ${c.name}`;
      b.setAttribute('aria-pressed', String(chosen.includes(c.id)));
      b.addEventListener('click', () => {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        syncAll();
        Sound.play('pick');
      });
      el.cats.appendChild(b);
    });
    syncAll();

    $('#kelma-len-label').textContent = T.length;
    const len = LENGTHS.includes(store.get('kelma.len', 8)) ? store.get('kelma.len', 8) : 8;
    el.len.innerHTML = '';
    LENGTHS.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.len = String(n);
      b.textContent = T.words(n);
      b.setAttribute('aria-pressed', String(n === len));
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
    Core.showScreen('screen-kelma');
    show(el.setup);
  }

  function start(e) {
    if (e) e.preventDefault();
    const picked = $$('.kcat[data-cat]', el.cats).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.cat);
    const cats = picked.length ? picked : allCats(); // rien de coché = tous les sujets
    const lenBtn = $$('button', el.len).find((b) => b.getAttribute('aria-pressed') === 'true');
    const len = lenBtn ? Number(lenBtn.dataset.len) : 8;
    const typed = [el.t1.value.trim(), el.t2.value.trim()];
    const names = [typed[0] || T.team1, typed[1] || T.team2];
    const words = drawWords(cats, len + FINAL_WORDS + 10); // + mots de rechange (« بدّل ») et de la finale
    if (words.length < len + FINAL_WORDS) { Core.toast(T.needMore); return; }
    store.set('kelma.teams', typed);
    store.set('kelma.cats', picked);
    store.set('kelma.len', len);

    const hot = new Set(shuffle([...Array(len).keys()]).slice(0, 2));
    state = {
      phase: 'play',
      teams: names.map((name) => ({ name, score: 0 })),
      cats,
      deck: words.slice(0, len),
      spare: words.slice(len),
      hot,
      len,
      idx: 0,
      pot: START_POT,
      turn: 0,
      used: [],
    };
    Sound.unlock();
    Core.keepAwake();
    newWord();
    show(el.play);
  }

  /* ---------- Manche : un mot ---------- */
  function current() { return state.deck[state.idx]; }

  function newWord() {
    state.pot = START_POT;
    state.turn = state.idx % 2; // l'équipe qui commence change à chaque mot
    state.phase = 'play';
    const w = current();
    const hot = state.hot.has(state.idx);
    $('.kc-cat', el.card).textContent = `${w.cat.emoji} ${w.cat.name}`;
    const hotTag = $('.kc-hot', el.card);
    hotTag.textContent = T.hot;
    hotTag.hidden = !hot;
    $('.kc-word', el.card).textContent = w.word;
    $('.kc-hold', el.card).textContent = `👆 ${T.hold}`;
    $('.kc-hold-sub', el.card).textContent = T.holdSub;
    el.card.classList.toggle('hot', hot);
    el.card.classList.remove('peek');
    Core.restartAnim(el.card, 'deal');
    el.result.hidden = true;
    el.ok.disabled = false;
    el.no.disabled = false;
    el.skip.hidden = false;
    renderTurn();
    Sound.play('flip');
  }

  function renderTurn() {
    el.sub.textContent = T.round(state.idx + 1, state.len);
    el.turn.textContent = T.turn(teamName(state.turn));
    el.play.dataset.turn = String(state.turn + 1);
    const mult = state.hot.has(state.idx) ? 2 : 1;
    el.pot.innerHTML = '';
    for (let i = 0; i < START_POT; i += 1) {
      const pip = document.createElement('i');
      pip.className = i < state.pot ? 'on' : '';
      el.pot.appendChild(pip);
    }
    const label = document.createElement('b');
    label.textContent = `🪙 ${pts(state.pot * mult)}`;
    el.pot.appendChild(label);
    renderScores(el.play);
  }

  function found() {
    if (state.phase !== 'play') return;
    const gain = state.pot * (state.hot.has(state.idx) ? 2 : 1);
    state.teams[state.turn].score += gain;
    Sound.play('correct');
    Core.vibrate(40);
    endWord(T.win(teamName(state.turn), gain), true);
  }

  function missed() {
    if (state.phase !== 'play') return;
    state.pot -= 1;
    Sound.play('wrong');
    Core.vibrate([30, 40, 30]);
    if (state.pot <= 0) { endWord(T.lost, false); return; }
    state.turn = 1 - state.turn;
    Core.restartAnim(el.turn, 'pulse');
    renderTurn();
  }

  function skipWord() {
    if (state.phase !== 'play' || !state.spare.length) return;
    state.deck[state.idx] = state.spare.shift();
    newWord();
  }

  function endWord(title, win) {
    state.phase = 'result';
    state.used.push(current().word);
    el.card.classList.add('peek'); // tout le monde peut voir le mot maintenant
    el.ok.disabled = true;
    el.no.disabled = true;
    el.skip.hidden = true;
    renderScores(el.play);
    $('.kr-title', el.result).textContent = title;
    $('.kr-was', el.result).textContent = T.wordWas;
    $('.kr-word', el.result).textContent = current().word;
    const last = state.idx + 1 >= state.len;
    $('.kr-next', el.result).textContent = last ? T.toFinal : T.next;
    el.result.hidden = false;
    el.result.classList.toggle('win', win);
    Core.restartAnim(el.result, 'pop-in');
  }

  function nextWord() {
    if (state.phase !== 'result') return;
    state.idx += 1;
    if (state.idx >= state.len) { openFinal(); return; }
    newWord();
  }

  /* ---------- Finale : الشبكة ---------- */
  function openFinal() {
    const [a, b] = state.teams;
    const leader = a.score === b.score ? (Math.random() < 0.5 ? 0 : 1) : (a.score > b.score ? 0 : 1);
    state.phase = 'final-intro';
    state.final = {
      team: leader,
      queue: state.spare.slice(0, FINAL_WORDS),
      found: 0,
      left: FINAL_TIME,
    };
    el.sub.textContent = T.finalTitle;
    const root = el.final;
    root.classList.remove('running');
    $('.kf-title', root).textContent = T.finalTitle;
    $('.kf-lead', root).textContent = T.finalLead(teamName(leader));
    $('.kf-bonus', root).textContent = T.finalBonus;
    $('.kf-go', root).textContent = T.finalGo;
    $('.kf-skip', root).textContent = T.finalSkip;
    $('.kf-ok', root).textContent = T.finalFound;
    $('.kf-pass', root).textContent = T.finalPass;
    const grid = $('.kf-grid', root);
    grid.innerHTML = '';
    for (let i = 0; i < FINAL_WORDS; i += 1) {
      const cell = document.createElement('span');
      cell.className = 'kf-cell';
      cell.textContent = '🔒';
      grid.appendChild(cell);
    }
    show(root);
  }

  function startFinal() {
    if (state.phase !== 'final-intro') return;
    state.phase = 'final';
    el.final.classList.add('running');
    renderFinalWord();
    updateClock();
    Sound.play('special');
    tick = setInterval(() => {
      state.final.left -= 1;
      updateClock();
      if (state.final.left <= 5 && state.final.left > 0) Sound.play('tick');
      if (state.final.left <= 0) finishFinal();
    }, 1000);
  }

  function updateClock() {
    const f = state.final;
    $('.kf-time', el.final).textContent = `⏱️ ${f.left}`;
    $('.kf-bar', el.final).style.width = `${(f.left / FINAL_TIME) * 100}%`;
    el.final.classList.toggle('hurry', f.left <= 10);
  }

  function renderFinalWord() {
    const w = state.final.queue[0];
    const box = $('.kf-word', el.final);
    box.textContent = w ? `${w.cat.emoji} ${w.word}` : '';
    Core.restartAnim(box, 'deal');
  }

  function finalFound() {
    if (state.phase !== 'final') return;
    const f = state.final;
    const w = f.queue.shift();
    const cell = $$('.kf-cell', el.final)[f.found];
    if (cell) {
      cell.textContent = w.word;
      cell.classList.add('on');
    }
    f.found += 1;
    state.used.push(w.word);
    Sound.play('correct');
    Core.vibrate(30);
    if (f.found >= FINAL_WORDS) { finishFinal(); return; }
    renderFinalWord();
  }

  function finalPass() {
    if (state.phase !== 'final') return;
    const q = state.final.queue;
    q.push(q.shift()); // le mot repasse en fin de file, comme dans l'émission
    Sound.play('swap');
    renderFinalWord();
  }

  function finishFinal() {
    if (state.phase !== 'final') return;
    clearInterval(tick);
    tick = null;
    const f = state.final;
    const bonus = f.found * 2 + (f.found >= FINAL_WORDS ? 10 : 0);
    state.teams[f.team].score += bonus;
    state.finalNote = f.found >= FINAL_WORDS ? T.finalFull : T.finalScore(f.found);
    finish();
  }

  /* ---------- Fin ---------- */
  function finish() {
    state.phase = 'end';
    clearInterval(tick);
    tick = null;
    Core.releaseWake();
    remember(state.used);
    const [a, b] = state.teams;
    const root = el.end;
    $('.ke-title', root).textContent = a.score === b.score ? T.endTie : T.endTitle(a.score > b.score ? a.name : b.name);
    $('.ke-sub', root).textContent = state.finalNote || '';
    $('.ke-replay', root).textContent = T.replay;
    $('.ke-menu', root).textContent = T.menu;
    renderScores(root);
    el.sub.textContent = '';
    show(root);
    Sound.play(a.score === b.score ? 'tie' : 'win');
    if (a.score !== b.score) Core.launchConfetti();
  }

  function stop() {
    clearInterval(tick);
    tick = null;
    if (state && state.phase !== 'end') Core.releaseWake();
    state = null;
  }

  function quit() {
    const playing = state && ['play', 'result', 'final-intro', 'final'].includes(state.phase);
    if (playing && !confirm(L.confirmQuit)) return;
    stop();
    App.home();
  }

  /* ---------- « شدّ باش تشوف » : le mot n'apparaît que pendant l'appui ---------- */
  const peekOn = (e) => {
    if (!state || state.phase !== 'play') return;
    if (e && e.cancelable) e.preventDefault();
    el.card.classList.add('peek');
  };
  const peekOff = () => {
    if (!state || state.phase !== 'play') return;
    el.card.classList.remove('peek');
  };
  el.card.addEventListener('pointerdown', peekOn);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((ev) => el.card.addEventListener(ev, peekOff));
  el.card.addEventListener('contextmenu', (e) => e.preventDefault());
  el.card.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') peekOn(e); });
  el.card.addEventListener('keyup', peekOff);

  /* ---------- Branchements ---------- */
  $('#kelma-entry-title').textContent = `${T.title}`;
  $('#kelma-entry-sub').textContent = T.entry;
  $('#kelma-entry-tag').textContent = T.entryTag;
  el.entry.addEventListener('click', () => { Sound.unlock(); Sound.play('pick'); open(); });
  el.form.addEventListener('submit', start);
  el.quit.addEventListener('click', quit);
  el.ok.textContent = T.found;
  el.no.textContent = T.missed;
  el.skip.textContent = T.skip;
  el.ok.addEventListener('click', found);
  el.no.addEventListener('click', missed);
  el.skip.addEventListener('click', skipWord);
  $('.kr-next', el.result).addEventListener('click', nextWord);
  $('.kf-go', el.final).addEventListener('click', startFinal);
  $('.kf-skip', el.final).addEventListener('click', () => {
    if (!state || state.phase !== 'final-intro') return;
    state.finalNote = '';
    finish();
  });
  $('.kf-ok', el.final).addEventListener('click', finalFound);
  $('.kf-pass', el.final).addEventListener('click', finalPass);
  $('.ke-replay', el.end).addEventListener('click', open);
  $('.ke-menu', el.end).addEventListener('click', () => { stop(); App.home(); });

  return { open, stop };
})();



