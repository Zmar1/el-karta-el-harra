/**
 * 👥 Amis & invitations directes au jeu en ligne (sans lien ni code).
 *
 *  - Amis : ajout par pseudo (ou « ➕ » sur un joueur d'une salle), l'autre accepte. Section « 👥 صحابك »
 *    du menu en ligne : demandes reçues, amis (« 🎮 العب » = salle créée + invitation), demandes envoyées.
 *  - Invitation : « 📨 ادعيه » dans le salon (ou « 🎮 العب ») → l'ami reçoit un bandeau « X يستدعيك »
 *    sur n'importe quel écran (notification Android si l'appli est en arrière-plan) → « يلّا ندخل » = il
 *    entre directement dans la salle.
 *  - Réception : canal Realtime privé « user:<mon id> » (seul le serveur y écrit) + vérification de la boîte
 *    (my_inbox) à l'ouverture, au retour dans l'appli et toutes les minutes si le canal n'est pas connecté.
 *  - Serveur : supabase/maj/49-amis-invitations.sql (toutes les règles et l'anti-spam y sont).
 */
const Friends = (() => {
  'use strict';

  const { $, store } = Core;
  const T = L.friends;
  const POLL_MS = 60 * 1000;
  const INVITE_TTL = 10 * 60 * 1000;   // une invitation n'est plus proposée après 10 min
  const NOTIF_BASE = 4200;             // identifiants des notifications d'invitation : 4200 → 4699
  const STATUSES = ['friend', 'incoming', 'outgoing'];

  const el = {
    box: $('#on-friends'),
    title: $('#fr-title'),
    lead: $('#fr-lead'),
    form: $('#fr-form'),
    input: $('#fr-pseudo'),
    add: $('#fr-add'),
    msg: $('#fr-msg'),
    lists: $('#fr-lists'),
    banner: $('#invite'),
    bAv: $('#invite-av'),
    bTitle: $('#invite-title'),
    bSub: $('#invite-sub'),
    bGo: $('#invite-go'),
    bNo: $('#invite-no'),
    entryTag: $('#online-entry-tag'),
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
      requests = list.filter((f) => f.status === 'incoming').length;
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

  function onFriendEvent(p) {
    const name = clean(p && p.pseudo, 16) || '؟';
    if (p && p.kind === 'request') {
      Core.toast(T.requestFrom(name));
      Sound.play('pick');
    } else if (p && p.kind === 'accepted') {
      Core.toast(T.accepted(name));
      Sound.play('correct');
    }
    refresh();
  }

  /* ---------- Invitation reçue ---------- */
  function onInvite(p) {
    const inv = cleanInvite(p);
    if (!inv || seen.has(inv.id)) return;
    seen.add(inv.id);
    if (typeof Online !== 'undefined' && Online.room() === inv.room) { // déjà dans cette salle
      dismiss(inv);
      return;
    }
    invites = [inv, ...invites.filter((x) => x.from !== inv.from)].slice(0, 5);
    renderBadge();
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
    renderBadge();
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

  function row(f, actions) {
    const li = node('li', 'on-pl fr-row');
    li.append(node('span', 'av', f.avatar), node('span', 'nm', f.pseudo), ...actions);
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
    if (!el.box) return;
    el.box.hidden = !ready();
    if (el.box.hidden) return;
    const incoming = list.filter((f) => f.status === 'incoming');
    const friends = list.filter((f) => f.status === 'friend');
    const outgoing = list.filter((f) => f.status === 'outgoing');
    const parts = [];
    if (incoming.length) {
      parts.push(section(T.requests, incoming.map((f) => row(f, [
        button(T.accept, 'yes', () => respond(f, true)),
        button('✕', 'no', () => respond(f, false), T.decline),
      ]))));
    }
    parts.push(section(T.list, friends.length
      ? friends.map((f) => row(f, [
        button(T.play, 'play', () => Online.playWith(f.id)),
        button('✕', 'no', () => remove(f), `${T.remove} ${f.pseudo}`),
      ]))
      : [node('li', 'fr-empty', T.empty)]));
    if (outgoing.length) {
      parts.push(section(T.outgoing, outgoing.map((f) => row(f, [
        button('✕', 'no', () => remove(f), `${T.remove} ${f.pseudo}`),
      ]))));
    }
    el.lists.replaceChildren(...parts);
  }

  // Pastille sur le bandeau « 🌐 العب أونلاين » de l'accueil : demandes d'amis + invitations en attente
  function renderBadge() {
    if (!el.entryTag) return;
    const n = requests + invites.length;
    el.entryTag.textContent = n ? T.badge(n) : L.online.entryTag;
    el.entryTag.classList.toggle('alert', n > 0);
  }

  /* ---------- Démarrage ---------- */
  function init() {
    el.title.textContent = T.title;
    el.lead.textContent = T.lead;
    el.input.placeholder = T.addPh;
    el.add.textContent = T.add;
    el.bGo.textContent = T.join;
    el.bNo.textContent = T.later;
    el.form.addEventListener('submit', (e) => {
      e.preventDefault();
      add(el.input.value);
    });
    el.input.addEventListener('input', () => { el.msg.textContent = ''; });
    el.bGo.addEventListener('click', () => { if (shown) accept(shown); });
    el.bNo.addEventListener('click', () => {
      if (!shown) return;
      const inv = shown;
      hideBanner();
      dismiss(inv);
    });
    started = true;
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

