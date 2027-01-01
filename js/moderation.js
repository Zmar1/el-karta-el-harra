/**
 * 🚩 Signaler / 🚫 bloquer un joueur — exigé par Apple (règle 1.2) et Google (contenu des utilisateurs).
 *
 *  - Bouton « ⋯ » à côté de chaque autre joueur : classements (js/social.js), amis, demandes, invitations et
 *    recherche (js/friends.js), salle en ligne (js/modes/online.js) → fenêtre « 🚩 بلّغ عليه · 🚫 احجبو ».
 *  - Signaler : motif + contexte (+ ce qu'il a écrit en ligne) → table player_reports, traitée dans la page
 *    admin (👥 Joueurs → 🚩 Signalements). Marche aussi sans compte (classements publics).
 *  - Bloquer : son nom et ses réponses sont masqués partout (« 🚫 لاعب محجوب »), il est retiré des amis, ne peut
 *    plus m'ajouter, me trouver ni m'inviter (serveur) ; dans ma salle en ligne, il ne peut plus jouer.
 *    Avec un compte, la liste est sur le serveur (my_blocks) ; sans compte, elle reste sur le téléphone puis
 *    elle est envoyée au serveur à la connexion.
 *  - Serveur : supabase/maj/52-signaler-bloquer.sql.
 */
const Moderation = (() => {
  'use strict';

  const { $, store } = Core;
  const T = L.moderation;
  const REASONS = ['pseudo', 'insult', 'cheat', 'spam', 'other'];
  const conf = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};

  const el = {
    sheet: $('#player'),
    close: $('#pl-close'),
    av: $('#pl-av'),
    title: $('#pl-title'),
    main: $('#pl-main'),
    lead: $('#pl-lead'),
    report: $('#pl-report'),
    block: $('#pl-block'),
    form: $('#pl-form'),
    why: $('#pl-why'),
    reasons: $('#pl-reasons'),
    alsoBox: $('#pl-also-box'),
    also: $('#pl-also'),
    alsoLabel: $('#pl-also-label'),
    error: $('#pl-error'),
    send: $('#pl-send'),
    back: $('#pl-back'),
    contact: $('#pl-contact'),
  };

  let blocked = new Map(); // id → { id, pseudo, avatar }
  let listKey = null;      // liste du téléphone : par compte, ou « guest » sans compte
  let target = null;       // joueur affiché dans la fenêtre { id, pseudo, avatar, context, excerpt }
  let reason = null;
  let syncedFor = null;
  let started = false;
  const listeners = [];

  const clean = (s, max) => String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  const signedIn = () => Account.enabled && !!Account.userId() && !!Account.state().profile;
  const isMe = (id) => !!id && id === Account.userId();
  const keyFor = (uid) => `mod.blocked.${uid || 'guest'}`;
  const currentKey = () => keyFor(signedIn() ? Account.userId() : null);

  function who(p) {
    if (!p || typeof p !== 'object') return null;
    const id = clean(p.id, 64);
    if (!id) return null;
    return { id, pseudo: clean(p.pseudo, 16) || '؟', avatar: clean(p.avatar, 8) || '🙂' };
  }

  const toMap = (arr) => new Map((Array.isArray(arr) ? arr : []).map(who).filter(Boolean).map((b) => [b.id, b]));

  function load() {
    listKey = currentKey();
    blocked = toMap(store.get(listKey, []));
  }

  function save() {
    store.set(listKey, [...blocked.values()]);
  }

  function changed() {
    listeners.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  function errText(e) {
    if (!e) return T.errors.generic;
    if (e.offline) return T.errors.offline;
    const m = `${e.code || ''} ${e.message || ''}`;
    if (e.status === 404 || /PGRST202|could not find the function/i.test(m)) return T.errors.setup;
    if (/report_rate|block_limit/.test(m)) return T.errors.rate;
    return T.errors.generic;
  }

  /* ---------- Liste des joueurs bloqués ---------- */
  // Compte connecté : la liste du serveur fait foi ; les blocages faits sans compte sur ce téléphone y sont ajoutés
  async function sync() {
    if (!signedIn()) return;
    const uid = Account.userId();
    try {
      const guest = toMap(store.get(keyFor(null), []));
      for (const g of guest.values()) {
        try {
          await Account.rpc('block_player', { p_user: g.id });
        } catch (e) {
          if (e.offline || errText(e) === T.errors.setup) throw e; // réessayé plus tard
        }
      }
      if (guest.size) store.set(keyFor(null), []);
      const data = await Account.rpc('my_blocks');
      if (Account.userId() !== uid) return;
      listKey = keyFor(uid);
      blocked = toMap(data);
      save();
      changed();
    } catch (_) { /* hors ligne / SQL 52 pas encore exécuté : on garde la liste du téléphone */ }
  }

  const isBlocked = (id) => !!id && blocked.has(String(id));

  // Nom affiché d'un joueur : masqué s'il est bloqué
  const mask = (id, info) => (isBlocked(id) ? { pseudo: T.hidden, avatar: '🚫' } : info);

  async function block(p, { confirm = true, quiet = false } = {}) {
    const w = who(p);
    if (!w || isMe(w.id)) return false;
    if (confirm && !(await Core.ask(T.blockAsk(w.pseudo)))) return false;
    if (signedIn()) {
      try {
        await Account.rpc('block_player', { p_user: w.id });
      } catch (e) {
        const msg = errText(e);
        if (msg !== T.errors.setup) { // ancienne base : blocage gardé sur le téléphone
          Core.toast(msg);
          return false;
        }
      }
    }
    blocked.set(w.id, w);
    save();
    changed();
    if (!quiet) Core.toast(T.blocked(w.pseudo));
    if (typeof Friends !== 'undefined') Friends.refresh();
    return true;
  }

  async function unblock(p) {
    const w = who(p);
    if (!w) return false;
    if (signedIn()) {
      try {
        await Account.rpc('unblock_player', { p_user: w.id });
      } catch (e) {
        const msg = errText(e);
        if (msg !== T.errors.setup) {
          Core.toast(msg);
          return false;
        }
      }
    }
    blocked.delete(w.id);
    save();
    changed();
    Core.toast(T.unblocked(w.pseudo));
    if (typeof Friends !== 'undefined') Friends.refresh();
    return true;
  }

  // → 'sent' | 'already' (lève une erreur sinon)
  async function report(w, why, context, excerpt) {
    const r = await Account.call('report_player', {
      p_user: w.id, p_reason: why, p_context: context || 'other', p_excerpt: excerpt || null,
    });
    return r && r.status === 'already' ? 'already' : 'sent';
  }

  /* ---------- Fenêtre « 🚩 بلّغ · 🚫 احجب » ---------- */
  function open(p, { context = 'other', excerpt = '' } = {}) {
    const w = who(p);
    if (!w || isMe(w.id) || !Account.enabled) return;
    target = { ...w, context, excerpt: clean(excerpt, 120) };
    reason = null;
    showMain();
    el.sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.sheet.classList.add('open')));
    Sound.play('pick');
  }

  function close() {
    target = null;
    el.sheet.classList.remove('open');
    setTimeout(() => { if (!el.sheet.classList.contains('open')) el.sheet.hidden = true; }, 250);
  }

  function showMain() {
    const isB = isBlocked(target.id);
    el.av.textContent = isB ? '🚫' : target.avatar;
    el.title.textContent = target.pseudo;
    el.lead.textContent = isB ? T.blockedLead : T.lead;
    el.report.textContent = T.report;
    el.block.textContent = isB ? T.unblock : T.block;
    el.contact.textContent = conf.contactEmail ? T.contact(conf.contactEmail) : '';
    el.main.hidden = false;
    el.form.hidden = true;
  }

  function showForm() {
    if (!target) return;
    el.why.textContent = T.why;
    el.error.textContent = '';
    el.reasons.replaceChildren(...REASONS.map((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-reason';
      b.textContent = T.reasons[r];
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.addEventListener('click', () => {
        reason = r;
        el.error.textContent = '';
        [...el.reasons.children].forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      });
      return b;
    }));
    const isB = isBlocked(target.id);
    el.alsoBox.hidden = isB;
    el.also.checked = !isB;
    el.alsoLabel.textContent = T.alsoBlock;
    el.send.textContent = T.send;
    el.back.textContent = T.back;
    el.main.hidden = true;
    el.form.hidden = false;
  }

  async function sendReport() {
    if (!target) return;
    if (!reason) {
      el.error.textContent = T.pick;
      return;
    }
    const t = target;
    const alsoBlock = !el.alsoBox.hidden && el.also.checked;
    el.send.disabled = true;
    el.send.setAttribute('aria-busy', 'true');
    try {
      const r = await report(t, reason, t.context, t.excerpt);
      close();
      if (alsoBlock) await block(t, { confirm: false, quiet: true });
      Core.toast(r === 'already' ? T.already : T.sent);
      Sound.play('correct');
    } catch (e) {
      el.error.textContent = errText(e);
    } finally {
      el.send.disabled = false;
      el.send.setAttribute('aria-busy', 'false');
    }
  }

  // Bouton « ⋯ » à mettre à côté d'un joueur ; opts : { context, excerpt } (ou fonction qui les renvoie)
  function button(p, opts = {}) {
    const w = who(p);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fr-btn more';
    b.textContent = '⋯';
    b.title = T.more;
    b.setAttribute('aria-label', `${T.more} · ${w ? w.pseudo : ''}`);
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      open(w, typeof opts === 'function' ? opts() : opts);
    });
    return b;
  }

  /* ---------- Démarrage ---------- */
  function init() {
    if (started) return;
    started = true;
    load();
    el.close.setAttribute('aria-label', T.close);
    el.close.addEventListener('click', close);
    el.sheet.addEventListener('click', (e) => { if (e.target === el.sheet) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.sheet.hidden) close(); });
    el.report.addEventListener('click', showForm);
    el.back.addEventListener('click', () => { if (target) showMain(); });
    el.send.addEventListener('click', sendReport);
    el.block.addEventListener('click', async () => {
      const t = target;
      if (!t) return;
      close();
      if (isBlocked(t.id)) await unblock(t);
      else await block(t);
    });
    if (!Account.enabled) return;

    // Connexion / déconnexion / autre compte : la bonne liste (puis celle du serveur)
    Account.onChange(() => {
      if (currentKey() !== listKey) {
        load();
        changed();
      }
      const uid = signedIn() ? Account.userId() : null;
      if (uid && uid !== syncedFor) {
        syncedFor = uid;
        sync();
      } else if (!uid) syncedFor = null;
    });
    if (signedIn()) {
      syncedFor = Account.userId();
      sync();
    }
  }

  return {
    init,
    open,
    close,
    isOpen: () => !!el.sheet && !el.sheet.hidden,
    button,
    isBlocked,
    mask,
    block,
    unblock,
    list: () => [...blocked.values()],
    onChange: (fn) => listeners.push(fn),
  };
})();

