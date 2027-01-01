/**
 * Interface des comptes et des classements :
 *  - bouton « 👤 » de l'accueil (avatar du joueur, pastille rouge = notifications) → menu « 👤 حسابي » ;
 *  - menu « 👤 حسابي » : carte du joueur (avatar, ولاية, niveau, XP), notifications (js/friends.js),
 *    accès à « 👥 صحابي » et « 🏆 الترتيب », réglages du compte (modifier, se déconnecter, supprimer) ;
 *  - fenêtre du compte : seulement pour se connecter (e-mail + code à 6 chiffres, ou Google) et choisir
 *    pseudo / avatar / ولاية ;
 *  - écran « 🏆 الترتيب » : défi du jour, semaine, ولايات ;
 *  - fin de partie (solo, défi du jour) : XP gagnée et rang, ou invitation à entrer au classement.
 * La logique (connexion, envoi des parties, file d'attente hors ligne) est dans js/account.js.
 */
const Social = (() => {
  'use strict';

  const { $, $$, store } = Core;
  const RESEND_DELAY = 60;            // secondes avant de pouvoir redemander un code
  const PENDING_TTL = 60 * 60 * 1000; // un code reçu par e-mail reste valable 1 h
  const LATE_PLAY = 15 * 60 * 1000;   // une partie finie avant de se connecter compte encore 15 min
  const P = L.profile;

  const el = {
    homeAvatar: $('#home-avatar'),
    homeAvatarIco: $('#home-avatar-ico'),
    sheet: $('#account'),
    close: $('#acc-close'),
    title: $('#acc-title'),
    views: $$('#account .acc-view'),
    lead: $('#acc-lead'),
    emailForm: $('#acc-email-form'),
    email: $('#acc-email'),
    send: $('#acc-send'),
    googleBox: $('#acc-google-box'),
    or: $('#acc-or'),
    google: $('#acc-google'),
    googleLabel: $('#acc-google-label'),
    codeLead: $('#acc-code-lead'),
    codeForm: $('#acc-code-form'),
    code: $('#acc-code'),
    verify: $('#acc-verify'),
    resend: $('#acc-resend'),
    change: $('#acc-change'),
    profileForm: $('#acc-profile-form'),
    pseudo: $('#acc-pseudo'),
    avatarLabel: $('#acc-avatar-label'),
    avatars: $('#acc-avatars'),
    govLabel: $('#acc-gov-label'),
    gov: $('#acc-gov'),
    save: $('#acc-save'),
    termsBox: $('#acc-terms-box'),
    terms: $('#acc-terms'),
    termsLabel: $('#acc-terms-label'),
    termsLink: $('#acc-terms-link'),
    meAvatar: $('#acc-me-avatar'),
    mePseudo: $('#acc-me-pseudo'),
    meSub: $('#acc-me-sub'),
    level: $('#acc-level'),
    xp: $('#acc-xp'),
    xpBar: $('#acc-xp-bar'),
    next: $('#acc-next'),
    edit: $('#acc-edit'),
    signout: $('#acc-signout'),
    del: $('#acc-delete'),
    error: $('#acc-error'),
    back: $('#ranking-back'),
    rTitle: $('#ranking-title'),
    tabs: $$('#ranking-tabs button'),
    sub: $('#ranking-sub'),
    list: $('#ranking-list'),
    me: $('#ranking-me'),
    join: $('#ranking-join'),
    endScreen: $('#screen-end'),
    endRank: $('#end-rank'),
    endSocial: $('#end-social'),
    // Menu « 👤 حسابي »
    profile: $('#screen-profile'),
    pfBack: $('#profile-back'),
    pfGuest: $('#pf-guest'),
    pfGuestTitle: $('#pf-guest-title'),
    pfGuestLead: $('#pf-guest-lead'),
    pfSignin: $('#pf-signin'),
    pfMe: $('#pf-me'),
    pfFriends: $('#pf-friends'),
    pfFriendsLabel: $('#pf-friends-label'),
    pfFriendsSub: $('#pf-friends-sub'),
    pfRanking: $('#pf-ranking'),
    pfRankingLabel: $('#pf-ranking-label'),
    pfRankingSub: $('#pf-ranking-sub'),
    pfActions: $('#pf-actions'),
    pfPrivacy: $('#pf-privacy'),
  };

  let pendingEmail = '';
  let resendAt = 0;
  let resendTimer = null;
  let avatar = L.avatars[0];
  let tab = 'week';
  let back = 'screen-home';
  let loadId = 0;
  let unsent = null; // partie solo finie sans compte : comptée si on se connecte dans la foulée
  let verifying = false; // code en cours de vérification (la suite est gérée par le formulaire)

  const span = (cls, text) => {
    const s = document.createElement('span');
    s.className = cls;
    if (text !== undefined) s.textContent = text;
    return s;
  };

  function busy(btn, on) {
    btn.disabled = on;
    btn.setAttribute('aria-busy', String(on));
  }

  function showError(e) {
    el.error.textContent = L.account.errors[Account.errorKey(e)] || L.account.errors.generic;
  }

  /* ---------- Accueil : bouton « 👤 » (en haut) ---------- */
  function renderHome() {
    const st = Account.state();
    el.homeAvatar.hidden = !st.enabled;
    if (!st.enabled) return;
    const p = st.profile;
    el.homeAvatarIco.textContent = p ? p.avatar : '👤';
    el.homeAvatar.classList.toggle('guest', !p);
    el.homeAvatar.setAttribute('aria-label', p ? `${P.title} · ${p.pseudo}` : P.title);
    if (el.profile.classList.contains('active')) renderProfile();
  }

  /* ---------- Menu « 👤 حسابي » ---------- */
  function renderProfile() {
    const st = Account.state();
    const p = st.profile;
    el.pfGuest.hidden = !!p;
    el.pfMe.hidden = !p;
    el.pfActions.hidden = !st.signedIn;
    el.edit.hidden = !p;
    if (p) renderMe();
    el.pfGuestLead.textContent = st.signedIn ? P.finishLead : P.guestLead;
    el.pfSignin.textContent = st.signedIn ? P.finish : P.signin;
    const friends = typeof Friends !== 'undefined' ? Friends.accepted().length : 0;
    el.pfFriendsSub.textContent = P.friendsSub(friends);
  }

  function openProfile() {
    if (!Account.enabled) return;
    renderProfile();
    Core.showScreen('screen-profile');
    if (typeof Friends !== 'undefined') Friends.onProfileOpen(); // notifications à jour, nouvelles vues
  }

  /* ---------- Fenêtre du compte ---------- */
  const visibleView = () => (el.views.find((v) => !v.hidden) || {}).dataset;

  function currentView() {
    const st = Account.state();
    if (!st.signedIn) return pendingEmail ? 'code' : 'signin';
    return st.profile ? 'me' : 'profile';
  }

  function showView(name) {
    el.views.forEach((v) => { v.hidden = v.dataset.view !== name; });
    el.error.textContent = '';
    el.title.textContent = {
      signin: L.account.titleSignin, code: L.account.titleCode, profile: L.account.titleProfile, me: L.account.titleMe,
    }[name];
    // Application (Android/iOS) : Google refuse la connexion dans une WebView et le retour irait sur le site →
    // seulement le code par e-mail (Apple exige aussi « Sign in with Apple » dès qu'un login tiers est proposé)
    if (name === 'signin') el.googleBox.hidden = !Account.state().google || Core.isNative();
    if (name === 'code') {
      el.codeLead.textContent = L.account.leadCode(pendingEmail);
      el.code.value = '';
      tickResend();
    }
    if (name === 'profile') renderProfileForm();
    if (name === 'me') renderMe();
  }

  function openAccount(view = null) {
    if (!Account.enabled) return;
    const v = view || currentView();
    // Déjà connecté avec un profil : tout est dans le menu « 👤 حسابي »
    if (v === 'me') {
      if (!el.sheet.hidden) closeAccount();
      openProfile();
      return;
    }
    showView(v);
    el.sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.sheet.classList.add('open')));
  }

  // Connexion terminée (profil prêt) : la fenêtre se ferme, l'écran en cours se met à jour
  function signedInDone(pseudo) {
    closeAccount();
    Core.toast(L.account.welcome(pseudo));
    renderHome();
    afterSignIn();
  }

  function closeAccount() {
    el.sheet.classList.remove('open');
    clearInterval(resendTimer);
    setTimeout(() => { el.sheet.hidden = true; }, 250);
  }

  function setPending(email) {
    pendingEmail = email;
    store.set('pendingEmail', email ? { email, at: Date.now() } : null);
  }

  // Un code déjà envoyé à cette adresse est encore valable : inutile d'en renvoyer un
  function hasFreshCode(email) {
    const p = store.get('pendingEmail', null);
    return !!(p && p.email === email && Date.now() - p.at < PENDING_TTL);
  }

  function tickResend() {
    clearInterval(resendTimer);
    const update = () => {
      const left = Math.ceil((resendAt - Date.now()) / 1000);
      el.resend.disabled = left > 0;
      el.resend.textContent = left > 0 ? L.account.resendIn(left) : L.account.resend;
      if (left <= 0) clearInterval(resendTimer);
    };
    update();
    resendTimer = setInterval(update, 1000);
  }

  function renderProfileForm() {
    const st = Account.state();
    const p = st.profile;
    el.pseudo.placeholder = L.account.pseudoPh;
    if (p) el.pseudo.value = p.pseudo;
    if (p) avatar = p.avatar;
    el.avatars.innerHTML = '';
    L.avatars.forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-opt';
      b.textContent = a;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(a === avatar));
      b.addEventListener('click', () => {
        avatar = a;
        $$('.avatar-opt', el.avatars).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      });
      el.avatars.appendChild(b);
    });
    // ولايات par ordre alphabétique, « برّا تونس » à la fin
    el.gov.innerHTML = '';
    el.gov.add(new Option(L.account.governorateNone, ''));
    Object.entries(L.governorates)
      .filter(([id]) => id !== 'abroad')
      .sort((a, b) => a[1].localeCompare(b[1], 'ar'))
      .concat([['abroad', L.governorates.abroad]])
      .forEach(([id, name]) => el.gov.add(new Option(name, id)));
    el.gov.value = p && p.governorate ? p.governorate : '';
    // Création du profil : les règles de conduite sont à accepter (Apple 1.2 / Google)
    el.termsBox.hidden = !!p;
    el.terms.checked = false;
  }

  function renderMe() {
    const st = Account.state();
    const p = st.profile;
    if (!p) return;
    el.meAvatar.textContent = p.avatar;
    el.mePseudo.textContent = p.pseudo;
    el.meSub.textContent = [p.governorate ? `📍 ${L.governorates[p.governorate]}` : '', st.email].filter(Boolean).join(' · ');
    el.level.textContent = `${st.level.icon} ${st.level.name}`;
    el.xp.textContent = L.account.xp(p.xp);
    el.xpBar.style.width = `${Math.round(st.level.progress * 100)}%`;
    el.next.textContent = st.level.next ? L.account.next(st.level.next.xp - p.xp, st.level.next) : L.account.maxLevel;
    // Échelle des niveaux : 🥉 برونزي · 🥈 فضّي · 🥇 ذهبي, avec les points qui restent pour chacun
    const A = L.account;
    $('#acc-ladder-title').textContent = A.ladderTitle;
    $('#acc-ladder').replaceChildren(...L.levelsXp.map((lvl, i) => {
      const li = document.createElement('li');
      const reached = p.xp >= lvl.xp;
      const current = i === st.level.index;
      li.className = ['ladder-step', reached && 'reached', current && 'current'].filter(Boolean).join(' ');
      li.append(span('lad-ico', lvl.icon), span('lad-name', lvl.name), span('lad-from', A.ladder.from(lvl.xp)),
        span('lad-state', current ? A.ladder.here : reached ? A.ladder.done : A.ladder.left(lvl.xp - p.xp)));
      return li;
    }));
  }

  // Juste après la connexion / création du profil : la partie et le défi du jour déjà joués comptent
  function afterSignIn() {
    syncDaily();
    if (unsent && Date.now() - unsent.at < LATE_PLAY && Account.state().profile) {
      const play = unsent.play;
      unsent = null;
      if (el.endScreen.classList.contains('active')) afterGame(play);
      else Account.record(play);
    }
  }

  el.emailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.error.textContent = ''; // l'ancien message disparaît dès qu'on réessaie
    const email = el.email.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      el.error.textContent = L.account.errors.email;
      return;
    }
    // Déjà envoyé il y a moins d'1 h : on passe directement à la saisie du code (pas de 2ᵉ e-mail)
    if (hasFreshCode(email)) {
      setPending(email);
      showView('code');
      el.code.focus();
      Core.toast(L.account.alreadySent);
      return;
    }
    busy(el.send, true);
    try {
      await Account.sendCode(email);
      setPending(email);
      resendAt = Date.now() + RESEND_DELAY * 1000;
      showView('code');
      el.code.focus();
    } catch (err) {
      showError(err);
    } finally {
      busy(el.send, false);
    }
  });

  el.codeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.error.textContent = '';
    const code = el.code.value.replace(/\D/g, '');
    if (code.length < 6) {
      el.error.textContent = L.account.errors.code;
      return;
    }
    busy(el.verify, true);
    verifying = true;
    try {
      const st = await Account.verifyCode(pendingEmail, code);
      setPending('');
      if (st.profile) {
        signedInDone(st.profile.pseudo);
      } else {
        showView('profile');
        el.pseudo.focus();
      }
    } catch (err) {
      showError(err);
    } finally {
      verifying = false;
      busy(el.verify, false);
    }
  });

  el.resend.addEventListener('click', async () => {
    el.error.textContent = '';
    busy(el.resend, true);
    try {
      await Account.sendCode(pendingEmail);
      setPending(pendingEmail);
      resendAt = Date.now() + RESEND_DELAY * 1000;
    } catch (err) {
      showError(err);
    } finally {
      busy(el.resend, false);
      tickResend();
    }
  });

  el.change.addEventListener('click', () => {
    setPending('');
    showView('signin');
    el.email.focus();
  });

  el.google.addEventListener('click', () => {
    busy(el.google, true);
    Account.signInWithGoogle();
  });

  el.profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.error.textContent = '';
    const pseudo = el.pseudo.value.replace(/\s+/g, ' ').trim();
    if (pseudo.length < 2 || pseudo.length > 16) {
      el.error.textContent = L.account.errors.pseudoInvalid;
      return;
    }
    const first = !Account.state().profile;
    if (first && !el.terms.checked) {
      el.error.textContent = L.account.errors.terms;
      el.terms.focus();
      return;
    }
    busy(el.save, true);
    try {
      const p = await Account.saveProfile({ pseudo, avatar, governorate: el.gov.value });
      if (first) signedInDone(p.pseudo);
      else {
        closeAccount();
        Core.toast(L.account.saved);
        renderHome();
      }
    } catch (err) {
      showError(err);
    } finally {
      busy(el.save, false);
    }
  });

  el.edit.addEventListener('click', () => openAccount('profile'));
  el.signout.addEventListener('click', async () => {
    await Account.signOut();
    Core.toast(L.account.signedOut);
    closeAccount();
    renderHome();
  });
  el.del.addEventListener('click', async () => {
    const sure = await Core.ask({
      icon: '🗑️', title: L.account.delete, text: L.account.confirmDelete, ok: L.account.deleteOk, cancel: L.account.deleteCancel,
    });
    if (!sure) return;
    el.error.textContent = '';
    busy(el.del, true);
    try {
      await Account.deleteAccount();
      Core.toast(L.account.deleted);
      closeAccount();
      renderHome();
    } catch (err) {
      showError(err);
    } finally {
      busy(el.del, false);
    }
  });

  el.close.addEventListener('click', closeAccount);
  el.sheet.addEventListener('click', (e) => { if (e.target === el.sheet) closeAccount(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.sheet.hidden) closeAccount();
  });
  el.homeAvatar.addEventListener('click', () => {
    Sound.play('pick');
    openProfile();
  });
  el.pfBack.addEventListener('click', () => App.home());
  el.pfSignin.addEventListener('click', () => {
    Sound.play('pick');
    openAccount();
  });
  el.pfFriends.addEventListener('click', () => {
    Sound.play('pick');
    if (typeof Friends !== 'undefined') Friends.open();
  });
  el.pfRanking.addEventListener('click', () => {
    Sound.play('pick');
    openRanking('week');
  });

  /* ---------- Écran « 🏆 الترتيب » ---------- */
  const medal = (rank) => ['🥇', '🥈', '🥉'][rank - 1] || String(rank);

  function openRanking(which = tab) {
    if (!Account.enabled) return;
    const active = $('.screen.active');
    back = active && active.id !== 'screen-ranking' ? active.id : back;
    tab = which === 'gov' ? 'gov' : 'week'; // (onglet « اليوم » supprimé avec le défi du jour)
    Core.showScreen('screen-ranking');
    loadRanking();
  }

  function message(text, retry = false) {
    const li = document.createElement('li');
    li.className = 'ranking-msg';
    li.textContent = text;
    if (retry) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'link-btn';
      b.textContent = L.ranking.retry;
      b.addEventListener('click', loadRanking);
      li.appendChild(b);
    }
    return li;
  }

  async function loadRanking() {
    const id = ++loadId;
    const key = Core.dayKey();
    lastRanking = null;
    el.tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    el.sub.textContent = tab === 'daily' ? L.ranking.sub.daily(Core.dayNumber(key)) : L.ranking.sub[tab];
    el.list.replaceChildren(message(L.ranking.loading));
    el.me.hidden = true;
    el.join.hidden = true;
    try {
      const data = await Account.leaderboard(tab, key);
      if (id === loadId) renderRanking(data || {});
    } catch (_) {
      if (id === loadId) el.list.replaceChildren(message(L.ranking.error, true));
    }
  }

  function row(x, { mine, who, sub, points, small, user = null }) {
    const li = document.createElement('li');
    li.className = ['ranking-row', mine && 'me', x.rank <= 3 && `top${x.rank}`].filter(Boolean).join(' ');
    const id = span('id');
    id.append(span('name', who));
    if (sub) id.append(span('gov', sub));
    const person = span('who');
    if (x.avatar) person.append(span('av', x.avatar));
    person.append(id);
    const pts = span('pts');
    pts.append(span('val', L.points(points)));
    if (small) pts.append(span('small', small));
    li.append(span('rank', medal(x.rank)), person, pts);
    // ⋯ = 🚩 signaler / 🚫 bloquer ce joueur (js/moderation.js)
    if (user && typeof Moderation !== 'undefined') li.append(Moderation.button(user, { context: 'ranking' }));
    return li;
  }

  let lastRanking = null; // dernier classement affiché (ré-affiché si un joueur est bloqué / débloqué)

  function renderRanking(data) {
    lastRanking = data;
    const st = Account.state();
    const top = Array.isArray(data.top) ? data.top : [];
    const gov = (g) => (g ? L.governorates[g] || g : '');
    const blocked = (x) => !!x.id && !x.me && typeof Moderation !== 'undefined' && Moderation.isBlocked(x.id);
    el.list.replaceChildren(...(top.length ? top.map((x) => (tab === 'gov'
      ? row(x, {
        mine: x.governorate === data.mine, who: gov(x.governorate), points: x.points, small: L.ranking.players(x.players),
      })
      : row(blocked(x) ? { ...x, avatar: '🚫' } : x, {
        mine: !!x.me,
        who: blocked(x) ? L.moderation.hidden : x.pseudo,
        sub: blocked(x) ? '' : gov(x.governorate),
        points: tab === 'daily' ? x.score : x.points,
        small: tab === 'daily' ? '' : L.ranking.games(x.games),
        user: x.id && !x.me ? { id: x.id, pseudo: x.pseudo, avatar: x.avatar } : null,
      }))) : [message(L.ranking.empty[tab])]));

    let me = '';
    if (st.profile && tab === 'gov') {
      const mine = top.find((x) => x.governorate === data.mine);
      me = !data.mine ? L.ranking.noGov : mine ? L.ranking.meGov(mine.rank, gov(data.mine)) : L.ranking.notRanked;
    } else if (st.profile) {
      me = data.me ? L.ranking.me(data.me.rank, data.players) : L.ranking.notRanked;
    }
    el.me.textContent = me;
    el.me.hidden = !me;
    el.join.textContent = L.ranking.join;
    el.join.hidden = !!st.profile;
  }

  el.tabs.forEach((b) => b.addEventListener('click', () => {
    if (tab === b.dataset.tab) return;
    tab = b.dataset.tab;
    Sound.play('pick');
    loadRanking();
  }));
  el.back.addEventListener('click', () => {
    if (back === 'screen-home' || !$(`#${back}`)) App.home();
    else Core.showScreen(back);
  });
  el.join.addEventListener('click', () => openAccount());

  /* ---------- Fin de partie ---------- */
  function clearEnd() {
    el.endRank.hidden = true;
    el.endRank.textContent = '';
    el.endSocial.hidden = true;
    el.endSocial.onclick = null;
  }

  // play : partie à compter (solo / défi du jour) ; null = résultat déjà affiché (défi du jour déjà joué)
  function afterGame(play, hint = play && play.kind) {
    clearEnd();
    if (!Account.enabled) return;
    const st = Account.state();
    el.endSocial.hidden = false;
    if (!st.profile) {
      el.endSocial.textContent = L.endRank.join;
      el.endSocial.onclick = () => openAccount();
      if (play && play.kind === 'solo') unsent = { play, at: Date.now() };
      return;
    }
    el.endSocial.textContent = L.endRank.view;
    el.endSocial.onclick = () => openRanking('week');
    if (!play) return;
    el.endRank.hidden = false;
    el.endRank.textContent = L.endRank.sending;
    Account.record(play).then((r) => {
      if (!el.endScreen.classList.contains('active')) return;
      if (!r || r.status === 'duplicate') {
        el.endRank.hidden = true;
        return;
      }
      if (r.status === 'pending') {
        el.endRank.textContent = L.endRank.pending;
        return;
      }
      if (r.status === 'refused') {
        el.endRank.textContent = L.endRank.refused;
        return;
      }
      const res = r.result || {};
      const level = Account.state().level;
      el.endRank.textContent = play.kind === 'daily' && res.rank
        ? (res.inserted ? L.endRank.daily(res.rank, res.players, play.score) : L.endRank.already(res.rank, res.players))
        : L.endRank.solo(play.score, level);
      if (res.levelUp) {
        Core.toast(L.levelUp(res.levelUp));
        Core.launchConfetti();
      }
    });
  }

  // Défis du jour finis sur ce téléphone (aujourd'hui et hier) : envoyés une fois au classement
  function syncDaily() {
    if (!Account.state().profile) return;
    const days = [Core.dayKey(), Core.dayKey(new Date(Date.now() - 864e5))];
    Account.syncDaily(days.map((day) => ({ day, result: store.get(`daily.${day}`, null) })).filter((x) => x.result));
  }

  /* ---------- Démarrage ---------- */
  async function init() {
    $('#acc-privacy').textContent = L.account.privacy;
    el.lead.textContent = L.account.leadSignin;
    el.email.placeholder = L.account.emailPh;
    el.send.textContent = L.account.send;
    el.or.textContent = L.account.or;
    el.googleLabel.textContent = L.account.google;
    el.code.placeholder = L.account.codePh;
    el.verify.textContent = L.account.verify;
    el.change.textContent = L.account.changeEmail;
    el.avatarLabel.textContent = L.account.avatar;
    el.govLabel.textContent = L.account.governorate;
    el.save.textContent = L.account.save;
    el.termsLabel.textContent = L.account.terms;
    el.termsLink.textContent = L.account.termsLink;
    el.terms.addEventListener('change', () => { if (el.terms.checked) el.error.textContent = ''; });
    if (typeof Moderation !== 'undefined') {
      Moderation.onChange(() => { if (lastRanking && tab !== 'gov' && $('#screen-ranking').classList.contains('active')) renderRanking(lastRanking); });
    }
    el.edit.textContent = L.account.edit;
    el.signout.textContent = L.account.signout;
    el.del.textContent = L.account.delete;
    el.rTitle.textContent = L.ranking.title;
    el.back.textContent = L.ranking.back;
    el.tabs.forEach((b) => { $('b', b).textContent = L.ranking.tabs[b.dataset.tab]; });
    el.pfBack.textContent = P.back;
    el.pfGuestTitle.textContent = P.guestTitle;
    el.pfFriendsLabel.textContent = P.friends;
    el.pfRankingLabel.textContent = P.ranking;
    el.pfRankingSub.textContent = P.rankingSub;
    el.pfPrivacy.textContent = P.privacy;

    const pending = store.get('pendingEmail', null);
    if (pending && pending.email && Date.now() - pending.at < PENDING_TTL) {
      pendingEmail = pending.email;
      resendAt = pending.at + RESEND_DELAY * 1000;
    }

    Account.onChange((st) => {
      renderHome();
      if (el.sheet.hidden) return;
      const v = (visibleView() || {}).view;
      if ((v === 'signin' || v === 'code') && st.signedIn && !verifying) {
        // Connecté en cliquant sur le lien de l'e-mail (souvent dans un autre onglet) : on passe à la suite
        setPending('');
        if (st.profile) signedInDone(st.profile.pseudo);
        else showView('profile');
      }
    });
    renderHome();
    if (!Account.enabled) return;

    // Parties en attente : envoyées dès que le réseau revient
    window.addEventListener('online', () => Account.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') Account.flush();
    });

    const redirect = await Account.init(); // lit d'abord le retour de Google dans l'adresse
    renderHome();
    if (redirect) onRedirect(redirect);
    else syncDaily();
  }

  // Retour d'une connexion par lien (Google, ou lien de l'e-mail ouvert dans l'application) : bienvenue ou profil à créer
  function onRedirect(redirect, fromEmail = false) {
    if (!redirect) return;
    if (redirect.error) {
      Core.toast(fromEmail ? L.account.errors.code : L.account.errors.google);
      return;
    }
    if (!redirect.signedIn) return;
    if (!el.sheet.hidden) closeAccount();
    setPending('');
    const st = Account.state();
    if (st.profile) {
      Core.toast(L.account.welcome(st.profile.pseudo));
      renderHome();
      afterSignIn();
    } else {
      openAccount('profile');
    }
  }

  return {
    init, renderHome, openAccount, openProfile, renderProfile, openRanking, afterGame, clearEnd, syncDaily, onRedirect,
  };
})();





