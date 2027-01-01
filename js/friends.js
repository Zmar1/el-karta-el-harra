/**
 * 👥 Amis & invitations directes au jeu en ligne (sans lien ni code).
 *
 *  - Menu « 👤 حسابي » (bouton 👤 de l'accueil, pastille rouge + bande « 🔔 … » sous le titre) : les
 *    NOTIFICATIONS — 🎮 invitations à jouer · 📩 demandes d'amis reçues · 🔔 nouvelles (« X a accepté ») ;
 *  - écran « 👥 صحابي » (depuis « حسابي ») :
 *      ➕ recherche dès 2 lettres → on choisit son ami dans la liste
 *      👥 mes amis : « 🎮 العب » = salle en ligne créée + invitation envoyée · demandes envoyées
 *  - Dans une salle en ligne : « 📨 ادعيه » pour les amis absents, « ➕ » pour devenir ami avec un joueur.
 *  - « ⋯ » sur chaque joueur : 🚩 signaler / 🚫 bloquer (js/moderation.js) ; section « 🚫 » pour débloquer.
 *  - Invitation reçue : bandeau « X يستدعيك » sur n'importe quel écran (notification Android si l'appli est
 *    en arrière-plan) → « يلّا ندخل » = on entre directement dans la salle.
 *  - Réception : canal Realtime privé « user:<mon id> » (seul le serveur y écrit) + vérification de la boîte
 *    (my_inbox) à l'ouverture, au retour dans l'appli et toutes les minutes si le canal n'est pas connecté.
 *  - Serveur : supabase/maj/49-amis-invitations.sql + 50-recherche-amis.sql (règles et anti-spam).
 */
const Friends = (() => {
  'use strict';

  const { $, store } = Core;
  const T = L.friends;
  const POLL_MS = 60 * 1000;
  const INVITE_TTL = 10 * 60 * 1000;   // une invitation n'est plus proposée après 10 min
  const NOTIF_BASE = 4200;             // identifiants des notifications d'invitation : 4200 → 4699
  const NEWS_MAX = 10;
  const STATUSES = ['friend', 'incoming', 'outgoing'];

  const el = {
    screen: $('#screen-friends'),
    back: $('#friends-back'),
    homeBadge: $('#profile-badge'),
    notice: $('#home-notice'),
    title: $('#fr-title'),
    lead: $('#fr-lead'),
    notifs: $('#pf-notifs'),
    addLabel: $('#fr-add-label'),
    form: $('#fr-form'),
    input: $('#fr-pseudo'),
    add: $('#fr-add'),
    msg: $('#fr-msg'),
    hint: $('#fr-hint'),
    results: $('#fr-results'),
    lists: $('#fr-lists'),
    banner: $('#invite'),
    bAv: $('#invite-av'),
    bTitle: $('#invite-title'),
    bSub: $('#invite-sub'),
    bGo: $('#invite-go'),
    bNo: $('#invite-no'),
  };

  let list = [];          // [{ id, pseudo, avatar, status: 'friend' | 'incoming' | 'outgoing' }]
  let requests = 0;       // demandes d'amis reçues
  let invites = [];       // invitations reçues encore valables (plus récentes d'abord)
  let inbox = null;       // canal « user:<id> »
  let inboxUser = null;
  let inboxFailed = null; // canal refusé (SQL 49 pas encore exécuté ?) : pas de nouvel essai avant redémarrage
  let shown = null;       // invitation affichée dans le bandeau
  let bannerTimer = null;
  let pollTimer = null;
  let lastUser = null;
  let started = false;
  let pendingOpen = null; // notification touchée avant le démarrage du jeu
  const seen = new Set(); // invitations déjà montrées

  const enabled = () => typeof Realtime !== 'undefined' && Realtime.enabled && Account.enabled;
  const ready = () => enabled() && !!Account.state().profile && !!Account.userId();
  const clean = (s, max) => String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);

  function errText(e) {
    if (!e) return T.errors.generic;
    if (e.offline) return T.errors.offline;
    const m = `${e.code || ''} ${e.message || ''}`;
    if (e.status === 404 || /PGRST202|could not find the function/i.test(m)) return T.errors.setup;
    const k = Object.keys(T.errors).find((x) => m.includes(x));
    return k ? T.errors[k] : T.errors.generic;
  }

  function cleanFriend(f) {
    if (!f || typeof f !== 'object') return null;
    const id = clean(f.id, 64);
    if (!id || !STATUSES.includes(f.status)) return null;
    return { id, pseudo: clean(f.pseudo, 16) || '؟', avatar: clean(f.avatar, 8) || '🙂', status: f.status };
  }

  function cleanInvite(p) {
    if (!p || typeof p !== 'object') return null;
    const id = Number(p.id);
    const room = String(p.room || '').toUpperCase();
    if (!Number.isInteger(id) || id <= 0 || !/^[A-HJKMNP-Z2-9]{5}$/.test(room)) return null;
    return {
      id, room, from: clean(p.from, 64), pseudo: clean(p.pseudo, 16) || '؟', avatar: clean(p.avatar, 8) || '🙂', got: Date.now(),
    };
  }

  /* ---------- Données ---------- */
  // Nouvelles (« X a accepté ta demande ») gardées sur le téléphone, par compte ; pastille tant qu'elles ne sont pas vues
  const newsKey = () => `friends.news.${Account.userId()}`;
  const seenKey = () => `friends.newsSeen.${Account.userId()}`;
  const news = () => (ready() ? store.get(newsKey(), []) || [] : []);
  const unseenNews = () => {
    const seenAt = ready() ? store.get(seenKey(), 0) : 0;
    return news().filter((x) => x.at > seenAt).length;
  };
  function addNews(f) {
    store.set(newsKey(), [{ pseudo: f.pseudo, avatar: f.avatar, at: Date.now() }, ...news()].slice(0, NEWS_MAX));
  }

  // Compare avec la dernière liste connue (même après redémarrage) : demande reçue, demande acceptée
  function detectChanges(next) {
    const k = `friends.last.${Account.userId()}`;
    const prev = store.get(k, null);
    store.set(k, Object.fromEntries(next.map((f) => [f.id, f.status])));
    if (!prev || typeof prev !== 'object') return;
    next.forEach((f) => {
      if (f.status === 'friend' && prev[f.id] === 'outgoing') {
        addNews(f);
        Core.toast(T.accepted(f.pseudo));
        Sound.play('correct');
      } else if (f.status === 'incoming' && !prev[f.id]) {
        Core.toast(T.requestFrom(f.pseudo));
        Sound.play('pick');
      }
    });
  }

  async function refresh() {
    if (!ready()) {
      list = [];
      requests = 0;
      invites = [];
      syncInbox();
      render();
      return;
    }
    try {
      const data = await Account.rpc('friends_list');
      list = Array.isArray(data) ? data.map(cleanFriend).filter(Boolean) : [];
      if (typeof Moderation !== 'undefined') list = list.filter((f) => !Moderation.isBlocked(f.id)); // ancienne base
      requests = list.filter((f) => f.status === 'incoming').length;
      detectChanges(list);
    } catch (_) { /* hors ligne / SQL pas encore exécuté : on garde la dernière liste */ }
    syncInbox();
    render();
  }

  async function checkInbox() {
    if (!ready()) return;
    try {
      const r = await Account.rpc('my_inbox');
      const n = Math.max(0, Number(r && r.requests) || 0);
      if (n !== requests) refresh(); // nouvelle demande (ou acceptée ailleurs)
      requests = n;
      (Array.isArray(r && r.invites) ? r.invites : []).forEach((x) => onInvite(x));
      renderBadge();
    } catch (_) { /* réessayé plus tard */ }
  }

  /* ---------- Canal personnel « user:<id> » ---------- */
  // Connexion permanente seulement si on a au moins un ami (ou une demande) : sinon la vérification périodique suffit
  function syncInbox() {
    const uid = ready() ? Account.userId() : null;
    const want = !!uid && list.length > 0 && inboxFailed !== uid;
    if (inbox && (!want || inboxUser !== uid)) {
      inbox.leave();
      inbox = null;
      inboxUser = null;
    }
    if (!want || inbox) return;
    const ch = Realtime.channel(`user:${uid}`, { key: uid, token: () => Account.token(), presence: false });
    inbox = ch;
    inboxUser = uid;
    ch.on('broadcast', (event, p) => {
      if (inbox !== ch) return;
      if (event === 'invite') onInvite(p);
      else if (event === 'friend') onFriendEvent(p);
    });
    ch.on('status', (s) => { if (s === 'joined' && inbox === ch) checkInbox(); }); // rattrape ce qui a été manqué
    ch.join().then((r) => {
      if (r.ok || inbox !== ch) return;
      console.warn('👥 Canal des invitations :', r.reason);
      inboxFailed = uid;
      ch.leave();
      inbox = null;
      inboxUser = null;
    });
  }

  // Demande reçue / acceptée : la liste rechargée dit ce qui a changé (toast + nouvelle, voir detectChanges)
  function onFriendEvent() {
    refresh();
  }

  /* ---------- Invitation reçue ---------- */
  function onInvite(p) {
    const inv = cleanInvite(p);
    if (!inv || seen.has(inv.id)) return;
    seen.add(inv.id);
    if (typeof Moderation !== 'undefined' && Moderation.isBlocked(inv.from)) { // joueur bloqué : ignorée
      dismiss(inv);
      return;
    }
    if (typeof Online !== 'undefined' && Online.room() === inv.room) { // déjà dans cette salle
      dismiss(inv);
      return;
    }
    invites = [inv, ...invites.filter((x) => x.from !== inv.from)].slice(0, 5);
    render();
    if (document.visibilityState === 'hidden') notify(inv);
    showBanner(inv);
  }

  function showBanner(inv) {
    shown = inv;
    el.bAv.textContent = inv.avatar;
    el.bTitle.textContent = T.inviteTitle(inv.pseudo);
    el.bSub.textContent = T.inviteSub;
    el.banner.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.banner.classList.add('open')));
    Sound.play('special');
    Core.vibrate([40, 60, 40]);
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { if (shown === inv) hideBanner(); }, INVITE_TTL);
  }

  function hideBanner() {
    shown = null;
    clearTimeout(bannerTimer);
    el.banner.classList.remove('open');
    setTimeout(() => { if (!shown) el.banner.hidden = true; }, 250);
  }

  // Invitation traitée (acceptée ou refusée) : retirée de la boîte et de la barre de notifications
  function dismiss(inv) {
    invites = invites.filter((x) => x.id !== inv.id);
    render();
    if (ready()) Account.rpc('invite_dismiss', { p_id: inv.id }).catch(() => { /* expirera toute seule */ });
    const LN = plugin();
    if (LN) LN.cancel({ notifications: [{ id: NOTIF_BASE + (inv.id % 500) }] }).catch(() => { /* ignoré */ });
  }

  async function accept(inv) {
    if (shown && shown.id === inv.id) hideBanner();
    dismiss(inv);
    if (Date.now() - inv.got > INVITE_TTL) return;
    const active = $('.screen.active');
    const playing = active && ['screen-single', 'screen-duel', 'screen-kelma'].includes(active.id);
    const otherRoom = typeof Online !== 'undefined' && Online.room() && Online.room() !== inv.room;
    if ((playing || otherRoom) && !(await Core.ask(T.joinAsk))) return;
    Sound.unlock();
    App.home();
    Online.openLink(inv.room);
  }

  /* ---------- Notification (appli en arrière-plan) ---------- */
  const plugin = () => (Core.isNative() && window.Capacitor && window.Capacitor.Plugins
    && window.Capacitor.Plugins.LocalNotifications) || null;

  async function notify(inv) {
    const LN = plugin();
    if (LN) {
      try {
        const perm = await LN.checkPermissions();
        if (perm.display !== 'granted') return;
        await LN.schedule({
          notifications: [{
            id: NOTIF_BASE + (inv.id % 500),
            title: T.notifTitle(inv.pseudo),
            body: T.notifBody,
            smallIcon: 'ic_stat_karta',
            iconColor: '#E70013',
            extra: { open: 'room', id: inv.id, room: inv.room, from: inv.from, pseudo: inv.pseudo, avatar: inv.avatar },
          }],
        });
      } catch (_) { /* notifications indisponibles : le bandeau reste affiché au retour */ }
      return;
    }
    // Navigateur : seulement si le joueur a déjà autorisé les notifications du site
    if (typeof Notification === 'function' && Notification.permission === 'granted') {
      try {
        const n = new Notification(T.notifTitle(inv.pseudo), { body: T.notifBody, icon: 'icon.svg', tag: `invite-${inv.from}` });
        n.onclick = () => {
          window.focus();
          n.close();
          accept(inv);
        };
      } catch (_) { /* ignoré */ }
    }
  }

  // Une seule fois, juste après avoir un ami : on propose les notifications (appli seulement)
  async function offerNotifications() {
    const LN = plugin();
    if (!LN || store.get('friends.notifAsked', false)) return;
    try {
      const perm = await LN.checkPermissions();
      if (perm.display === 'granted') return;
      store.set('friends.notifAsked', true);
      if (!(await Core.ask(T.notifAsk))) return;
      await LN.requestPermissions();
    } catch (_) { /* ignoré */ }
  }

  if (plugin()) {
    try {
      plugin().addListener('localNotificationActionPerformed', (e) => {
        const x = e && e.notification && e.notification.extra;
        if (!x || x.open !== 'room') return;
        const inv = cleanInvite(x);
        if (!inv) return;
        if (started) accept(inv);
        else pendingOpen = inv;
      });
    } catch (_) { /* ignoré */ }
  }

  /* ---------- Actions ---------- */
  function busy(on) {
    el.add.disabled = on;
    el.add.setAttribute('aria-busy', String(on));
  }

  /* ---- 🔎 Recherche : dès 2 lettres, liste de joueurs → on choisit son ami (supabase/maj/50-recherche-amis.sql) ---- */
  const SEARCH_DELAY = 300;
  // Même clé que pseudo_key() côté serveur : minuscules, أ إ آ ٱ = ا, ى = ي, ة = ه, sans ـ
  const key = (s) => clean(s, 40).toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ـ/g, '');
  let results = [];
  let searchSeq = 0;
  let searchTimer = null;
  let searchOff = false; // recherche pas encore installée (SQL 50) : ajout par pseudo exact, comme avant

  function clearResults() {
    clearTimeout(searchTimer);
    searchSeq += 1;
    results = [];
    el.results.hidden = true;
    el.results.replaceChildren();
    el.hint.hidden = true;
  }

  async function search(raw) {
    const q = clean(raw, 16);
    const seq = ++searchSeq;
    if (key(q).length < 2) {
      clearResults();
      return;
    }
    el.hint.textContent = T.searching;
    el.hint.hidden = false;
    try {
      const data = await Account.rpc('friends_search', { p_query: q });
      if (seq !== searchSeq) return; // une saisie plus récente a déjà relancé la recherche
      results = (Array.isArray(data) ? data : []).map((r) => {
        if (!r || typeof r !== 'object') return null;
        const id = clean(r.id, 64);
        const status = ['none', ...STATUSES].includes(r.status) ? r.status : null;
        if (!id || !status) return null;
        return {
          id, status, pseudo: clean(r.pseudo, 16) || '؟', avatar: clean(r.avatar, 8) || '🙂', governorate: clean(r.governorate, 20),
        };
      }).filter(Boolean);
      renderResults();
    } catch (e) {
      if (seq !== searchSeq) return;
      if (errText(e) === T.errors.setup) {
        searchOff = true; // ancienne base : on garde l'ajout par pseudo exact
        el.hint.hidden = true;
        return;
      }
      el.hint.hidden = true;
      el.msg.textContent = errText(e);
    }
  }

  function renderResults() {
    el.hint.textContent = results.length ? T.pick : T.noResult;
    el.hint.hidden = false;
    el.results.hidden = !results.length;
    el.results.replaceChildren(...results.map((r) => {
      let action;
      if (r.status === 'none') action = button(T.addOne, 'play', () => addResult(r), `${T.addOne} ${r.pseudo}`);
      else if (r.status === 'incoming') action = button(T.accept, 'yes', () => respond(r, true).then(() => markResult(r, 'friend')));
      else action = node('span', 'fr-state', r.status === 'friend' ? T.already : T.pending);
      const li = row(r, [action], r, 'search');
      const gov = r.governorate && L.governorates[r.governorate];
      if (gov) li.querySelector('.nm').append(node('small', 'fr-sub', `📍 ${gov}`));
      return li;
    }));
  }

  function markResult(r, status) {
    results = results.map((x) => (x.id === r.id ? { ...x, status } : x));
    renderResults();
  }

  async function addResult(r) {
    el.msg.textContent = '';
    try {
      const res = await Account.rpc('friend_add', { p_user: r.id });
      markResult(r, res && res.status === 'friend' ? 'friend' : 'outgoing');
      afterAdd(res);
    } catch (e) {
      el.msg.textContent = errText(e);
    }
  }

  // « 🔎 لوّج » / Entrée : un seul joueur trouvé ou nom identique → on l'ajoute ; sinon on (re)cherche
  function submit() {
    const raw = el.input.value;
    el.msg.textContent = '';
    if (key(raw).length < 2) {
      el.msg.textContent = T.tooShort;
      return;
    }
    if (searchOff) {
      add(raw);
      return;
    }
    const exact = results.filter((r) => key(r.pseudo) === key(raw));
    const only = exact.length === 1 ? exact[0] : results.length === 1 ? results[0] : null;
    if (only && only.status === 'none') {
      addResult(only);
      return;
    }
    clearTimeout(searchTimer);
    search(raw);
  }

  // Ajout par pseudo exact (si la recherche n'est pas encore installée sur la base)
  async function add(raw) {
    const pseudo = clean(raw, 16);
    el.msg.textContent = '';
    if (pseudo.length < 2) {
      el.msg.textContent = T.tooShort;
      return;
    }
    busy(true);
    try {
      const r = await Account.rpc('friend_add', { p_pseudo: pseudo });
      el.input.value = '';
      afterAdd(r);
    } catch (e) {
      el.msg.textContent = errText(e);
    } finally {
      busy(false);
    }
  }

  // Depuis une salle : « ➕ » sur un joueur
  async function addById(id) {
    try {
      afterAdd(await Account.rpc('friend_add', { p_user: id }));
      return true;
    } catch (e) {
      Core.toast(errText(e));
      return false;
    }
  }

  function afterAdd(r) {
    const name = clean(r && r.pseudo, 16) || '؟';
    if (r && r.status === 'friend') {
      Core.toast(T.nowFriends(name));
      Sound.play('correct');
      offerNotifications();
    } else {
      Core.toast(T.sent(name));
      Sound.play('pick');
    }
    refresh();
  }

  async function respond(f, yes) {
    try {
      await Account.rpc('friend_respond', { p_user: f.id, p_accept: !!yes });
      if (yes) {
        Core.toast(T.nowFriends(f.pseudo));
        Sound.play('correct');
        offerNotifications();
      }
    } catch (e) {
      Core.toast(errText(e));
    }
    refresh();
  }

  async function remove(f) {
    if (f.status === 'friend' && !(await Core.ask(T.removeAsk(f.pseudo)))) return;
    try {
      await Account.rpc('friend_remove', { p_user: f.id });
    } catch (e) {
      Core.toast(errText(e));
    }
    refresh();
  }

  // Inviter un ami dans la salle → true si l'invitation est partie
  async function invite(id, room) {
    const f = list.find((x) => x.id === id);
    try {
      await Account.rpc('invite_friend', { p_user: id, p_room: room });
      Core.toast(T.inviteSent(f ? f.pseudo : '؟'));
      return true;
    } catch (e) {
      Core.toast(errText(e));
      return false;
    }
  }

  /* ---------- Affichage ---------- */
  const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function button(label, cls, onClick, aria) {
    const b = node('button', `fr-btn ${cls}`, label);
    b.type = 'button';
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.disabled = true;
      Promise.resolve(onClick()).finally(() => { b.disabled = false; });
    });
    return b;
  }

  function row(f, actions, user = f, context = 'friends') {
    const li = node('li', 'on-pl fr-row');
    li.append(node('span', 'av', f.avatar), node('span', 'nm', f.pseudo), ...actions);
    // ⋯ = 🚩 signaler / 🚫 bloquer (js/moderation.js)
    if (user && user.id && typeof Moderation !== 'undefined') li.append(Moderation.button(user, { context }));
    return li;
  }

  function section(label, items) {
    const box = node('div', 'fr-section');
    const ul = node('ul', 'on-players');
    ul.append(...items);
    box.append(node('p', 'on-label', label), ul);
    return box;
  }

  function render() {
    renderBadge();
    if (typeof Online !== 'undefined') Online.friendsChanged();
    if (typeof Social !== 'undefined' && $('#screen-profile').classList.contains('active')) Social.renderProfile();
    if (!ready()) {
      el.notifs.replaceChildren();
      el.lists.replaceChildren();
      return;
    }
    const incoming = list.filter((f) => f.status === 'incoming');
    const friends = list.filter((f) => f.status === 'friend');
    const outgoing = list.filter((f) => f.status === 'outgoing');

    // 🔔 Notifications : invitations à jouer, demandes reçues, nouvelles
    const top = [];
    if (invites.length) {
      top.push(section(T.invitesTitle, invites.map((inv) => row(inv, [
        button(T.join, 'play', () => accept(inv)),
        button('✕', 'no', () => dismiss(inv), T.later),
      ], inv.from ? { id: inv.from, pseudo: inv.pseudo, avatar: inv.avatar } : null, 'invite'))));
    }
    if (incoming.length) {
      top.push(section(T.requests, incoming.map((f) => row(f, [
        button(T.accept, 'yes', () => respond(f, true)),
        button('✕', 'no', () => respond(f, false), T.decline),
      ]))));
    }
    const items = news();
    if (items.length) {
      const seenAt = store.get(seenKey(), 0);
      const box = section(T.newsTitle, items.map((x) => {
        const li = node('li', `on-pl fr-row fr-news${x.at > seenAt ? ' fresh' : ''}`);
        li.append(node('span', 'av', x.avatar), node('span', 'nm', T.newsAccepted(x.pseudo)));
        return li;
      }));
      const clear = button(T.newsClear, 'no fr-clear', () => {
        store.set(newsKey(), []);
        render();
      });
      box.querySelector('.on-label').append(clear);
      top.push(box);
    }
    el.notifs.replaceChildren(...top);

    // 👥 Mes amis (« 🎮 العب ») et demandes envoyées
    const parts = [section(T.list, friends.length
      ? friends.map((f) => row(f, [
        button(T.play, 'play', () => Online.playWith(f.id)),
        button('✕', 'no', () => remove(f), `${T.remove} ${f.pseudo}`),
      ]))
      : [node('li', 'fr-empty', T.empty)])];
    if (outgoing.length) {
      parts.push(section(T.outgoing, outgoing.map((f) => row(f, [
        button('✕', 'no', () => remove(f), `${T.remove} ${f.pseudo}`),
      ]))));
    }
    // 🚫 Joueurs bloqués : on peut retirer le blocage
    const blockedList = typeof Moderation !== 'undefined' ? Moderation.list() : [];
    if (blockedList.length) {
      const M = L.moderation;
      parts.push(section(M.listTitle, blockedList.map((b) => {
        const li = node('li', 'on-pl fr-row fr-blocked');
        li.append(node('span', 'av', '🚫'), node('span', 'nm', b.pseudo),
          button(M.unblockShort, '', () => Moderation.unblock(b), `${M.unblock} · ${b.pseudo}`));
        return li;
      })));
    }
    el.lists.replaceChildren(...parts);
  }

  // Ce qui attend : pastille du bouton 👤 de l'accueil + bande « 🔔 … » sous le titre (→ menu « 👤 حسابي »)
  function renderBadge() {
    const P = L.profile;
    const nInv = ready() ? invites.length : 0;
    const nReq = ready() ? requests : 0;
    const nNews = ready() ? unseenNews() : 0;
    const n = nInv + nReq + nNews;
    el.homeBadge.textContent = n > 9 ? '9+' : String(n);
    el.homeBadge.hidden = n === 0;
    const parts = [nInv && P.nInvites(nInv), nReq && P.nRequests(nReq), nNews && P.nNews(nNews)].filter(Boolean);
    el.notice.textContent = parts.length ? P.notice(parts) : '';
    el.notice.hidden = !parts.length;
    el.notice.classList.toggle('invite', nInv > 0);
  }

  /* ---------- Écran « 👥 صحابي » ---------- */
  function open() {
    if (!enabled()) return;
    if (!ready()) {
      Core.toast(T.needAccount);
      Social.openAccount();
      return;
    }
    el.input.value = '';
    el.msg.textContent = '';
    clearResults();
    render();
    Core.showScreen('screen-friends');
    refresh();
  }

  // Menu « 👤 حسابي » ouvert : notifications à jour ; les nouvelles sont vues (encore en vert cette fois-ci)
  function onProfileOpen() {
    if (!ready()) return;
    render();
    store.set(seenKey(), Date.now());
    renderBadge();
    refresh();
    checkInbox();
  }

  /* ---------- Démarrage ---------- */
  function init() {
    el.title.textContent = T.title;
    el.lead.textContent = T.lead;
    el.back.textContent = T.back;
    el.addLabel.textContent = T.addLabel;
    el.input.placeholder = T.addPh;
    el.add.textContent = T.add;
    el.bGo.textContent = T.join;
    el.bNo.textContent = T.later;
    el.notice.addEventListener('click', () => {
      Sound.play('pick');
      Social.openProfile();
    });
    el.back.addEventListener('click', () => Social.openProfile());
    el.form.addEventListener('submit', (e) => {
      e.preventDefault();
      submit();
    });
    el.input.addEventListener('input', () => {
      el.msg.textContent = '';
      clearTimeout(searchTimer);
      if (searchOff) return;
      if (key(el.input.value).length < 2) {
        clearResults();
        return;
      }
      searchTimer = setTimeout(() => search(el.input.value), SEARCH_DELAY);
    });
    el.bGo.addEventListener('click', () => { if (shown) accept(shown); });
    el.bNo.addEventListener('click', () => {
      if (!shown) return;
      const inv = shown;
      hideBanner();
      dismiss(inv);
    });
    started = true;
    renderBadge();
    // Joueur bloqué / débloqué : listes à jour, invitation de ce joueur retirée
    if (typeof Moderation !== 'undefined') {
      Moderation.onChange(() => {
        invites.filter((x) => Moderation.isBlocked(x.from)).forEach((x) => {
          if (shown && shown.id === x.id) hideBanner();
          dismiss(x);
        });
        if (results.length) {
          results = results.filter((r) => !Moderation.isBlocked(r.id));
          renderResults();
        }
        render();
      });
    }
    if (!enabled()) return;

    // Connexion / déconnexion / autre compte : on recharge (pas à chaque partie envoyée)
    Account.onChange(() => {
      const uid = ready() ? Account.userId() : null;
      if (uid === lastUser) return;
      lastUser = uid;
      refresh();
      checkInbox();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkInbox();
    });
    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && !(inbox && inbox.status === 'joined')) checkInbox();
    }, POLL_MS);

    lastUser = ready() ? Account.userId() : null;
    refresh();
    checkInbox();
    if (pendingOpen) {
      const inv = pendingOpen;
      pendingOpen = null;
      accept(inv);
    }
  }

  return {
    init,
    open,
    onProfileOpen,
    refresh,
    ready,
    invite,
    addById,
    accepted: () => list.filter((f) => f.status === 'friend'),
    known: (id) => list.some((f) => f.id === id),
    bannerOpen: () => !!shown,
    closeBanner: () => {
      if (!shown) return;
      const inv = shown;
      hideBanner();
      dismiss(inv);
    },
  };
})();

