/**
 * Mode « وجه لوجه » — écran partagé, joueurs face à face.
 * Le répondeur choisit une carte et voit uniquement les choix (cliquables),
 * le questionneur voit la question + les choix (non cliquables) et lit à voix haute.
 * Niveau صعيب : pas de choix ; le répondeur répond à voix haute et le questionneur,
 * qui voit la bonne réponse, est l'arbitre (⚖️ ✅ / ❌).
 */
const Duel = (() => {
  'use strict';

  const { $, $$ } = Core;
  const CARD_COUNT = 10;
  const PICK_DELAY = 500;
  const FLIP_DELAY = 300;
  const SPECIAL_DELAY = 420;
  const ANSWER_UNLOCK = 1100;

  const el = {
    timerTrack: $('#duel-timer-track'),
    timerBar: $('#duel-timer-bar'),
    quitBtn: $('#duel-quit'),
    tpl: $('#zone-tpl'),
  };

  // zones[0] = joueur 1 en bas ; zones[1] = joueur 2 en haut (tourné à 180°)
  const zones = [$('#zone-p1'), $('#zone-p2')].map((host) => {
    host.appendChild(el.tpl.content.cloneNode(true));
    return {
      host,
      name: $('.name', host),
      role: $('.role', host),
      scoreMe: $('.score-me', host),
      scoreOpp: $('.score-opp', host),
      boardSlot: $('.view-board', host),
      waitText: $('.wait-text', host),
      qcard: $('.qcard', host),
      num: $('.qcard .num', host),
      category: $('.category', host),
      hint: $('.hint', host),
      qText: $('.q-text', host),
      choices: $('.choices', host),
      judgeAnswer: $('.judge-answer', host),
      peek: $('.judge-peek', host),
      peekTimer: 0,
      judge: $('.judge', host),
      judgeYes: $('.judge-yes', host),
      judgeNo: $('.judge-no', host),
      listen: $('.listen', host),
      say: $('.say', host),
      figures: $$('.q-figure', host),
      answers: $('.answers', host),
      timers: $$('.q-timer', host),
      banners: $$('.special-banner', host),
      feedback: $('.feedback', host),
      fact: $('.fact', host),
      next: $('.next', host),
      endEmoji: $('.end-emoji', host),
      endTitle: $('.end-title', host),
      endScore: $('.end-score', host),
      endActions: $('.end-actions', host),
      replay: $('.replay', host),
      menu: $('.menu', host),
    };
  });

  // Plateau unique, déplacé dans la moitié du répondeur à chaque tour
  const board = document.createElement('div');
  board.className = 'board board-duel';

  const state = {
    topic: null,
    players: [],      // [{ name, score, streak }] — 0 = bas, 1 = haut
    current: 0,       // index du RÉPONDEUR
    cards: [],
    activeCard: null,
    phase: 'idle',    // idle | pick | picking | question | result | end
    level: 'medium',  // easy | medium | hard
    timeLimit: 30,
    tb: null,         // départage (égalité) : { q, turn, pending, picks } — null hors départage
    tbIds: [],        // questions déjà posées au départage (pas de doublon dans la même partie)
  };
  const isOral = () => state.level === 'hard';

  const timer = Core.createTimer({
    onTick(ratio, sec) {
      const low = ratio < 0.3;
      el.timerBar.style.width = `${ratio * 100}%`;
      el.timerBar.classList.toggle('low', low);
      zones.forEach((z) => z.timers.forEach((t) => {
        t.textContent = L.timer(sec);
        t.classList.toggle('low', low);
      }));
    },
    onEnd: () => {
      if (state.phase === 'tiebreak') tbValidate(state.tb.pending === null ? -1 : state.tb.pending);
      else if (isOral()) verdict(false, true);
      else answer(-1);
    },
  });

  /* ---------- Affichage ---------- */
  const setView = (i, view) => { zones[i].host.dataset.view = view; };

  function updateHeads() {
    const tie = state.phase !== 'end' && !!state.tb;
    zones.forEach((z, i) => {
      const me = state.players[i];
      const opp = state.players[1 - i];
      const answering = tie ? i === state.tb.turn : i === state.current && state.phase !== 'end';

      z.name.textContent = me.name;
      const roleText = state.phase === 'end'
        ? L.duel.roleEnd
        : tie ? L.tie.role
        : answering ? L.duel.roleAnswer : isOral() ? L.judge.role : L.duel.roleAsk;
      if (z.role.textContent !== roleText) {
        z.role.textContent = roleText;
        Core.restartAnim(z.role, 'pulse');
      }
      z.host.classList.toggle('is-answer', answering);

      if (z.scoreMe.textContent !== String(me.score)) {
        z.scoreMe.textContent = me.score;
        Core.restartAnim(z.scoreMe, 'bump');
      }
      z.scoreOpp.textContent = L.duel.oppScore(opp.name, opp.score);
    });
  }

  function setBanners(text = '', cls = '') {
    zones.forEach((z) => z.banners.forEach((b) => {
      b.textContent = text;
      b.className = `special-banner ${cls}`.trim();
    }));
  }

  // ⚖️ صعيب : réponse masquée ; un toucher la montre quelques secondes à l'arbitre seulement
  const PEEK_TIME = 4000;
  function hidePeek(z) {
    clearTimeout(z.peekTimer);
    z.peek.classList.remove('show');
  }
  function togglePeek(z) {
    if (z.peek.classList.contains('show')) {
      hidePeek(z);
      return;
    }
    z.peek.classList.add('show');
    clearTimeout(z.peekTimer);
    z.peekTimer = setTimeout(() => hidePeek(z), PEEK_TIME);
  }

  function clearResult() {
    zones.forEach((z) => {
      z.feedback.textContent = '';
      z.feedback.className = 'feedback';
      z.fact.textContent = '';
      z.next.hidden = true;
      z.judge.hidden = true;
      z.judgeAnswer.textContent = '';
      z.peek.hidden = true;
      hidePeek(z);
      z.say.hidden = true;
    });
  }

  function resetTimerDisplay(seconds = state.timeLimit) {
    const hasTimer = seconds > 0;
    el.timerTrack.classList.toggle('off', !hasTimer);
    el.timerBar.style.width = '100%';
    el.timerBar.classList.remove('low');
    zones.forEach((z) => z.timers.forEach((t) => {
      t.textContent = hasTimer ? L.timer(seconds) : '';
      t.classList.remove('low');
    }));
  }

  /* ---------- Déroulement ---------- */
  function start({ topic, names, timeLimit, level = 'medium' }) {
    state.topic = topic;
    state.level = Core.levelFor(topic, Core.isLevel(level) ? level : 'medium'); // « كمّل المثل » : toujours صعيب
    state.timeLimit = Core.timeFor(state.level, timeLimit);
    state.players = names.map((name) => ({ name, score: 0, streak: 0 }));
    newGame();
  }

  function newGame() {
    Core.clearLater();
    Core.clearConfetti();
    timer.stop();
    state.players.forEach((p) => { p.score = 0; p.streak = 0; });
    state.tb = null;
    state.tbIds = [];
    zones.forEach((z) => { z.scoreMe.textContent = '0'; });
    const questions = Core.draw(state.topic, CARD_COUNT, { level: state.level });
    state.cards = Core.createCards(questions, Core.randomLayout(questions.length));
    state.current = Math.random() < 0.5 ? 0 : 1;

    Core.renderBoard(board, state.cards, pickCard, { showTopic: !!state.topic.mix });
    Core.showScreen('screen-duel');
    Core.keepAwake();
    enterPickPhase();
  }

  function stop() {
    timer.stop();
    state.phase = 'idle';
  }

  // Phase 1 : le répondeur choisit une carte, le questionneur attend
  function enterPickPhase() {
    state.phase = 'pick';
    state.activeCard = null;
    const a = state.current;
    const q = 1 - a;

    zones[a].boardSlot.appendChild(board);
    setView(a, 'board');
    zones[q].waitText.textContent = L.duel.choosing(state.players[a].name);
    setView(q, 'wait');

    // Vide les contenus du tour précédent (vues masquées)
    zones.forEach((z) => {
      z.qText.textContent = '';
      z.choices.innerHTML = '';
      z.answers.innerHTML = '';
    });

    setBanners();
    clearResult();
    resetTimerDisplay();
    updateHeads();
  }

  function pickCard(card) {
    if (state.phase !== 'pick' || card.played) return;
    state.phase = 'picking';
    state.activeCard = card;
    card.el.classList.add('picked');
    Core.markSeen(card.q);
    Sound.play('pick');
    Core.vibrate(15);
    Core.later(() => showQuestion(card), PICK_DELAY);
  }

  // Phase 2 : question chez le questionneur, choix cliquables chez le répondeur
  function showQuestion(card) {
    state.phase = 'question';
    const { q } = card;
    const a = state.current;
    const qz = zones[1 - a];
    const az = zones[a];
    const shown = isOral() ? [] : Core.choicesFor(q, state.level);

    qz.num.textContent = card.index + 1;
    qz.category.textContent = L.category(q, Core.isNew(q));
    qz.hint.textContent = isOral() ? L.duel.hintOral : L.duel.hint;
    qz.qText.textContent = q.question;
    qz.choices.innerHTML = '';
    shown.forEach((i, pos) => qz.choices.appendChild(Core.makeOption('li', i, q.answers[i], pos)));
    // ⚖️ صعيب : l'arbitre peut voir la bonne réponse, mais elle reste cachée tant qu'il ne touche pas « 👁️ »
    qz.judgeAnswer.textContent = isOral() ? L.judge.answer(q.answers[q.correct]) : '';
    qz.peek.hidden = !isOral();
    hidePeek(qz);
    qz.judge.hidden = !isOral();
    [qz.judgeYes, qz.judgeNo].forEach((b) => { b.disabled = true; });
    qz.qcard.classList.toggle('hot', card.special === 'hot');
    qz.qcard.classList.remove('flipped');
    setView(1 - a, 'ask');

    // Le répondeur voit la photo (questions « 📍 ») et les choix, ou la consigne orale
    zones.forEach((z) => z.figures.forEach((f) => Core.fillFigure(f, q)));
    az.listen.textContent = isOral() ? L.judge.listen(state.players[1 - a].name) : L.duel.listening(state.players[1 - a].name);
    az.say.textContent = L.judge.say;
    az.say.hidden = !isOral();
    az.answers.innerHTML = '';
    az.answers.classList.add('locked');
    shown.forEach((i, pos) => {
      const b = Core.makeOption('button', i, q.answers[i], pos);
      b.disabled = true;
      b.addEventListener('click', () => answer(i));
      az.answers.appendChild(b);
    });
    setView(a, 'answer');

    setBanners();
    const seconds = Core.secondsFor(q, state.timeLimit); // énigme « للفهايمية » : sans minuteur
    resetTimerDisplay(seconds);

    Core.later(() => {
      qz.qcard.classList.add('flipped');
      Sound.play('flip');
    }, FLIP_DELAY);

    if (card.special) {
      Core.later(() => {
        setBanners(L.special.short[card.special], card.special);
        Sound.play('special');
        if (card.special === 'hot') Core.pepperBurst(); // 🌶️ surprise : elle était cachée parmi les autres
      }, FLIP_DELAY + SPECIAL_DELAY);
    }

    Core.later(() => {
      az.answers.classList.remove('locked');
      $$('.opt', az.answers).forEach((b) => { b.disabled = false; });
      [qz.judgeYes, qz.judgeNo].forEach((b) => { b.disabled = false; });
      timer.start(seconds);
    }, ANSWER_UNLOCK);
  }

  // ساهل / متوسّط : le répondeur touche un choix
  function answer(choice) {
    if (state.phase !== 'question' || isOral()) return;
    const card = state.activeCard;
    const { q } = card;
    const a = state.current;
    const lists = [zones[1 - a].choices, zones[a].answers];
    const isCorrect = choice === q.correct;
    const timedOut = choice === -1;
    const nodes = (list) => [...list.children];
    const indexOf = (node) => Number(node.dataset.i);

    if (!isCorrect && !timedOut && secondChance(card)) {
      lists.forEach((list) => nodes(list).filter((n) => indexOf(n) === choice).forEach((n) => {
        n.classList.add('wrong');
        if (n.tagName === 'BUTTON') n.disabled = true;
      }));
      return;
    }

    lists.forEach((list) => nodes(list).forEach((n) => {
      const i = indexOf(n);
      if (n.tagName === 'BUTTON') n.disabled = true;
      if (i === q.correct) n.classList.add('correct');
      else if (i === choice) n.classList.add('wrong');
      else if (!n.classList.contains('wrong')) n.classList.add('dim');
    }));
    resolve(isCorrect, timedOut);
  }

  // صعيب : l'arbitre (questionneur) tranche — ok = ✅, timedOut = temps écoulé
  function verdict(ok, timedOut = false) {
    if (state.phase !== 'question' || !isOral()) return;
    const card = state.activeCard;
    if (!ok && !timedOut && secondChance(card)) return;
    const qz = zones[1 - state.current];
    qz.judge.hidden = true;
    qz.peek.hidden = true; // la réponse est annoncée à tous dans le résultat
    hidePeek(qz);
    resolve(ok, timedOut);
  }

  // 🧿 Khamsa : la 1ʳᵉ erreur est pardonnée, le minuteur continue
  function secondChance(card) {
    if (card.special !== 'khamsa' || card.chanceUsed) return false;
    card.chanceUsed = true;
    const az = zones[state.current];
    const qz = zones[1 - state.current];
    az.feedback.textContent = L.special.khamsaSave;
    qz.feedback.textContent = L.special.khamsaOpp(state.players[state.current].name);
    [az, qz].forEach((z) => { z.feedback.className = 'feedback lucky'; });
    Sound.play('special');
    Core.vibrate([30, 40, 30]);
    return true;
  }

  function resolve(isCorrect, timedOut) {
    state.phase = 'result';
    timer.stop();
    const card = state.activeCard;
    const { q } = card;
    const a = state.current;
    const az = zones[a];
    const qz = zones[1 - a];
    const answerer = state.players[a];

    if (isCorrect) {
      const points = Core.pointsFor(card, state.level);
      answerer.score += points;
      answerer.streak += 1;
      az.feedback.textContent = Core.praise(points, answerer.streak);
      qz.feedback.textContent = L.duel.found(answerer.name, points);
      Sound.play('correct');
      Core.vibrate(40);
    } else {
      answerer.streak = 0;
      az.feedback.textContent = timedOut ? L.timeUp : isOral() ? L.typed.answer(q.answers[q.correct]) : L.wrong;
      qz.feedback.textContent = timedOut ? L.duel.noAnswer(answerer.name) : L.duel.missed(answerer.name);
      Sound.play(timedOut ? 'timeout' : 'wrong');
      Core.vibrate([60, 40, 60]);
    }
    [az, qz].forEach((z) => { z.feedback.className = `feedback ${isCorrect ? 'ok' : 'ko'}`; });
    // Place libérée pour le bouton « كمّل » ; l'anecdote va au questionneur, qui la lit à voix haute
    setBanners();
    az.say.hidden = true;
    az.figures.forEach((f) => { f.hidden = true; }); // place pour le résultat et « كمّل »
    qz.fact.textContent = q.fact ? L.fact(q.fact) : '';

    card.played = true;
    card.correct = isCorrect;
    card.by = a;
    Data.recordAnswer(q, state.level, isCorrect); // 📊 taux de réussite (anonyme, page admin)

    updateHeads();
    az.next.hidden = false;
  }

  // Phase 3 : tour suivant, rôles inversés
  function finishTurn() {
    if (state.phase !== 'result') return;
    const card = state.activeCard;
    Core.markCard(card, card.correct ? '✓' : '✗', state.players[card.by].name,
      [`by-p${card.by + 1}`, card.correct ? 'is-correct' : 'is-wrong']);
    clearResult();

    if (state.cards.every((c) => c.played)) {
      endGame();
      return;
    }
    state.current = 1 - state.current;
    enterPickPhase();
    Sound.play('swap');
  }

  function endGame() {
    const [p1, p2] = state.players;
    // Égalité au score : question de départage (le jeu ne se termine qu'à son résultat)
    if (p1.score === p2.score && startTiebreak()) return;

    state.phase = 'end';
    timer.stop();
    setBanners();
    const tie = p1.score === p2.score;
    const winner = tie ? -1 : p1.score > p2.score ? 0 : 1;

    // Fin simple : « ربحت! » / « خسرت… » (ou égalité), puis نعاودو ou نخرجو — rien d'autre
    zones.forEach((z, i) => showFinal(z, tie ? 'tie' : i === winner ? 'win' : 'lose'));
    zones.forEach((z, i) => setView(i, 'end'));

    resetTimerDisplay();
    updateHeads();
    Sound.play(tie ? 'tie' : 'win');
    if (!tie) Core.launchConfetti();
  }

  /* ---------- Départage : égalité au score ---------- */
  // Une seule question pour les deux. Le téléphone passe de l'un à l'autre : chacun valide sans voir
  // la réponse de l'autre. Une seule bonne réponse = victoire ; sinon (deux justes ou deux faux) : autre question.
  function startTiebreak() {
    const used = new Set([...state.cards.map((c) => c.q.id), ...state.tbIds]);
    const pool = Core.draw(state.topic, CARD_COUNT, { level: state.level });
    const q = pool.find((x) => !used.has(x.id)) || pool[0];
    if (!q) return false;
    state.tbIds.push(q.id);
    Core.markSeen(q);
    // Celui qui répond en premier alterne d'une question à l'autre
    state.tb = { q, turn: (state.tbIds.length - 1) % 2, pending: null, picks: [null, null] };
    tbShow();
    return true;
  }

  // Le joueur qui a le téléphone voit la question et choisit ; l'autre attend sans voir
  function tbShow() {
    const { q, turn } = state.tb;
    const az = zones[turn];
    state.phase = 'tiebreak';
    state.tb.pending = null;
    clearResult();
    setBanners();
    const seconds = Core.secondsFor(q, state.timeLimit);
    resetTimerDisplay(seconds);
    zones.forEach((z) => z.figures.forEach((f) => Core.fillFigure(f, q)));

    setView(turn, 'answer');
    setView(1 - turn, 'wait');
    zones[1 - turn].waitText.textContent = L.tie.hidden(state.players[turn].name);
    az.listen.textContent = L.tie.listen;
    az.say.textContent = q.question;
    az.say.hidden = false;
    az.answers.innerHTML = '';
    q.answers.forEach((text, i) => {
      const b = Core.makeOption('button', i, text, i);
      b.addEventListener('click', () => tbSelect(i));
      az.answers.appendChild(b);
    });
    timer.start(seconds);
    updateHeads();
  }

  // Choix pas encore validé : on peut le changer tant qu'on n'a pas appuyé sur « نأكّد »
  function tbSelect(i) {
    const { tb } = state;
    if (state.phase !== 'tiebreak') return;
    tb.pending = i;
    const az = zones[tb.turn];
    $$('.opt', az.answers).forEach((b) => b.classList.toggle('picked', Number(b.dataset.i) === i));
    az.next.textContent = L.tie.validate;
    az.next.hidden = false;
    Sound.play('pick');
    Core.vibrate(15);
  }

  // Réponse validée (-1 = temps écoulé) : gardée en secret, rien n'est affiché
  function tbValidate(choice) {
    const { tb } = state;
    if (state.phase !== 'tiebreak') return;
    timer.stop();
    tb.picks[tb.turn] = choice;
    tb.pending = null;
    const other = 1 - tb.turn;
    if (tb.picks[other] === null) tbHandover(other);
    else tbResolve();
  }

  // Le téléphone passe au 2ᵉ joueur : son écran reste masqué tant qu'il n'a pas appuyé sur « أنا هو »
  function tbHandover(next) {
    const { tb } = state;
    const prev = 1 - next;
    tb.turn = next;
    state.phase = 'tbhand';
    setView(prev, 'wait');
    zones[prev].waitText.textContent = L.tie.passed(state.players[next].name);
    zones[prev].next.hidden = true;
    setView(next, 'wait');
    zones[next].waitText.textContent = L.tie.handover(state.players[next].name);
    zones[next].next.textContent = L.tie.ready;
    zones[next].next.hidden = false;
    resetTimerDisplay();
    Sound.play('swap');
    Core.vibrate(20);
    updateHeads();
  }

  // Les deux ont validé : on révèle tout d'un coup
  function tbResolve() {
    const { tb } = state;
    const { q } = tb;
    const ok = tb.picks.map((p) => p === q.correct);
    const final = ok[0] !== ok[1];
    const winner = ok[0] ? 0 : 1;
    const correctText = L.typed.answer(q.answers[q.correct]);
    state.phase = final ? 'end' : 'tbresult';
    timer.stop();
    resetTimerDisplay();
    zones.forEach((z, i) => {
      setView(i, 'end');
      if (final) { // départage gagné : même fin simple que la partie normale
        showFinal(z, i === winner ? 'win' : 'lose');
        z.next.hidden = true;
        return;
      }
      // Encore égalité : on montre la bonne réponse, puis « سؤال آخر »
      z.feedback.textContent = tb.picks[i] === -1 ? L.timeUp : ok[i] ? L.tie.right : L.tie.wrong;
      z.feedback.className = `feedback ${ok[i] ? 'ok' : 'ko'}`;
      z.fact.textContent = [correctText, q.fact ? L.fact(q.fact) : ''].filter(Boolean).join(' ');
      z.endEmoji.textContent = '🤝';
      z.endTitle.textContent = L.tie.again;
      z.endScore.textContent = L.tie.againSub;
      z.endActions.hidden = true;
      z.next.textContent = L.tie.nextQ;
      z.next.hidden = false;
    });
    updateHeads();
    Sound.play(final ? 'win' : 'tie');
    if (final) Core.launchConfetti();
  }

  // Écran de fin d'un joueur : grand emoji + « ربحت! » / « خسرت… » / « تعادل! » + نعاودو · نخرجو
  function showFinal(z, result) {
    z.feedback.textContent = '';
    z.feedback.className = 'feedback';
    z.fact.textContent = '';
    z.endEmoji.textContent = { win: '🏆', lose: '😅', tie: '🤝' }[result];
    z.endTitle.textContent = { win: L.duel.win, lose: L.duel.lose, tie: L.duel.tie }[result];
    z.endScore.textContent = '';
    z.endActions.hidden = false;
    z.next.hidden = true;
  }

  // « كمّل » : selon l'étape (validation, passage du téléphone, autre question, fin de tour…)
  function onNext(i) {
    const { tb } = state;
    if (state.phase === 'tbresult') startTiebreak();
    else if (state.phase === 'tiebreak' && tb && i === tb.turn && tb.pending !== null) tbValidate(tb.pending);
    else if (state.phase === 'tbhand' && tb && i === tb.turn) tbShow();
    else finishTurn();
  }

  /* ---------- Événements ---------- */
  zones.forEach((z, i) => {
    z.next.addEventListener('click', () => onNext(i));
    z.judgeYes.addEventListener('click', () => verdict(true));
    z.judgeNo.addEventListener('click', () => verdict(false));
    z.peek.addEventListener('click', () => togglePeek(z));
    z.replay.addEventListener('click', () => { Sound.unlock(); newGame(); });
    z.menu.addEventListener('click', () => App.home());
  });

  el.quitBtn.addEventListener('click', async () => {
    if (state.phase === 'end' || await Core.ask(L.quit)) App.home();
  });

  return { start, stop };
})();




