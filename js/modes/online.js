/**
 * 🌐 Multijoueur en ligne : 2 à 8 joueurs, chacun sur son téléphone, mêmes questions au même moment.
 *
 * Salle privée = canal Supabase Realtime « room:CODE » (code de 5 caractères), via js/realtime.js :
 *  - Presence : qui est dans la salle (pseudo + avatar du compte : un compte est obligatoire) ;
 *  - Broadcast : messages de la partie, reçus aussi par l'expéditeur (tout le monde suit le même chemin).
 *
 * Hôte = premier joueur de la liste « order » encore présent. Il règle la partie, tire les questions
 * (envoyées en entier : aucun souci si les téléphones n'ont pas le même catalogue), donne le départ de
 * chaque question et la clôt quand tout le monde a répondu ou que le temps est écoulé. S'il s'en va, le
 * suivant prend le relais tout seul : chaque téléphone connaît la partie et les réponses de tous.
 * Points : ceux du niveau (comme en solo), ×2 sur les cartes 🌶️. Rien n'est envoyé au classement.
 *
 * Messages (tous avec « from » = identifiant de l'expéditeur) :
 *   room  {v, epoch, order, phase, settings}   état de la salle (hôte, à chaque changement)
 *   full  {uid}                                 salle pleine : ce joueur doit partir
 *   start {gid, topic, level, dur, qs, hot, players}
 *   q     {gid, i}                              départ de la question i
 *   ans   {gid, i, ok, a, t}                    réponse d'un joueur (t = temps écoulé)
 *   rev   {gid, i, res, scores}                 correction de la question i
 *   end   {gid}  ·  lobby {}                    fin de partie · retour au salon (« طرح آخر »)
 */
const Online = (() => {
  'use strict';

  const { $, $$, store } = Core;
  const T = L.online;
  const MAX = 8;
  const COUNT = 10;
  const CODE_LEN = 5;
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O, 1/I/L : faciles à dicter
  const CODE_RE = new RegExp(`^[${ALPHABET}]{${CODE_LEN}}$`);
  const TIMES = [20, 30, 45];
  const LEVELS = ['easy', 'medium', 'hard'];
  const READY_MS = 3500;   // compte à rebours avant la 1ʳᵉ question
  const REVEAL_MS = 5000;  // correction affichée avant la question suivante
  const GRACE_MS = 1500;   // retard réseau toléré après la fin du temps
  const FIND_MS = 7000;    // pas de nouvelles de l'hôte → salle introuvable
  const CHECK_MS = 1500;   // création : le code est-il déjà pris ?
  const THINK_MIN = 60;    // énigmes « للفهايمية » : au moins 1 minute
  const PROTO = 1;

  const el = {
    entry: $('#online-btn'),
    head: $('#online-head'),
    sub: $('#online-sub'),
    quit: $('#online-quit'),
    views: $$('#screen-online .on-view'),
    menu: {
      create: $('#on-create'), form: $('#on-join-form'), code: $('#on-code'), join: $('#on-join'), error: $('#on-error'),
    },
    lobby: {
      code: $('#on-code-big'),
      share: $('#on-share'),
      playersLabel: $('#on-players-label'),
      players: $('#on-players'),
      settings: $('#on-settings'),
      topic: $('#on-topic'),
      levelBtns: $$('#on-level button'),
      time: $('#on-time'),
      summary: $('#on-summary'),
      start: $('#on-start'),
      wait: $('#on-wait'),
      invite: $('#on-invite'),
      inviteLabel: $('#on-invite-label'),
      inviteList: $('#on-invite-list'),
    },
    ready: { title: $('#on-ready-title'), sub: $('#on-ready-sub'), count: $('#on-ready-count') },
    play: {
      chip: $('#on-chip'),
      count: $('#on-count'),
      timer: $('#on-timer'),
      bar: $('#on-timer-bar'),
      special: $('#on-special'),
      figure: $('#on-figure'),
      question: $('#on-question'),
      answers: $('#on-answers'),
      typed: $('#on-typed'),
      input: $('#on-input'),
      submit: $('#on-submit'),
      hint: $('#on-hint'),
      feedback: $('#on-feedback'),
      reveal: $('#on-reveal'),
      fact: $('#on-fact'),
      board: $('#on-board'),
    },
    end: {
      emoji: $('#on-end-emoji'),
      title: $('#on-end-title'),
      sub: $('#on-end-sub'),
      scores: $('#on-end-scores'),
      again: $('#on-again'),
      againWait: $('#on-again-wait'),
      leave: $('#on-leave'),
    },
  };

  /* ---------- État ---------- */
  let me = null;            // { id, pseudo, avatar }
  let ch = null;            // canal de la salle (js/realtime.js)
  let code = '';
  let phase = 'idle';       // idle | menu | finding | lobby | ready | question | reveal | end
  let present = new Map();  // uid → { pseudo, avatar } (joueurs connectés)
  const names = new Map();  // uid → { pseudo, avatar } (aussi ceux qui sont partis : tableau des scores)
  let order = [];           // ordre d'arrivée, fixé par l'hôte → l'hôte = 1ᵉʳ présent
  let epoch = 0;            // augmente à chaque changement d'hôte (un ancien hôte revenu ne fait pas la loi)
  let roomPhase = 'lobby';  // lobby | play
  let settings = loadSettings();
  let game = null;
  let mine = null;          // ma réponse à la question en cours { ok, a, late }
  let wasHost = false;
  let hostTimer = null;
  let findTimer = null;
  let countTimer = null;
  let presenceSeen = false;
  let presenceWaiter = null;
  let lostToast = false;
  let pendingCode = '';     // lien « #room=… » ouvert sans compte : proposé après la connexion
  const invited = new Set(); // amis invités dans cette salle (bouton « ✅ تبعثت » pendant 20 s)

  const LIVE = ['lobby', 'ready', 'question', 'reveal', 'end'];
  const txt = (s, max) => String(s === null || s === undefined ? '' : s).slice(0, max);
  const clean = (s, max) => txt(s, 200).replace(/\s+/g, ' ').trim().slice(0, max);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || min));
  const span = (cls, text) => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  };
  const color = (idx) => `p${(idx % 6) + 1}`;
  const levelText = (lvl) => `${L.levels[lvl].emoji} ${L.levels[lvl].label}`;

  function loadSettings() {
    const s = store.get('online.settings', {}) || {};
    return {
      topic: typeof s.topic === 'string' ? s.topic : 'mix',
      level: LEVELS.includes(s.level) ? s.level : 'medium',
      time: TIMES.includes(s.time) ? s.time : 30,
    };
  }

  const quizTopics = () => TOPICS.filter((t) => t.type === 'quiz');
  const topicById = (id) => quizTopics().find((t) => t.id === id) || quizTopics().find((t) => t.mix) || quizTopics()[0];

  const hostId = () => order.find((id) => present.has(id)) || null;
  const isHost = () => !!me && hostId() === me.id;
  // Joueur bloqué (js/moderation.js) : nom et avatar masqués partout
  const blockedId = (id) => !!me && id !== me.id && typeof Moderation !== 'undefined' && Moderation.isBlocked(id);
  const realName = (id) => present.get(id) || names.get(id) || { pseudo: '؟', avatar: '🙂' };
  const nameOf = (id) => (blockedId(id) ? Moderation.mask(id, realName(id)) : realName(id));
  // ⋯ = 🚩 signaler / 🚫 bloquer ce joueur
  const moreButton = (id, excerpt = '') => Moderation.button({ id, ...realName(id) }, { context: 'online', excerpt });
  // Salon : joueurs présents dans l'ordre d'arrivée (les tout nouveaux à la fin)
  const roster = () => [...order.filter((id) => present.has(id)), ...[...present.keys()].filter((id) => !order.includes(id))];
  const isTyped = () => !!game && game.level === 'hard';
  const seconds = (q) => (q && q.think ? Math.max(THINK_MIN, game.dur) : game.dur);

  function send(event, payload = {}) {
    if (ch && me) ch.send(event, { ...payload, from: me.id });
  }

  function hostLater(fn, ms) {
    clearTimeout(hostTimer);
    hostTimer = setTimeout(() => {
      hostTimer = null;
      if (isHost()) fn();
    }, ms);
  }

  function randomCode() {
    const bytes = new Uint32Array(CODE_LEN);
    crypto.getRandomValues(bytes);
    return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  }
  const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  /* ---------- Affichage ---------- */
  function show(view) {
    el.views.forEach((v) => v.classList.toggle('active', v.id === `on-${view}`));
    window.scrollTo(0, 0);
  }

  function renderHead() {
    el.head.textContent = code && phase !== 'menu' ? `${T.head} · ${code}` : T.head;
    let sub = '';
    if (phase === 'finding') sub = T.finding;
    else if (ch && ch.status !== 'joined' && LIVE.includes(phase)) sub = T.lost;
    else if (phase === 'lobby') sub = T.players(roster().length, MAX);
    else if (game && ['ready', 'question', 'reveal', 'end'].includes(phase)) sub = `${game.topic.emoji} ${game.topic.name}`;
    el.sub.textContent = sub;
  }

  function render() {
    renderHead();
    if (phase === 'lobby') renderLobby();
    else if ((phase === 'question' || phase === 'reveal') && game) renderBoard();
    else if (phase === 'end') renderEndButtons();
  }

  function playerRow(id, idx, extra = [], said = '') {
    const info = nameOf(id);
    const li = document.createElement('li');
    li.className = ['on-pl', color(idx), id === me.id && 'me', !present.has(id) && 'away'].filter(Boolean).join(' ');
    const nm = span('nm', info.pseudo);
    if (id === me.id) nm.append(' ', span('tag', `(${T.you})`));
    if (said) nm.append(span('said', said)); // صعيب : ce que le joueur a écrit (après la correction)
    li.append(span('av', info.avatar), nm, ...extra);
    return li;
  }

  /* ---------- Salon ---------- */
  function fillSelects() {
    const { topic, time } = el.lobby;
    const list = [...quizTopics().filter((t) => t.mix), ...quizTopics().filter((t) => !t.mix)];
    const key = list.map((t) => t.id).join(',');
    if (topic.dataset.key !== key) { // catalogue changé : liste reconstruite
      topic.dataset.key = key;
      topic.innerHTML = '';
      list.forEach((t) => topic.add(new Option(`${t.emoji} ${t.name}`, t.id)));
    }
    if (!time.options.length) TIMES.forEach((s) => time.add(new Option(T.seconds(s), String(s))));
  }

  function renderLobby() {
    const Lb = el.lobby;
    const h = isHost();
    const ids = roster();
    Lb.code.textContent = code;
    Lb.playersLabel.textContent = T.players(ids.length, MAX);
    Lb.players.replaceChildren(...ids.map((id, idx) => {
      const extra = id === hostId() ? [span('host', T.hostTag)] : [];
      if (id !== me.id && friendsOn() && !Friends.known(id) && !blockedId(id)) extra.push(addFriendButton(id)); // ➕ devenir amis
      if (id !== me.id) extra.push(moreButton(id));
      return playerRow(id, idx, extra);
    }));
    renderInvites(ids);

    // Réglages : l'hôte les choisit, les autres voient le résumé
    const t = topicById(settings.topic);
    const known = t && t.id === settings.topic;
    const name = known ? t.name : settings.name || t.name;
    const emoji = known ? t.emoji : settings.emoji || t.emoji;
    const eff = known ? Core.levelFor(t, settings.level) : settings.eff || settings.level;
    Lb.settings.hidden = !h;
    if (h) {
      fillSelects();
      Lb.topic.value = t.id;
      Lb.time.value = String(settings.time);
      Lb.levelBtns.forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.level === eff));
        b.disabled = Core.isHardOnly(t) && b.dataset.level !== 'hard';
      });
    }
    Lb.summary.textContent = T.summary(`${emoji} ${name}`, levelText(eff), Core.timeFor(eff, settings.time));
    Lb.start.hidden = !h;
    Lb.start.disabled = ids.length < 2;
    let wait;
    if (h) wait = ids.length < 2 ? T.needTwo : '';
    else if (roomPhase === 'play') wait = T.busy;
    else wait = hostId() ? T.waitHost(nameOf(hostId()).pseudo) : T.connecting;
    Lb.wait.textContent = wait;
  }

  /* ---------- 👥 Amis dans le salon (js/friends.js) ---------- */
  const F = L.friends;
  const friendsOn = () => typeof Friends !== 'undefined' && Friends.ready();

  function smallButton(label, cls, onClick, aria) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `fr-btn ${cls}`;
    b.textContent = label;
    if (aria) {
      b.setAttribute('aria-label', aria);
      b.title = aria;
    }
    b.addEventListener('click', onClick);
    return b;
  }

  // « ➕ » sur un joueur de la salle qui n'est pas encore un ami
  function addFriendButton(id) {
    const b = smallButton('➕', 'add', async () => {
      b.disabled = true;
      if (await Friends.addById(id)) b.remove();
      else b.disabled = false;
    }, `${F.addFriend} · ${nameOf(id).pseudo}`);
    return b;
  }

  // « 📨 ادعي صحابك » : mes amis qui ne sont pas déjà dans la salle → invitation directe, sans code
  function renderInvites(ids) {
    const { invite: box, inviteLabel, inviteList } = el.lobby;
    if (!friendsOn()) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    inviteLabel.textContent = F.inviteLabel;
    const friends = Friends.accepted().filter((f) => !ids.includes(f.id));
    if (!friends.length) {
      const li = document.createElement('li');
      li.className = 'fr-empty';
      li.textContent = F.noFriends;
      inviteList.replaceChildren(li);
      return;
    }
    inviteList.replaceChildren(...friends.map((f) => {
      const sent = invited.has(f.id);
      const b = smallButton(sent ? F.invited : F.invite, 'play', () => inviteFriend(f.id), `${F.invite} · ${f.pseudo}`);
      b.disabled = sent;
      const li = document.createElement('li');
      li.className = 'on-pl fr-row';
      li.append(span('av', f.avatar), span('nm', f.pseudo), b);
      return li;
    }));
  }

  async function inviteFriend(id) {
    if (!ch || !code || invited.has(id)) return false;
    invited.add(id);
    renderLobby();
    const room = code;
    const ok = await Friends.invite(id, room);
    if (!ok) invited.delete(id);
    else setTimeout(() => { if (code === room && invited.delete(id) && phase === 'lobby') renderLobby(); }, 20000);
    if (phase === 'lobby') renderLobby();
    return ok;
  }

  // « 🎮 العب » sur un ami : nouvelle salle + invitation, en un geste
  async function playWith(friendId) {
    open();
    if (phase !== 'menu') return;
    const r = await create();
    if (r === 'ok' && phase === 'lobby') inviteFriend(friendId);
  }

  function changeSettings(patch) {
    if (!isHost() || phase !== 'lobby') return;
    settings = { ...settings, ...patch };
    store.set('online.settings', { topic: settings.topic, level: settings.level, time: settings.time });
    Sound.play('pick');
    syncRoom();
    renderLobby();
  }

  /* ---------- Entrée dans le mode ---------- */
  function open(joinCode = '') {
    if (!Realtime.enabled) return;
    const st = Account.state();
    if (!st.profile || !Account.userId()) {
      pendingCode = joinCode || pendingCode;
      Core.toast(T.needAccount);
      Social.openAccount();
      return;
    }
    stop();
    me = { id: Account.userId(), pseudo: clean(st.profile.pseudo, 16) || '؟', avatar: clean(st.profile.avatar, 8) || '🙂' };
    names.set(me.id, { pseudo: me.pseudo, avatar: me.avatar });
    phase = 'menu';
    el.menu.error.textContent = '';
    el.menu.code.value = joinCode || pendingCode || '';
    pendingCode = '';
    busy(false);
    show('menu');
    renderHead();
    Core.showScreen('screen-online');
    if (typeof Friends !== 'undefined') Friends.refresh(); // section « 👥 صحابك » à jour
    if (joinCode) join(joinCode);
  }

  function busy(on) {
    el.menu.create.disabled = on;
    el.menu.join.disabled = on;
    if (on) el.sub.textContent = T.connecting;
    else renderHead();
  }

  function menuError(msg) {
    leaveRoom();
    phase = 'menu';
    code = '';
    busy(false);
    el.menu.error.textContent = msg;
    show('menu');
    renderHead();
  }

  async function create() {
    if (!navigator.onLine) {
      menuError(T.offline);
      return;
    }
    el.menu.error.textContent = '';
    busy(true);
    let r = 'taken';
    for (let i = 0; i < 3 && r === 'taken'; i++) r = await enter(randomCode(), true);
    if (r === 'taken') menuError(T.error);
    else if (r === 'ok') busy(false);
    return r;
  }

  async function join(raw) {
    const c = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!CODE_RE.test(c)) {
      menuError(T.badCode);
      return;
    }
    if (!navigator.onLine) {
      menuError(T.offline);
      return;
    }
    el.menu.error.textContent = '';
    busy(true);
    const r = await enter(c, false);
    if (r === 'ok') busy(false);
  }

  // → 'ok' | 'taken' (création : code déjà utilisé) | 'error' | 'left'
  async function enter(c, creator) {
    leaveRoom();
    code = c;
    invited.clear();
    epoch = creator ? 1 : 0;
    order = creator ? [me.id] : [];
    present = new Map();
    roomPhase = 'lobby';
    game = null;
    mine = null;
    presenceSeen = false;
    lostToast = false;
    phase = 'finding';
    renderHead();

    const room = Realtime.channel(`room:${c}`, { key: me.id, token: () => Account.token() });
    ch = room;
    room.on('broadcast', (event, p) => { if (ch === room) onMessage(event, p); });
    room.on('presence', (list) => { if (ch === room) onPresence(list); });
    room.on('status', (s) => { if (ch === room) onStatus(s); });

    const res = await room.join();
    if (ch !== room) return 'left';
    if (!res.ok) {
      console.warn('🌐 Realtime :', res.reason);
      menuError(/unauthori|permission|denied|forbidden|rls/i.test(res.reason || '') ? T.denied : T.error);
      return 'error';
    }
    if (creator) {
      await waitPresence(CHECK_MS);
      if (ch !== room) return 'left';
      if ([...present.keys()].some((id) => id !== me.id)) {
        leaveRoom();
        return 'taken';
      }
      phase = 'lobby';
      show('lobby');
    } else {
      findTimer = setTimeout(() => {
        if (ch === room && phase === 'finding') menuError(T.notFound);
      }, FIND_MS);
    }
    room.track({ pseudo: me.pseudo, avatar: me.avatar, v: PROTO });
    render();
    return 'ok';
  }

  function waitPresence(ms) {
    return new Promise((resolve) => {
      if (presenceSeen) {
        resolve();
        return;
      }
      const t = setTimeout(() => {
        presenceWaiter = null;
        resolve();
      }, ms);
      presenceWaiter = () => {
        clearTimeout(t);
        resolve();
      };
    });
  }

  function leaveRoom() {
    clearTimeout(hostTimer);
    clearTimeout(findTimer);
    hostTimer = null;
    findTimer = null;
    presenceWaiter = null;
    wasHost = false;
    if (ch) {
      const old = ch;
      ch = null;
      old.leave();
    }
  }

  function stop() {
    leaveRoom();
    timer.stop();
    clearInterval(countTimer);
    phase = 'idle';
    code = '';
    game = null;
    mine = null;
    order = [];
    epoch = 0;
    present = new Map();
    roomPhase = 'lobby';
  }

  /* ---------- Connexion & présence ---------- */
  function onStatus(s) {
    if (s === 'closed' && LIVE.includes(phase) && !lostToast) {
      lostToast = true;
      Core.toast(T.lost);
    } else if (s === 'joined' && lostToast) {
      lostToast = false;
      Core.toast(T.back);
      if (isHost()) syncRoom();
    }
    renderHead();
  }

  function onPresence(list) {
    const before = present;
    present = new Map();
    list.forEach((p) => {
      const id = clean(p.key, 64);
      if (!id) return;
      const info = { pseudo: clean(p.pseudo, 16) || '؟', avatar: clean(p.avatar, 8) || '🙂' };
      present.set(id, info);
      names.set(id, info);
    });
    presenceSeen = true;
    if (presenceWaiter) {
      const w = presenceWaiter;
      presenceWaiter = null;
      w();
    }
    if (LIVE.includes(phase) && ch && ch.status === 'joined') {
      present.forEach((info, id) => { if (!before.has(id) && id !== me.id) Core.toast(T.joined(nameOf(id).pseudo)); });
      before.forEach((info, id) => { if (!present.has(id) && id !== me.id) Core.toast(T.left(blockedId(id) ? L.moderation.hidden : info.pseudo)); });
    }
    if (phase === 'finding') return; // on attend l'état de la salle (message « room » de l'hôte)
    hostCheck();
    if (isHost()) syncRoom();
    maybeReveal(); // un joueur parti : on n'attend plus sa réponse
    render();
  }

  // L'hôte vient de partir → le suivant prend le relais (et continue la partie là où elle en est)
  function hostCheck() {
    const h = isHost();
    if (h && !wasHost) {
      wasHost = true;
      if (order[0] !== me.id) {
        epoch += 1;
        order = [me.id, ...order.filter((id) => id !== me.id)];
        if (LIVE.includes(phase)) Core.toast(T.newHost(me.pseudo));
      }
      resumeHost();
    } else if (!h && wasHost) {
      wasHost = false;
      clearTimeout(hostTimer);
      hostTimer = null;
    }
  }

  function resumeHost() {
    if (!game || game.spectator) return;
    if (phase === 'ready') hostLater(() => sendQuestion(0), READY_MS);
    else if (phase === 'question') {
      const left = game.qAt + seconds(game.qs[game.i]) * 1000 + GRACE_MS - Date.now();
      hostLater(() => sendReveal(game.i), Math.max(300, left));
      maybeReveal();
    } else if (phase === 'reveal') {
      const i = game.revealed;
      hostLater(() => (i + 1 < game.qs.length ? sendQuestion(i + 1) : sendEnd()), REVEAL_MS);
    }
  }

  // Hôte : état de la salle pour tout le monde (ordre, réglages) ; au-delà de 8 joueurs → salle pleine.
  // Un joueur que l'hôte a bloqué ne peut pas jouer dans sa salle : il reçoit « salle pleine ».
  function syncRoom() {
    if (!isHost()) return;
    const all = roster();
    const ids = all.filter((id) => !blockedId(id));
    order = ids.slice(0, MAX);
    const t = topicById(settings.topic);
    send('room', {
      v: PROTO,
      epoch,
      order,
      phase: roomPhase,
      settings: { ...settings, topic: t.id, name: t.name, emoji: t.emoji, eff: Core.levelFor(t, settings.level) },
    });
    // après « room » : chez eux, l'ordre ne les contient déjà plus
    [...ids.slice(MAX), ...all.filter((id) => blockedId(id))].forEach((id) => send('full', { uid: id }));
  }

  /* ---------- Messages ---------- */
  function onMessage(event, p) {
    const from = clean(p.from, 64);
    if (!from || !me) return;
    const member = order.includes(from) || present.has(from);
    switch (event) {
      case 'room': onRoom(p); break;
      case 'full': if (clean(p.uid, 64) === me.id && !order.includes(me.id)) menuError(T.full); break;
      case 'start': if (member) onStart(p); break;
      case 'q': if (member) onQuestion(p); break;
      case 'ans': onAnswer(p, from); break;
      case 'rev': if (member) onReveal(p); break;
      case 'end': if (member) onEnd(p); break;
      case 'lobby': if (member) goLobby(); break;
      default:
    }
  }

  function onRoom(p) {
    if (p.v !== PROTO || !Array.isArray(p.order)) return;
    const e = Number(p.epoch) || 0;
    if (e < epoch) return; // ancien hôte revenu après une coupure : ignoré
    const prevHost = hostId();
    epoch = e;
    order = p.order.map((id) => clean(id, 64)).filter(Boolean).slice(0, MAX);
    if (p.settings && typeof p.settings === 'object') {
      const s = p.settings;
      settings = {
        topic: clean(s.topic, 40) || 'mix',
        level: LEVELS.includes(s.level) ? s.level : 'medium',
        time: TIMES.includes(Number(s.time)) ? Number(s.time) : 30,
        name: clean(s.name, 40),
        emoji: clean(s.emoji, 8),
        eff: LEVELS.includes(s.eff) ? s.eff : null,
      };
    }
    roomPhase = p.phase === 'play' ? 'play' : 'lobby';
    if (phase === 'finding') {
      clearTimeout(findTimer);
      findTimer = null;
      phase = 'lobby';
      show('lobby');
      Sound.play('pick');
    }
    hostCheck();
    const h = hostId();
    if (prevHost && h && h !== prevHost && h !== me.id && LIVE.includes(phase)) Core.toast(T.newHost(nameOf(h).pseudo));
    render();
  }

  /* ---------- Partie : hôte ---------- */
  const pack = (q) => ({
    id: q.id,
    topic: q.topic,
    emoji: q.emoji,
    question: q.question,
    answers: q.answers,
    correct: q.correct,
    fact: q.fact || '',
    img: q.img || null,
    credit: q.credit || '',
    think: !!q.think,
  });

  function startGame() {
    if (!isHost() || phase !== 'lobby') return;
    const players = roster().filter((id) => !blockedId(id)).slice(0, MAX);
    if (players.length < 2) {
      Core.toast(T.needTwo);
      return;
    }
    const topic = topicById(settings.topic);
    const level = Core.levelFor(topic, settings.level);
    const questions = Core.draw(topic, COUNT, { typed: level === 'hard', level });
    if (questions.length < 6) {
      Core.toast(T.error);
      return;
    }
    Sound.unlock();
    roomPhase = 'play';
    send('start', {
      gid: newId(),
      topic: { id: topic.id, name: topic.name, emoji: topic.emoji },
      level,
      dur: Core.timeFor(level, settings.time),
      qs: questions.map(pack),
      hot: Core.randomLayout(questions.length).hot,
      players: players.map((id) => ({ id, ...nameOf(id) })),
    });
    syncRoom();
  }

  function sendQuestion(i) {
    if (game) send('q', { gid: game.gid, i });
  }

  function sendReveal(i) {
    if (!game || i !== game.i || i <= game.revealed) return;
    const box = game.answers[i] || {};
    const card = { special: game.hot.has(i) ? 'hot' : null };
    const res = {};
    const scores = {};
    game.players.forEach((id) => {
      const a = box[id];
      const ok = !!(a && a.ok);
      const pts = ok ? Core.pointsFor(card, game.level) : 0;
      const prev = game.scores[id] || { s: 0, c: 0 };
      res[id] = { ok, p: pts, n: !a || a.t ? 1 : 0, a: a && a.a ? a.a : '' }; // a : choix fait / texte écrit
      scores[id] = { s: prev.s + pts, c: prev.c + (ok ? 1 : 0) };
    });
    send('rev', { gid: game.gid, i, res, scores });
  }

  function sendEnd() {
    if (game) send('end', { gid: game.gid });
  }

  // Tout le monde (encore là) a répondu : inutile d'attendre la fin du temps
  function maybeReveal() {
    if (!isHost() || !game || game.spectator || phase !== 'question') return;
    const box = game.answers[game.i] || {};
    if (game.players.every((id) => !present.has(id) || box[id])) hostLater(() => sendReveal(game.i), 400);
  }

  /* ---------- Partie : tout le monde ---------- */
  function safeImg(u) {
    const s = String(u || '');
    if (!s) return null;
    if (/^img\/[\w\-/.]+$/.test(s) && !s.includes('..')) return s;
    const api = Data.api;
    return api && s.startsWith(`${api.base}/storage/v1/object/public/`) ? s : null;
  }

  function unpack(r) {
    if (!r || typeof r !== 'object') return null;
    const answers = Array.isArray(r.answers) ? r.answers.map((a) => txt(a, 300)) : [];
    const correct = Number(r.correct);
    const question = txt(r.question, 600).trim();
    if (!question || answers.length < 2 || answers.length > 4) return null;
    if (!Number.isInteger(correct) || correct < 0 || correct >= answers.length) return null;
    return {
      id: clean(r.id, 80),
      topic: clean(r.topic, 40),
      emoji: clean(r.emoji, 8),
      question,
      answers,
      correct,
      fact: txt(r.fact, 800),
      img: safeImg(r.img),
      credit: clean(r.credit, 200),
      think: !!r.think,
      since: null,
    };
  }

  function onStart(p) {
    const gid = clean(p.gid, 40);
    if (!gid || (game && game.gid === gid)) return;
    const raw = Array.isArray(p.qs) ? p.qs.slice(0, 12) : [];
    const qs = raw.map(unpack);
    if (qs.length < 6 || qs.some((q) => !q)) return;
    const list = Array.isArray(p.players) ? p.players.slice(0, MAX) : [];
    const players = [];
    list.forEach((x) => {
      const id = clean(x && x.id, 64);
      if (!id || players.includes(id)) return;
      players.push(id);
      if (!names.has(id)) names.set(id, { pseudo: clean(x.pseudo, 16) || '؟', avatar: clean(x.avatar, 8) || '🙂' });
    });
    const t = p.topic || {};
    game = {
      gid,
      topic: { id: clean(t.id, 40), name: clean(t.name, 40) || '🃏', emoji: clean(t.emoji, 8) || '🃏' },
      level: LEVELS.includes(p.level) ? p.level : 'medium',
      dur: clamp(p.dur, 10, 90),
      qs,
      hot: new Set((Array.isArray(p.hot) ? p.hot : []).filter((i) => Number.isInteger(i) && i >= 0 && i < qs.length)),
      players,
      scores: Object.fromEntries(players.map((id) => [id, { s: 0, c: 0 }])),
      res: {},
      answers: {},
      i: -1,
      revealed: -1,
      qAt: 0,
      spectator: !players.includes(me.id),
    };
    roomPhase = 'play';
    if (game.spectator) { // arrivé trop tard : il jouera la prochaine
      render();
      return;
    }
    mine = null;
    phase = 'ready';
    show('ready');
    renderReady();
    renderHead();
    Core.keepAwake();
    Sound.play('special');
    if (isHost()) hostLater(() => sendQuestion(0), READY_MS);
  }

  function renderReady() {
    const R = el.ready;
    R.title.textContent = T.ready;
    R.sub.textContent = T.readySub(`${game.topic.emoji} ${game.topic.name}`, levelText(game.level), game.qs.length);
    let n = 3;
    R.count.textContent = String(n);
    clearInterval(countTimer);
    countTimer = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(countTimer);
        R.count.textContent = '🚀';
        return;
      }
      R.count.textContent = String(n);
      Sound.play('tick');
    }, 1000);
  }

  function onQuestion(p) {
    if (!game || clean(p.gid, 40) !== game.gid || game.spectator) return;
    const i = Number(p.i);
    if (!Number.isInteger(i) || i <= game.i || i >= game.qs.length) return;
    clearInterval(countTimer);
    game.i = i;
    game.qAt = Date.now();
    if (!game.answers[i]) game.answers[i] = {};
    mine = null;
    phase = 'question';
    show('play');
    renderQuestion(true);
    renderHead();
    if (isHost()) hostLater(() => sendReveal(i), seconds(game.qs[i]) * 1000 + GRACE_MS);
    maybeReveal();
  }

  const timer = Core.createTimer({
    onTick(ratio, sec) {
      const low = ratio < 0.3;
      el.play.bar.style.width = `${ratio * 100}%`;
      el.play.bar.classList.toggle('low', low);
      el.play.timer.textContent = L.timer(sec);
      el.play.timer.classList.toggle('low', low);
    },
    onEnd() {
      if (phase !== 'question' || mine) return;
      // صعيب : ce qui est déjà écrit est envoyé
      const text = isTyped() ? el.play.input.value.trim() : '';
      if (text) {
        lockAnswers();
        answer(Answer.check(text, game.qs[game.i]).ok, text, true);
      } else {
        lockAnswers();
        answer(false, '', true);
      }
    },
  });

  function renderQuestion(live) {
    const P = el.play;
    const q = game.qs[game.i];
    const hot = game.hot.has(game.i);
    const typed = isTyped();
    if (live) Core.markSeen(q);
    P.chip.textContent = L.category(q);
    P.count.textContent = T.count(game.i + 1, game.qs.length);
    P.special.textContent = hot ? L.special.hot : '';
    P.special.className = hot ? 'special-banner hot' : 'special-banner';
    if (hot && live) Core.pepperBurst(); // 🌶️ la carte حارّة de la partie
    Core.fillFigure(P.figure, q);
    P.question.textContent = q.question;
    P.feedback.textContent = '';
    P.feedback.className = 'feedback';
    P.reveal.textContent = '';
    P.fact.textContent = '';
    P.answers.innerHTML = '';
    P.answers.hidden = typed;
    P.typed.hidden = !typed;
    P.bar.style.width = '100%';
    P.bar.classList.remove('low');
    P.timer.textContent = '';
    P.timer.classList.remove('low');
    if (typed) {
      P.input.value = '';
      P.input.disabled = !live;
      P.submit.disabled = !live;
      P.submit.textContent = L.typed.submit;
      P.input.placeholder = L.typed.placeholder;
      P.hint.textContent = L.typed.hint[Answer.hint(q)];
      if (live) setTimeout(() => { try { P.input.focus(); } catch (_) { /* ignoré */ } }, 300);
    } else {
      Core.choicesFor(q, game.level).forEach((i, pos) => {
        const b = Core.makeOption('button', i, q.answers[i], pos);
        b.disabled = !live;
        b.addEventListener('click', () => choose(i, b));
        P.answers.appendChild(b);
      });
    }
    renderBoard();
    if (live) {
      timer.start(seconds(q));
      Sound.play('flip');
    }
  }

  function lockAnswers() {
    const P = el.play;
    [...P.answers.children].forEach((b) => { b.disabled = true; });
    P.input.disabled = true;
    P.submit.disabled = true;
    try { P.input.blur(); } catch (_) { /* ignoré */ }
  }

  function choose(i, btn) {
    if (phase !== 'question' || mine) return;
    lockAnswers();
    [...el.play.answers.children].forEach((b) => { if (b !== btn) b.classList.add('dim'); });
    btn.classList.add('chosen');
    answer(i === game.qs[game.i].correct, String(i));
  }

  function answerTyped() {
    if (phase !== 'question' || mine) return;
    const text = el.play.input.value.trim();
    if (!text) {
      el.play.input.focus();
      return;
    }
    lockAnswers();
    answer(Answer.check(text, game.qs[game.i]).ok, text);
  }

  function answer(ok, a, late = false) {
    mine = { ok: !!ok, a, late };
    timer.stop();
    send('ans', { gid: game.gid, i: game.i, ok: !!ok, a: txt(a, 60), t: late ? 1 : 0 });
    el.play.feedback.textContent = T.waitOthers;
    el.play.feedback.className = 'feedback';
    if (!late) {
      Sound.play('pick');
      Core.vibrate(15);
    }
    renderBoard();
  }

  function onAnswer(p, from) {
    if (!game || clean(p.gid, 40) !== game.gid || !game.players.includes(from)) return;
    const i = Number(p.i);
    if (!Number.isInteger(i) || i < 0 || i >= game.qs.length || i <= game.revealed) return;
    if (!game.answers[i]) game.answers[i] = {};
    const box = game.answers[i];
    if (box[from]) return;
    box[from] = { ok: p.ok === true, a: txt(p.a, 60), t: !!p.t };
    if (i === game.i && phase === 'question') renderBoard();
    maybeReveal();
  }

  function onReveal(p) {
    if (!game || clean(p.gid, 40) !== game.gid) return;
    const i = Number(p.i);
    if (!Number.isInteger(i) || i <= game.revealed || i >= game.qs.length) return;
    const scores = {};
    const res = {};
    const box = game.answers[i] || {};
    game.players.forEach((id) => {
      const s = p.scores && p.scores[id];
      const r = p.res && p.res[id];
      scores[id] = { s: Math.max(0, Number(s && s.s) || 0), c: Math.max(0, Number(s && s.c) || 0) };
      res[id] = {
        ok: !!(r && r.ok),
        p: Math.max(0, Number(r && r.p) || 0),
        n: !!(r && r.n),
        a: txt((r && r.a) || (box[id] && box[id].a) || '', 60), // réponse du joueur (affichée après la correction)
      };
    });
    game.scores = scores;
    game.res = res;
    game.revealed = i;
    if (game.spectator) return;
    const missed = i > game.i; // question ratée pendant une coupure : on l'affiche avec sa correction
    if (missed) {
      game.i = i;
      mine = null;
    }
    clearInterval(countTimer);
    timer.stop();
    phase = 'reveal';
    show('play');
    if (missed) renderQuestion(false);
    renderReveal();
    renderHead();
    if (isHost()) hostLater(() => (i + 1 < game.qs.length ? sendQuestion(i + 1) : sendEnd()), REVEAL_MS);
  }

  function renderReveal() {
    const P = el.play;
    const q = game.qs[game.i];
    const r = game.res[me.id] || { ok: false, p: 0, n: true };
    lockAnswers();
    if (isTyped()) {
      const text = mine && mine.a ? mine.a : '';
      P.reveal.textContent = [text && L.typed.wrote(text), L.typed.answer(q.answers[q.correct])].filter(Boolean).join(' · ');
    } else {
      [...P.answers.children].forEach((b) => {
        const k = Number(b.dataset.i);
        b.classList.remove('dim');
        if (k === q.correct) b.classList.add('correct');
        else if (b.classList.contains('chosen')) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      markPicks(q);
    }
    if (r.ok) {
      P.feedback.textContent = `${Core.pickRandom(L.bravo)} ${L.plus(r.p)}`;
      P.feedback.className = 'feedback ok';
      Sound.play('correct');
      Core.vibrate(40);
    } else {
      P.feedback.textContent = r.n ? T.noAnswer : isTyped() ? L.typed.wrong : L.wrong;
      P.feedback.className = 'feedback ko';
      Sound.play(r.n ? 'timeout' : 'wrong');
      Core.vibrate([60, 40, 60]);
    }
    P.fact.textContent = q.fact ? L.fact(q.fact) : '';
    P.timer.textContent = '';
    P.bar.style.width = '0%';
    renderBoard();
  }

  // Après la correction : l'avatar de chaque autre joueur sur le choix qu'il a fait.
  // ساهل : chacun n'a que 2 choix (tirés au hasard) → un choix fait par un autre mais absent de mon écran est ajouté.
  function markPicks(q) {
    const P = el.play;
    game.players.forEach((id, idx) => {
      if (id === me.id) return; // mon choix est déjà marqué (vert / rouge)
      const r = game.res[id];
      const k = r && /^\d$/.test(r.a) ? Number(r.a) : -1;
      if (k < 0 || k >= q.answers.length) return; // pas répondu à temps
      let b = [...P.answers.children].find((x) => Number(x.dataset.i) === k);
      if (!b) {
        b = Core.makeOption('button', k, q.answers[k], P.answers.children.length);
        b.disabled = true;
        b.classList.add('extra');
        P.answers.appendChild(b);
      }
      let picks = b.querySelector('.picks');
      if (!picks) {
        picks = span('picks', '');
        b.appendChild(picks);
      }
      const info = nameOf(id);
      const pick = span(`pick ${color(idx)}`, info.avatar);
      pick.title = info.pseudo;
      pick.setAttribute('aria-label', info.pseudo);
      pick.style.animationDelay = `${150 + picks.children.length * 90}ms`;
      picks.appendChild(pick);
      if (k !== q.correct) {
        b.classList.remove('dim');
        b.classList.add('others');
      }
    });
  }

  // Joueurs de la partie, du 1ᵉʳ au dernier : qui a répondu (pendant la question), qui avait juste (correction)
  // et, au niveau صعيب, ce que chacun a écrit
  function renderBoard() {
    if (!game) return;
    const box = game.answers[game.i] || {};
    const revealed = game.revealed === game.i;
    const items = game.players
      .map((id, idx) => ({ id, idx, s: (game.scores[id] || { s: 0 }).s }))
      .sort((a, b) => b.s - a.s);
    el.play.board.replaceChildren(...items.map((x) => {
      let status;
      let said = '';
      if (!present.has(x.id)) status = T.away;
      else if (revealed) {
        const r = game.res[x.id];
        status = r && r.ok ? `✅ ${L.plus(r.p)}` : '❌';
      } else status = box[x.id] ? T.answered : T.thinking;
      if (revealed && isTyped() && x.id !== me.id && !blockedId(x.id)) { // joueur bloqué : ce qu'il écrit reste caché
        const r = game.res[x.id];
        said = r && r.a ? T.said(r.a) : '';
      }
      const extra = [span('st', status), span('sc', L.points(x.s))];
      if (revealed && x.id !== me.id) { // après la correction : 🚩 / 🚫 (avec ce qu'il a écrit)
        const r = game.res[x.id];
        extra.push(moreButton(x.id, isTyped() && r && r.a ? r.a : ''));
      }
      return playerRow(x.id, x.idx, extra, said);
    }));
  }

  function onEnd(p) {
    if (!game || clean(p.gid, 40) !== game.gid) return;
    roomPhase = 'lobby';
    timer.stop();
    clearTimeout(hostTimer);
    hostTimer = null;
    if (game.spectator) {
      game = null;
      if (isHost()) syncRoom();
      render();
      return;
    }
    phase = 'end';
    show('end');
    renderEnd();
    renderHead();
    Core.releaseWake();
    if (isHost()) syncRoom();
  }

  function renderEnd() {
    const E = el.end;
    const medals = ['🥇', '🥈', '🥉'];
    const ranked = game.players
      .map((id, idx) => ({ id, idx, ...(game.scores[id] || { s: 0, c: 0 }) }))
      .sort((a, b) => b.s - a.s || b.c - a.c);
    const top = ranked.length ? ranked[0].s : 0;
    const winners = ranked.filter((x) => x.s === top);
    const iWon = winners.some((x) => x.id === me.id);
    E.emoji.textContent = winners.length > 1 ? '🤝' : iWon ? '🏆' : '👏';
    E.title.textContent = winners.length > 1 ? T.tie : iWon ? T.winMe : T.win(nameOf(winners[0].id).pseudo);
    E.sub.textContent = T.endSub((game.scores[me.id] || { c: 0 }).c, game.qs.length);
    E.scores.innerHTML = '';
    ranked.forEach((x) => {
      const rank = 1 + ranked.filter((o) => o.s > x.s).length;
      const info = nameOf(x.id);
      const row = document.createElement('div');
      row.className = `end-row ${color(x.idx)}${x.s === top ? ' winner' : ''}`;
      row.append(span('name', `${medals[rank - 1] || '🎖️'} ${info.avatar} ${info.pseudo}`), span('score', L.points(x.s)));
      E.scores.appendChild(row);
    });
    Sound.play(iWon ? 'win' : 'tie');
    if (iWon && winners.length === 1) Core.launchConfetti();
    renderEndButtons();
  }

  function renderEndButtons() {
    const h = isHost();
    el.end.again.hidden = !h;
    el.end.againWait.textContent = h ? '' : T.againWait;
  }

  // « طرح آخر » : tout le monde revient au salon (les nouveaux arrivés compris)
  function goLobby() {
    if (!LIVE.includes(phase)) return;
    timer.stop();
    clearInterval(countTimer);
    Core.clearConfetti();
    game = null;
    mine = null;
    roomPhase = 'lobby';
    phase = 'lobby';
    show('lobby');
    render();
  }

  async function quit() {
    if (ch && LIVE.includes(phase) && !(await Core.ask(T.leaveAsk))) return;
    App.home();
  }

  /* ---------- Branchements ---------- */
  $('#home-online').hidden = !Realtime.enabled; // rubrique « 🌐 أونلاين » de l'accueil (titre + bandeau)
  $('#online-entry-title').textContent = T.title;
  $('#online-entry-sub').textContent = T.entry;
  $('#on-menu-title').textContent = T.menuTitle;
  $('#on-menu-lead').textContent = T.lead;
  $('#on-or').textContent = T.or;
  $('#on-code-label').textContent = T.codeLabel;
  $('#on-code-hint').textContent = T.codeHint;
  $('#on-topic-label').textContent = T.topic;
  $('#on-time-label').textContent = T.time;
  el.menu.create.textContent = T.create;
  el.menu.join.textContent = T.join;
  el.menu.code.placeholder = T.codePh;
  el.lobby.share.textContent = T.share;
  el.lobby.start.textContent = T.start;
  el.end.again.textContent = T.again;
  el.end.leave.textContent = T.leave;

  el.entry.addEventListener('click', () => {
    Sound.unlock();
    Sound.play('pick');
    open();
  });
  el.menu.create.addEventListener('click', () => {
    Sound.unlock();
    create();
  });
  el.menu.form.addEventListener('submit', (e) => {
    e.preventDefault();
    Sound.unlock();
    join(el.menu.code.value);
  });
  el.menu.code.addEventListener('input', () => {
    const v = el.menu.code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
    if (v !== el.menu.code.value) el.menu.code.value = v;
    el.menu.error.textContent = '';
  });
  const shareCode = () => Core.share(T.shareText(code), Core.link(`room=${code}`));
  el.lobby.share.addEventListener('click', shareCode);
  el.lobby.code.addEventListener('click', shareCode);
  el.lobby.topic.addEventListener('change', () => changeSettings({ topic: el.lobby.topic.value }));
  el.lobby.time.addEventListener('change', () => changeSettings({ time: Number(el.lobby.time.value) }));
  el.lobby.levelBtns.forEach((b) => b.addEventListener('click', () => changeSettings({ level: b.dataset.level })));
  el.lobby.start.addEventListener('click', startGame);
  el.play.typed.addEventListener('submit', (e) => {
    e.preventDefault();
    answerTyped();
  });
  el.end.again.addEventListener('click', () => {
    if (!isHost()) return;
    Sound.play('pick');
    send('lobby', {});
  });
  el.end.leave.addEventListener('click', () => App.home());
  el.quit.addEventListener('click', quit);
  // Joueur bloqué / débloqué : noms masqués, et s'il est dans ma salle (je suis l'hôte), il ne peut plus jouer
  if (typeof Moderation !== 'undefined') {
    Moderation.onChange(() => {
      if (!ch || !LIVE.includes(phase)) return;
      if (isHost()) syncRoom();
      render();
    });
  }

  // Lien « #room=CODE » reçu d'un ami (js/app.js)
  function openLink(raw) {
    const c = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!Realtime.enabled) return false;
    open(CODE_RE.test(c) ? c : '');
    return true;
  }

  return {
    open,
    openLink,
    stop,
    playWith,
    room: () => (ch ? code : ''), // salle où je suis (invitations : js/friends.js)
    friendsChanged: () => { if (phase === 'lobby') renderLobby(); },
  };
})();












