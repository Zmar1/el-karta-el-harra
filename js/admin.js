/**
 * Page d'administration — admin.html (Phase 1 : base de données Supabase).
 *
 *  📚 Questions     : liste, recherche, ajout, modification, archivage, photo (redimensionnée puis envoyée)
 *  📥 Import        : coller des lignes (ou un fichier CSV, Excel, Google Sheets) → vérification → import
 *  📮 Signalements  : réponses écrites refusées par le jeu et signalées par les joueurs → accepter / refuser
 *  🎨 Thèmes        : créer, renommer, couleurs, ordre, mise en avant, activer / masquer
 *  🔐 Mots          : mots de « كلمة السرّ » par catégorie → ajouter, supprimer, catégories (sans redéployer)
 *  🎭 Gages         : gages des perdants de « كلمة السرّ » (chant, mouvement, imitation) → ajouter, modifier, masquer, supprimer
 *  👥 Joueurs       : 🚩 joueurs signalés depuis le jeu (bannir / renommer / sans suite, < 24 h) + tous les joueurs
 *  📊 Statistiques  : taux de réussite par question (les plus ratées / réussies) + 🐞 erreurs remontées par le jeu
 *
 * La sécurité est dans la base (règles RLS de supabase/1-schema.sql) : sans compte admin, rien n'est modifiable.
 * Les textes venant de la base sont toujours affichés en texte brut (jamais interprétés comme du HTML).
 */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const conf = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
  const TABS = ['questions', 'import', 'reports', 'topics', 'kelma', 'gages', 'players', 'stats'];
  const STATUS = { published: '🟢 Publiée', draft: '📝 Brouillon', archived: '📦 Archivée' };
  const REASONS = { doublon: 'Doublon', 'reponse-douteuse': 'Réponse douteuse', 'trop-facile': 'Trop facile', 'reponse-dans-question': 'Réponse dans la question', autre: 'Autre' };

  const LETTERS = ['أ', 'ب', 'ج'];
  const MIN_QUESTIONS = 10;  // en dessous, le jeu cache le thème (voir js/data.js)
  const PAGE = 1000;         // lignes par requête (limite de l'API Supabase)
  const MAX_ROWS = 300;      // questions affichées à la fois
  const IMG_WIDTH = 720;     // largeur des photos envoyées (comme img/places/)
  const BUCKET = 'images';
  const TOPIC_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const STATS_MIN = 10;      // réponses minimum pour afficher un taux de réussite dans la liste des questions
  const RATE_LOW = 25;       // % : question presque jamais trouvée (fausse ? ambiguë ?)
  const RATE_HIGH = 95;      // % : question presque toujours trouvée (trop facile ?)
  const LEVEL_NAMES = { easy: '🟢 ساهل', medium: '🟡 متوسّط', hard: '🔴 صعيب' };

  let sb = null;
  let topics = [];
  let questions = [];
  let reports = [];
  let editing = null;      // question en cours de modification (null = nouvelle)
  let editingTopic = null; // thème en cours de modification (null = nouveau)
  let importRows = [];
  let players = null;      // chargés à la première ouverture de l'onglet 👥 Joueurs
  let kelma = null;        // { cats, words } : chargés à la première ouverture de l'onglet 🔐 Mots
  let gages = null;        // gages des perdants de « كلمة السرّ » : chargés à la première ouverture de l'onglet 🎭 Gages
  let stats = null;        // Map identifiant → réponses par niveau (📊), chargée avec le reste
  let clientErrors = null; // 🐞 erreurs remontées par le jeu

  /* =====================================================================
     Outils
     ===================================================================== */

  // Crée un élément ; les textes sont insérés en texte brut (aucun risque d'injection HTML)
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') node.className = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : String(v));
    });
    children.flat(Infinity).forEach((c) => {
      if (c !== null && c !== undefined && c !== false) node.append(c instanceof Node ? c : String(c));
    });
    return node;
  }

  const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  // Comparaison tolérante : accents, voyelles arabes, hamza, ة/ه, ى/ي, majuscules
  const norm = (s) => clean(s).normalize('NFD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .toLowerCase();
  const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
  const dateText = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  const topicOf = (id) => topics.find((t) => t.id === id) || null;
  const questionOf = (id) => questions.find((q) => q.id === id) || null;
  const isQuiz = (topic) => !topic || topic.type !== 'love';

  function debounce(fn, ms) {
    let id = null;
    return (...args) => {
      clearTimeout(id);
      id = setTimeout(() => fn(...args), ms);
    };
  }

  let toastId = null;
  function toast(msg, kind = '') {
    const node = $('#toast');
    node.textContent = msg;
    node.className = `toast show ${kind}`;
    clearTimeout(toastId);
    toastId = setTimeout(() => { node.className = 'toast'; }, kind === 'error' ? 7000 : 3500);
  }

  function errorText(e) {
    const msg = (e && (e.message || e.error_description || e.msg)) || String(e);
    if (/row-level security|permission denied/i.test(msg)) return "Action refusée : ce compte n'a pas les droits admin.";
    if (/duplicate key/i.test(msg)) return /pseudo/i.test(msg) ? 'Ce pseudo est déjà pris.' : 'Cet identifiant existe déjà.';
    if (/questions_choices/i.test(msg)) return 'Il faut exactement 3 réponses et une bonne réponse.';
    if (/char_length|check constraint/i.test(msg)) return `Valeur refusée par la base : ${msg}`;
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Pas de connexion à la base (Internet ?).';
    if (/Invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
    if (/Email not confirmed/i.test(msg)) return "E-mail pas encore confirmé (coche « Auto Confirm User » en créant l'utilisateur).";
    return msg;
  }

  function setBusy(sel, on) {
    const b = $(sel);
    b.disabled = on;
    b.classList.toggle('busy', on);
  }

  function show(view) {
    $$('main > .view').forEach((v) => { v.hidden = v.id !== `view-${view}`; });
  }

  function openTab(tab) {
    const name = TABS.includes(tab) ? tab : 'questions';
    $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    show(name);
    history.replaceState(null, '', `#${name}`);
    if (name === 'players' && !players) loadPlayers();
    if (name === 'kelma' && !kelma) loadKelma();
    if (name === 'gages' && !gages) loadGages();
    if (name === 'stats') {
      if (!stats) loadStats();
      if (!clientErrors) loadErrors();
    }
  }

  // Questions par thème : { all, published }
  function counts() {
    const c = {};
    questions.forEach((q) => {
      const x = c[q.topic_id] || (c[q.topic_id] = { all: 0, published: 0 });
      x.all += 1;
      if (q.status === 'published') x.published += 1;
    });
    return c;
  }

  function putQuestion(row) {
    const i = questions.findIndex((q) => q.id === row.id);
    if (i >= 0) questions[i] = row;
    else questions.push(row);
  }

  function renderAll() {
    renderSelects();
    renderQuestions();
    renderTopics();
    renderReports();
  }

  /* =====================================================================
     Connexion
     ===================================================================== */
  // Adresse de l'API : accepte aussi l'adresse du tableau de bord (supabase.com/dashboard/project/<id>/…)
  function apiUrl(url) {
    const u = String(url || '').trim().replace(/\/+$/, '');
    const dashboard = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
    return dashboard ? `https://${dashboard[1]}.supabase.co` : u.replace(/\/(rest|auth|storage)\/v1(\/.*)?$/i, '');
  }

  // Clé secrète (sb_secret_…) ou ancienne clé service_role : elle ne doit JAMAIS être dans config.js
  function isSecretKey(k) {
    if (/^sb_secret_/i.test(k)) return true;
    try {
      const payload = (k.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload)).role === 'service_role';
    } catch (_) { return false; }
  }

  async function init() {
    const url = apiUrl(conf.supabaseUrl);
    const key = String(conf.supabasePublishableKey || conf.supabaseAnonKey || '').trim();
    if (isSecretKey(key)) {
      $('#setup-error').textContent = '⛔ js/config.js contient une clé SECRÈTE (« Secret key » sb_secret_… ou service_role) : '
        + "elle donnerait tous les droits sur ta base à n'importe qui. Remplace-la par la « Publishable key » "
        + '(sb_publishable_…). Si la clé secrète a déjà été publiée sur GitHub, supprime-la dans Supabase → API Keys.';
      show('setup');
      return;
    }
    if (!/^https:\/\/[^\s/]+$/.test(url) || key.length < 20) {
      if (url || key) $('#setup-error').textContent = "js/config.js : l'URL (https://<Project ID>.supabase.co) ou la clé semble incomplète.";
      show('setup');
      return;
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      $('#setup-error').textContent = "La bibliothèque Supabase n'a pas pu être chargée (connexion Internet ?).";
      show('setup');
      return;
    }
    sb = window.supabase.createClient(url, key);
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setTimeout(() => enter(null), 0);
    });
    try {
      const { data } = await sb.auth.getSession();
      await enter(data.session);
    } catch (e) {
      $('#login-error').textContent = errorText(e);
      show('login');
    }
  }

  async function enter(session) {
    const user = session && session.user;
    $('#tabs').hidden = true;
    $('#me').hidden = !user;
    if (!user) {
      show('login');
      return;
    }
    $('#me-email').textContent = user.email || '';
    show('loading');
    const { data, error } = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error || !data) {
      $('#denied-sql').textContent = `insert into public.admins (user_id) values ('${user.id}');`;
      $('#denied-error').textContent = error
        ? `Détail : ${errorText(error)} — as-tu bien exécuté supabase/1-schema.sql ?`
        : '';
      show('denied');
      return;
    }
    $('#tabs').hidden = false;
    await loadAll();
    openTab(location.hash.slice(1));
  }

  async function login(e) {
    e.preventDefault();
    $('#login-error').textContent = '';
    setBusy('#login-btn', true);
    const { data, error } = await sb.auth.signInWithPassword({
      email: $('#login-email').value.trim(),
      password: $('#login-password').value,
    });
    setBusy('#login-btn', false);
    if (error) {
      $('#login-error').textContent = errorText(error);
      return;
    }
    $('#login-password').value = '';
    await enter(data.session);
  }

  /* =====================================================================
     Chargement
     ===================================================================== */
  async function fetchAll(table, order) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      let query = sb.from(table).select('*');
      order.forEach((col) => { query = query.order(col, { ascending: true }); });
      const { data, error } = await query.range(from, from + PAGE - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }

  async function loadAll() {
    try {
      [topics, questions] = await Promise.all([
        fetchAll('topics', ['sort', 'id']),
        fetchAll('questions', ['topic_id', 'pos', 'id']),
      ]);
    } catch (e) {
      toast(errorText(e), 'error');
    }
    renderAll();
    await loadReports();
    loadPlayerReports(); // pastille 🚩 de l'onglet 👥 Joueurs
    loadStats();         // 📊 taux de réussite affichés aussi dans la liste des questions
    loadErrors();        // pastille 🐞 de l'onglet 📊 Statistiques
  }

  /* =====================================================================
     📚 Questions
     ===================================================================== */
  function renderSelects() {
    const c = counts();
    const filter = $('#q-topic');
    const keep = filter.value;
    filter.replaceChildren(
      h('option', { value: '' }, `Tous les thèmes (${questions.length})`),
      ...topics.map((t) => h('option', { value: t.id }, `${t.emoji} ${t.name} (${(c[t.id] || {}).all || 0})`)),
    );
    filter.value = topicOf(keep) ? keep : '';

    ['#f-topic', '#imp-topic'].forEach((sel) => {
      const node = $(sel);
      const value = node.value;
      node.replaceChildren(...topics.map((t) => h('option', { value: t.id },
        `${t.emoji} ${t.name}${t.type === 'love' ? ' · 💕 questions libres' : ''}${t.active ? '' : ' (inactif)'}`)));
      if (topicOf(value)) node.value = value;
    });

    // 📊 Statistiques : thèmes à choix seulement (les questions libres 💕 n'ont pas de bonne réponse)
    const sTopic = $('#s-topic');
    const sKeep = sTopic.value;
    sTopic.replaceChildren(h('option', { value: '' }, 'Tous les thèmes'),
      ...topics.filter(isQuiz).map((t) => h('option', { value: t.id }, `${t.emoji} ${t.name}`)));
    sTopic.value = topicOf(sKeep) ? sKeep : '';
  }

  const haystack = (q) => q._hay || (q._hay = norm([
    q.id, q.question, ...(q.answers || []), q.fact, q.credit, ...(q.accepted || []),
  ].join(' ')));

  // Questions correspondant aux filtres (thème, statut, motif, recherche)
  function currentList() {
    const topicId = $('#q-topic').value;
    const status = $('#q-status').value;
    const reason = $('#q-reason').value;
    const terms = norm($('#q-search').value).split(' ').filter(Boolean);
    const rank = new Map(topics.map((t, i) => [t.id, i]));
    const reasonOk = (q) => {
      if (!reason) return true;
      if (reason === 'none') return q.status === 'archived' && !q.archive_reason;
      return q.status === 'archived' && q.archive_reason === reason;
    };
    return questions
      .filter((q) => (!topicId || q.topic_id === topicId) && (!status || q.status === status)
        && reasonOk(q) && terms.every((t) => haystack(q).includes(t)))
      // par thème, les plus récentes d'abord
      .sort((a, b) => ((rank.get(a.topic_id) ?? 999) - (rank.get(b.topic_id) ?? 999)) || b.pos - a.pos);
  }

  function renderQuestions() {
    const topicId = $('#q-topic').value;
    const status = $('#q-status').value;
    const list = currentList();

    // Suppression en masse : uniquement les archivées, et seulement quand le filtre « Archivées » est choisi
    const purgeable = list.filter((q) => q.status === 'archived').length;
    const purge = $('#q-purge');
    purge.hidden = status !== 'archived';
    purge.disabled = purgeable === 0;
    purge.textContent = `🗑️ Supprimer ${plural(purgeable, 'archivée')}`;

    // Combien d'archivées n'ont pas encore de motif (sur tout le catalogue)
    const none = questions.filter((q) => q.status === 'archived' && !q.archive_reason).length;
    $('#q-reason option[value="none"]').textContent = `⚠️ Archivées sans motif (${none})`;
    renderBulk(list);

    let note = '';
    const topic = topicOf(topicId);
    if (topic) {
      const n = (counts()[topic.id] || { published: 0 }).published;
      if (!topic.active) note = ' · 🙈 thème inactif : invisible dans le jeu';
      else if (n < MIN_QUESTIONS) note = ` · ⚠️ thème caché dans le jeu tant qu'il a moins de ${MIN_QUESTIONS} questions publiées (${n}/${MIN_QUESTIONS})`;
    }
    const more = list.length > MAX_ROWS ? ` — les ${MAX_ROWS} premières sont affichées, affine la recherche` : '';
    $('#q-summary').textContent = `${plural(list.length, 'question')}${more}${note}`;

    $('#q-list').replaceChildren(...(list.length
      ? list.slice(0, MAX_ROWS).map((q) => questionRow(q, !topicId))
      : [h('p', { class: 'empty' }, questions.length ? 'Aucune question ne correspond.' : 'Aucune question pour le moment.')]));
  }

  // Motif du retrait : 🔁 Doublon, 🚩 Autre (+ précision), ou ⚠️ sans motif
  function reasonChip(q) {
    if (!q.archive_reason) return h('span', { class: 'chip warn', title: 'Archivée sans motif' }, '⚠️ Sans motif');
    if (q.archive_reason === 'doublon') return h('span', { class: 'chip reason-doublon', title: 'Motif du retrait' }, '🔁 Doublon');
    const detail = q.archive_reason === 'autre' ? '' : ` · ${REASONS[q.archive_reason] || q.archive_reason}`;
    return h('span', { class: 'chip reason-autre', title: 'Motif du retrait' }, `🚩 Autre${detail}`);
  }

  // Supprime définitivement les archivées affichées par les filtres (pas seulement les 300 premières)
  async function purgeArchived() {
    const ids = currentList().filter((q) => q.status === 'archived').map((q) => q.id);
    if (!ids.length) return;
    if (!confirm(`Supprimer définitivement ${plural(ids.length, 'question archivée')} ? `
      + 'Action irréversible : les signalements liés seront aussi supprimés.')) return;

    setBusy('#q-purge', true);
    let done = 0;
    try {
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const { error } = await sb.from('questions').delete().in('id', chunk);
        if (error) throw error;
        done += chunk.length;
      }
    } catch (e) {
      toast(errorText(e), 'error');
    }
    const gone = new Set(ids.slice(0, done));
    questions = questions.filter((q) => !gone.has(q.id));
    reports = reports.filter((r) => !gone.has(r.question_id));
    setBusy('#q-purge', false);
    renderAll();
    if (done) toast(`🗑️ ${plural(done, 'question supprimée')}`);
  }

  /* ---------- Actions en masse : s'appliquent à toutes les questions filtrées (pas seulement les 300 affichées) ---------- */
  function renderBulk(list) {
    const reason = $('#b-reason').value;
    const archived = list.filter((q) => q.status === 'archived').length;
    const active = list.length - archived;
    $('#q-bulk').hidden = !list.length;
    $('#b-apply').textContent = `🏷️ Motif pour ${plural(archived, 'archivée')}`;
    $('#b-apply').disabled = !reason || !archived;
    $('#b-archive').textContent = `📦 Archiver ${active} avec ce motif`;
    $('#b-archive').disabled = !reason || !active;
  }

  // Applique un patch à une liste de questions, par paquets de 100
  async function bulkUpdate(targets, patch, message) {
    const ids = targets.map((q) => q.id);
    const buttons = ['#b-apply', '#b-archive'];
    buttons.forEach((b) => setBusy(b, true));
    let done = 0;
    try {
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await sb.from('questions').update(patch).in('id', ids.slice(i, i + 100)).select();
        if (error) throw error;
        data.forEach(putQuestion);
        done += data.length;
      }
    } catch (e) {
      toast(errorText(e), 'error');
    }
    buttons.forEach((b) => setBusy(b, false));
    renderAll();
    if (done) toast(`${message} : ${plural(done, 'question')}`);
  }

  async function applyReasonToArchived() {
    const reason = $('#b-reason').value;
    const targets = currentList().filter((q) => q.status === 'archived');
    if (!reason || !targets.length) return;
    if (!confirm(`Mettre le motif « ${REASONS[reason]} » sur ${plural(targets.length, 'question archivée')} ? `
      + 'Les motifs déjà saisis seront remplacés.')) return;
    await bulkUpdate(targets, { archive_reason: reason }, `🏷️ Motif « ${REASONS[reason]} » appliqué à`);
  }

  async function archiveWithReason() {
    const reason = $('#b-reason').value;
    const targets = currentList().filter((q) => q.status !== 'archived');
    if (!reason || !targets.length) return;
    if (!confirm(`Archiver ${plural(targets.length, 'question')} avec le motif « ${REASONS[reason]} » ? `
      + 'Elles sortent du jeu ; rien n\'est effacé.')) return;
    await bulkUpdate(targets, { status: 'archived', archive_reason: reason }, `📦 Archivée(s) (${REASONS[reason]})`);
  }

  // Archivée sans motif : même texte encore en jeu ? (même thème) → à relire : doublon ou réponse à corriger
  function twinOf(q) {
    const text = norm(q.question);
    return questions.find((x) => x.id !== q.id && x.status !== 'archived' && x.topic_id === q.topic_id
      && norm(x.question) === text) || null;
  }

  function questionRow(q, withTopic) {
    const topic = topicOf(q.topic_id);
    const good = q.answers ? q.answers[q.correct] : null;
    const twin = q.status === 'archived' && !q.archive_reason ? twinOf(q) : null;
    const rate = stats ? rateOf(stats.get(q.id), 'all') : null;
    return h('button', { type: 'button', class: `qrow ${q.status}`, onclick: () => openEditor(q) },
      h('span', { class: 'qrow-head' },
        h('code', {}, q.id),
        h('span', { class: `chip ${q.status}` }, STATUS[q.status] || q.status),
        withTopic && topic ? h('span', { class: 'chip' }, `${topic.emoji} ${topic.name}`) : null,
        rate && rate.n >= STATS_MIN ? rateChip(rate) : null,
        q.img ? h('span', { class: 'chip', title: 'Photo' }, '📷') : null,
        q.fact ? h('span', { class: 'chip', title: 'Anecdote' }, '💡') : null,
        q.accepted && q.accepted.length ? h('span', { class: 'chip', title: 'Réponses acceptées à l\'écrit' }, `✍️ ${q.accepted.length}`) : null,
        q.typable === false ? h('span', { class: 'chip', title: 'Jamais posée à l\'écrit' }, '🚫✍️') : null,
        q.status === 'archived' ? reasonChip(q) : null,
        twin ? h('span', { class: 'chip warn', title: `Même texte encore en jeu (${twin.id}) : doublon, ou réponse à corriger ?` },
          `🔍 même texte en jeu : ${twin.id}`) : null),
      h('span', { class: 'qrow-q', dir: 'auto' }, q.question),
      good !== null
        ? h('span', { class: 'qrow-a', dir: 'auto' }, `✅ ${good}`,
          h('small', {}, `  ·  ${q.answers.filter((_, i) => i !== q.correct).join('  ·  ')}`))
        : null);
  }

  /* ---------- Éditeur de question ---------- */
  function openEditor(q = null, presetTopic = '') {
    editing = q;
    const topicId = q ? q.topic_id : (topicOf(presetTopic) ? presetTopic : (topics[0] || {}).id);
    const type = (topicOf(topicId) || {}).type;
    // Une question existante ne change pas de type (quiz ↔ questions libres)
    $$('#f-topic option').forEach((o) => { o.disabled = !!q && (topicOf(o.value) || {}).type !== type; });

    $('#f-title').textContent = q ? '✏️ Modifier la question' : '➕ Nouvelle question';
    $('#f-id').textContent = q ? `🆔 ${q.id}` : '';
    $('#f-topic').value = topicId || '';
    $('#f-status').value = q ? q.status : 'published';
    $('#f-reason').value = (q && q.archive_reason) || '';

    $('#f-question').value = q ? q.question : '';
    [0, 1, 2].forEach((i) => { $(`#f-a${i}`).value = q && q.answers ? q.answers[i] || '' : ''; });
    const correct = q && Number.isInteger(q.correct) ? q.correct : 0;
    $$('input[name="f-correct"]').forEach((r) => { r.checked = Number(r.value) === correct; });
    $('#f-fact').value = (q && q.fact) || '';
    $('#f-img').value = (q && q.img) || '';
    $('#f-credit').value = (q && q.credit) || '';
    $('#f-accepted').value = ((q && q.accepted) || []).join('\n');
    $('#f-never').checked = !!q && q.typable === false;
    $('#f-photo-box').open = !!(q && q.img);
    $('#f-typed-box').open = !!(q && ((q.accepted || []).length || q.typable === false));
    $('#f-photo-status').textContent = '';
    $('#f-error').textContent = '';
    $('#f-archive').hidden = !q;
    $('#f-archive').textContent = q && q.status === 'archived' ? '♻️ Remettre dans le jeu' : '📦 Archiver';
    updateEditorType();
    $('#editor').showModal();
    $('#f-question').focus();
  }

  function updateEditorType() {
    $('#q-form .quiz-only').hidden = !isQuiz(topicOf($('#f-topic').value));
    renderPreview();
  }

  // Variantes acceptées : une par ligne (ou séparées par ;), sans doublon
  function variantsOf(text) {
    const out = [];
    String(text || '').split(/[\n;؛]/).map(clean).filter(Boolean).forEach((v) => {
      if (!out.some((x) => norm(x) === norm(v))) out.push(v);
    });
    return out;
  }

  function readEditor() {
    const topic = topicOf($('#f-topic').value);
    const quiz = isQuiz(topic);
    const checked = $('input[name="f-correct"]:checked');
    const row = {
      topic_id: topic ? topic.id : null,
      status: $('#f-status').value,
      archive_reason: $('#f-status').value === 'archived' ? ($('#f-reason').value || null) : null,
      question: clean($('#f-question').value),
      answers: quiz ? [0, 1, 2].map((i) => clean($(`#f-a${i}`).value)) : null,
      correct: quiz ? Number(checked ? checked.value : 0) : null,
      fact: quiz ? clean($('#f-fact').value) || null : null,
      img: quiz ? $('#f-img').value.trim() || null : null,
      credit: quiz ? clean($('#f-credit').value) || null : null,
      accepted: quiz ? variantsOf($('#f-accepted').value) : [],
      typable: quiz ? !$('#f-never').checked : true,
    };
    return { row, topic };
  }

  function problemsOf(row, topic) {
    const errors = [];
    if (!topic) errors.push('Choisis un thème.');
    if (row.status === 'archived' && !row.archive_reason) errors.push('Choisis le motif du retrait.');
    if (row.question.length < 3) errors.push('Écris la question.');
    else if (row.question.length > 300) errors.push('Question trop longue (300 caractères au maximum).');
    if (topic && topic.type === 'quiz') {
      if (!row.answers || row.answers.some((a) => !a)) errors.push('Remplis les 3 réponses.');
      else if (new Set(row.answers.map(norm)).size < 3) errors.push('Les 3 réponses doivent être différentes.');
      else if (row.answers.some((a) => a.length > 120)) errors.push('Réponse trop longue (120 caractères au maximum).');
    }
    return errors;
  }

  // Même question avec la même bonne réponse dans le même thème ? (les questions photo partagent leur texte)
  function duplicateOf(row, exceptId = null, pool = questions) {
    const text = norm(row.question);
    const good = row.answers ? norm(row.answers[row.correct]) : '';
    return pool.find((q) => q.id !== exceptId && q.status !== 'archived' && q.topic_id === row.topic_id
      && norm(q.question) === text && (q.answers ? norm(q.answers[q.correct]) : '') === good) || null;
  }

  function renderPreview() {
    const { row, topic } = readEditor();
    const parts = [];
    if (topic) parts.push(h('span', { class: 'pv-chip' }, `${topic.emoji} ${topic.name}`));
    if (row.img) parts.push(h('img', { class: 'pv-img', src: row.img, alt: '' }));
    parts.push(h('p', { class: 'pv-q' }, row.question || '…'));
    if (row.answers) {
      parts.push(h('ol', { class: 'pv-choices' }, row.answers.map((a, i) => h('li', { class: i === row.correct ? 'ok' : '' },
        h('b', {}, LETTERS[i]), h('span', { dir: 'auto' }, a || '…')))));
      if (row.fact) parts.push(h('p', { class: 'pv-fact' }, `💡 ${row.fact}`));
      if (row.img && row.credit) parts.push(h('p', { class: 'muted small' }, `📷 ${row.credit}`));
    }
    $('#f-preview').replaceChildren(...parts);
  }

  async function saveQuestion(e) {
    e.preventDefault();
    const { row, topic } = readEditor();
    const errors = problemsOf(row, topic);
    if (errors.length) {
      $('#f-error').textContent = errors.join(' ');
      return;
    }
    const dup = duplicateOf(row, editing && editing.id);
    if (dup && !confirm(`Cette question existe déjà (${dup.id}) :\n« ${dup.question} »\n\nEnregistrer quand même ?`)) return;
    if (row.img && /^https?:/i.test(row.img) && !row.credit
      && !confirm('La photo n\'a pas de crédit (auteur · licence). Enregistrer quand même ?')) return;

    setBusy('#f-save', true);
    const query = editing
      ? sb.from('questions').update(row).eq('id', editing.id)
      : sb.from('questions').insert(row);
    const { data, error } = await query.select().single();
    setBusy('#f-save', false);
    if (error) {
      $('#f-error').textContent = errorText(error);
      return;
    }
    const created = !editing;
    putQuestion(data);
    $('#editor').close();
    toast(created ? `✅ Question ajoutée : ${data.id}` : `✅ ${data.id} enregistrée`);
    renderAll();
  }

  async function toggleArchive() {
    if (!editing) return;
    const status = editing.status === 'archived' ? 'published' : 'archived';
    const archive_reason = status === 'archived' ? ($('#f-reason').value || null) : null;
    if (status === 'archived' && !archive_reason) {
      $('#f-error').textContent = 'Choisis le motif du retrait avant d\'archiver.';
      return;
    }
    if (status === 'archived' && !confirm('Retirer cette question du jeu ? Tu pourras la remettre plus tard.')) return;
    setBusy('#f-archive', true);
    const { data, error } = await sb.from('questions').update({ status, archive_reason }).eq('id', editing.id).select().single();
    setBusy('#f-archive', false);
    if (error) {
      $('#f-error').textContent = errorText(error);
      return;
    }
    putQuestion(data);
    $('#editor').close();
    toast(status === 'archived' ? `📦 ${data.id} archivée` : `♻️ ${data.id} remise dans le jeu`);
    renderAll();
  }

  /* ---------- Photo : redimensionnée (720 px, JPEG) puis envoyée dans Supabase Storage ---------- */
  const slug = (name) => String(name).replace(/\.[^.]*$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';

  function resizeImage(file, maxWidth) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const scale = Math.min(1, maxWidth / img.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; // fond blanc pour les images transparentes
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image illisible.'))), 'image/jpeg', 0.82);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Ce fichier n'est pas une image lisible par le navigateur."));
      };
      img.src = url;
    });
  }

  async function uploadPhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const status = $('#f-photo-status');
    status.className = 'muted small';
    status.textContent = '⏳ Redimensionnement et envoi…';
    try {
      const blob = await resizeImage(file, IMG_WIDTH);
      const path = `questions/${Date.now().toString(36)}-${slug(file.name)}.jpg`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, {
        contentType: 'image/jpeg', cacheControl: '31536000', upsert: false,
      });
      if (error) throw error;
      $('#f-img').value = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      status.textContent = `✅ Photo envoyée (${Math.round(blob.size / 1024)} Ko). Pense au crédit si elle n'est pas à toi.`;
      renderPreview();
    } catch (err) {
      status.className = 'error';
      status.textContent = errorText(err);
    }
  }

  /* =====================================================================
     📥 Import en masse
     ===================================================================== */
  const unquote = (s) => {
    const t = String(s).trim();
    return /^"[\s\S]*"$/.test(t) ? t.slice(1, -1).replace(/""/g, '"') : t;
  };

  // Zone de texte : une question par ligne, colonnes séparées par « | » ou par des tabulations (Excel)
  const splitLines = (text) => text.split(/\r?\n/).filter((l) => l.trim())
    .map((l) => (l.includes('\t') ? l.split('\t') : l.split('|')).map(unquote));

  // Fichier CSV (guillemets, retours à la ligne dans une cellule) ; séparateur détecté : tab ; | ,
  function parseCSV(text) {
    const first = text.split(/\r?\n/, 1)[0] || '';
    const delim = ['\t', ';', '|', ','].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"' && !cell.trim()) {
        quoted = true;
        cell = '';
      } else if (ch === delim) {
        row.push(cell);
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else cell += ch;
    }
    if (cell || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim()));
  }

  // UTF-8, sinon Windows-1256 (CSV arabe enregistré par Excel)
  async function readTextFile(file) {
    const buf = await file.arrayBuffer();
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch (_) {
      return new TextDecoder('windows-1256').decode(buf);
    }
  }

  async function loadImportFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rows = parseCSV(await readTextFile(file));
      $('#imp-text').value = rows.map((cells) => cells.map((c) => clean(c).replace(/\|/g, '/')).join(' | ')).join('\n');
      buildImport();
      toast(`📄 ${file.name} : ${plural(rows.length, 'ligne')} lue${rows.length > 1 ? 's' : ''}`);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  }

  const HEADERS = ['question', norm('السؤال'), norm('سؤال')];

  function buildImport() {
    const topic = topicOf($('#imp-topic').value);
    const status = $('#imp-status').value;
    const love = topic && topic.type === 'love';
    const kept = []; // lignes valides déjà vues (doublons à l'intérieur du collage)
    importRows = splitLines($('#imp-text').value).map((cells, i) => {
      if (i === 0 && HEADERS.includes(norm(cells[0]))) return null; // ligne d'en-tête
      const row = love
        ? { topic_id: topic.id, status, question: clean(cells[0]), answers: null, correct: null }
        : {
          topic_id: topic ? topic.id : null,
          status,
          question: clean(cells[0]),
          answers: [clean(cells[1]), clean(cells[2]), clean(cells[3])],
          correct: 0,
          fact: clean(cells[4]) || null,
          accepted: variantsOf(cells[5]),
        };
      const errors = problemsOf(row, topic);
      const extra = cells.slice(love ? 1 : 6).filter((c) => clean(c));
      if (extra.length) errors.push(`Colonnes en trop (${love ? '1' : '6'} au maximum) : un « | » de trop ?`);
      const dup = errors.length ? null : duplicateOf(row) || duplicateOf(row, null, kept);
      if (!errors.length && !dup) kept.push(row);
      return { line: i + 1, row, errors, dup };
    }).filter(Boolean);
    renderImport();
  }

  function renderImport() {
    const ok = importRows.filter((r) => !r.errors.length && !r.dup);
    const bad = importRows.filter((r) => r.errors.length).length;
    const dups = importRows.filter((r) => r.dup).length;
    $('#imp-summary').textContent = importRows.length
      ? `✅ ${plural(ok.length, 'question')} prête${ok.length > 1 ? 's' : ''} · ⚠️ ${plural(dups, 'doublon')} ignoré${dups > 1 ? 's' : ''} · ❌ ${plural(bad, 'ligne')} à corriger`
      : '';
    $('#imp-go').disabled = !ok.length;
    $('#imp-go').textContent = ok.length ? `📥 Importer ${plural(ok.length, 'question')}` : '📥 Importer';
    $('#imp-preview').replaceChildren(...importRows.map((r) => h('div', { class: `irow ${r.errors.length ? 'bad' : r.dup ? 'dup' : 'ok'}` },
      h('span', { class: 'irow-line' }, `L${r.line}`),
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-q', dir: 'auto' }, r.row.question || '—'),
        r.row.answers
          ? h('div', { class: 'qrow-a', dir: 'auto' }, `✅ ${r.row.answers[0] || '—'}`,
            h('small', {}, `  ·  ${r.row.answers.slice(1).map((a) => a || '—').join('  ·  ')}`))
          : null,
        r.row.fact ? h('div', { class: 'muted small', dir: 'auto' }, `💡 ${r.row.fact}`) : null,
        r.row.accepted && r.row.accepted.length ? h('div', { class: 'muted small', dir: 'auto' }, `✍️ ${r.row.accepted.join(' · ')}`) : null,
        r.errors.length ? h('div', { class: 'error' }, r.errors.join(' ')) : null,
        r.dup ? h('div', { class: 'warn' }, `Déjà présente (${r.dup.id || 'ligne précédente'}) : ignorée.`) : null))));
  }

  async function runImport() {
    const rows = importRows.filter((r) => !r.errors.length && !r.dup).map((r) => r.row);
    const topic = rows.length && topicOf(rows[0].topic_id);
    if (!topic || !confirm(`Importer ${plural(rows.length, 'question')} dans « ${topic.name} » ?`)) return;
    setBusy('#imp-go', true);
    let done = 0;
    try {
      for (let i = 0; i < rows.length; i += 100) {
        const { data, error } = await sb.from('questions').insert(rows.slice(i, i + 100)).select();
        if (error) throw error;
        data.forEach(putQuestion);
        done += data.length;
      }
      toast(`✅ ${plural(done, 'question')} importée${done > 1 ? 's' : ''} dans « ${topic.name} »`);
      $('#imp-text').value = '';
      importRows = [];
    } catch (err) {
      toast(`${done} importée(s), puis erreur : ${errorText(err)}`, 'error');
      buildImport(); // les lignes déjà importées apparaissent maintenant comme doublons
    } finally {
      setBusy('#imp-go', false);
      renderImport();
      renderAll();
    }
  }

  /* =====================================================================
     📮 Signalements
     ===================================================================== */
  async function loadReports() {
    const status = $('#r-status').value;
    const [list, pending] = await Promise.all([
      sb.from('reports').select('*').eq('status', status)
        .order('hits', { ascending: false }).order('last_at', { ascending: false }).limit(300),
      sb.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);
    if (list.error) toast(errorText(list.error), 'error');
    reports = list.data || [];
    const n = pending.count || 0;
    $('#reports-badge').textContent = String(n);
    $('#reports-badge').hidden = !n;
    renderReports();
  }

  function renderReports() {
    const pending = $('#r-status').value === 'pending';
    $('#r-list').replaceChildren(...(reports.length
      ? reports.map(reportRow)
      : [h('p', { class: 'empty' }, pending ? '🎉 Aucun signalement à traiter.' : 'Rien pour le moment.')]));
  }

  function reportRow(r) {
    const q = questionOf(r.question_id);
    const pending = r.status === 'pending';
    return h('div', { class: 'rrow' },
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-head' },
          h('code', {}, r.question_id),
          h('span', { class: 'chip' }, `👥 ${plural(r.hits, 'joueur')}`),
          h('span', { class: 'muted small' }, dateText(r.last_at))),
        h('div', { class: 'qrow-q', dir: 'auto' }, q ? q.question : '(question introuvable)'),
        q && q.answers
          ? h('div', { class: 'qrow-a', dir: 'auto' }, `✅ ${q.answers[q.correct]}`,
            q.accepted && q.accepted.length ? h('small', {}, `  ·  déjà acceptées : ${q.accepted.join(' · ')}`) : null)
          : null,
        h('div', { class: 'typed', dir: 'auto' }, '✍️ ', h('b', {}, r.typed))),
      h('div', { class: 'ractions' },
        pending ? h('button', { type: 'button', class: 'btn ok', onclick: () => acceptReport(r) }, '✅ Accepter') : null,
        pending
          ? h('button', { type: 'button', class: 'btn ghost', onclick: () => setReport(r, 'rejected', '❌ Signalement refusé') }, '❌ Refuser')
          : h('button', { type: 'button', class: 'btn ghost', onclick: () => setReport(r, 'pending', '↩️ Remis à traiter') }, '↩️ Remettre à traiter'),
        q ? h('button', { type: 'button', class: 'btn ghost', onclick: () => openEditor(q) }, '✏️ Question') : null));
  }

  async function setReport(r, status, message) {
    const { error } = await sb.from('reports').update({ status }).eq('id', r.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    toast(message);
    await loadReports();
  }

  // La réponse signalée devient une variante acceptée de la question, pour tout le monde
  async function acceptReport(r) {
    const q = questionOf(r.question_id);
    if (!q) return;
    const accepted = [...(q.accepted || [])];
    if (!accepted.some((a) => norm(a) === norm(r.typed))) accepted.push(clean(r.typed));
    const { data, error } = await sb.from('questions').update({ accepted }).eq('id', q.id).select().single();
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    putQuestion(data);
    renderQuestions();
    await setReport(r, 'accepted', `✅ « ${r.typed} » est maintenant acceptée pour ${q.id}`);
  }

  /* =====================================================================
     🎨 Thèmes
     ===================================================================== */
  function medal(t) {
    return h('span', { class: 'medal' }, t.image ? h('img', { src: t.image, alt: '' }) : t.emoji || '❓');
  }

  function tileArt(t) {
    return h('div', { class: 'tile-art', dir: 'rtl', style: `--c1:${t.color1};--c2:${t.color2}` },
      t.ribbon ? h('span', { class: 'ribbon' }, t.ribbon) : null,
      medal(t),
      h('b', {}, t.name || '…'),
      h('small', {}, t.description || ''));
  }

  function renderTopics() {
    const c = counts();
    $('#t-list').replaceChildren(...(topics.length ? topics.map((t) => {
      const n = c[t.id] || { all: 0, published: 0 };
      const visible = t.active && n.published >= MIN_QUESTIONS;
      return h('div', { class: `tcard${visible ? '' : ' off'}` },
        tileArt(t),
        h('div', { class: 'tcard-meta' },
          h('code', {}, t.id),
          h('span', { class: 'chip' }, t.type === 'love' ? '💕 questions libres' : '🎯 quiz'),
          h('span', { class: 'chip' }, `${n.published} publiée${n.published > 1 ? 's' : ''} / ${n.all}`),
          t.featured ? h('span', { class: 'chip' }, '⭐ en avant') : null,
          t.hard_only ? h('span', { class: 'chip' }, '🔴 sans choix') : null,
          !t.active
            ? h('span', { class: 'chip warn' }, '🙈 inactif')
            : n.published < MIN_QUESTIONS
              ? h('span', { class: 'chip warn' }, `⚠️ caché : ${n.published}/${MIN_QUESTIONS}`)
              : h('span', { class: 'chip ok' }, '👀 visible')),
        h('div', { class: 'tcard-actions' },
          h('button', { type: 'button', class: 'btn small', onclick: () => openTopicEditor(t) }, '✏️ Modifier'),
          h('button', {
            type: 'button',
            class: 'btn small',
            onclick: () => {
              $('#q-topic').value = t.id;
              renderQuestions();
              openTab('questions');
            },
          }, '📚 Questions'),
          h('button', { type: 'button', class: 'btn small primary', onclick: () => openEditor(null, t.id) }, '➕ Question')));
    }) : [h('p', { class: 'empty' }, 'Aucun thème : exécute supabase/2-seed.sql ou crée un thème.')]));
  }

  // <input type="color"> veut « #rrggbb »
  const fullColor = (c) => {
    const s = String(c || '').toLowerCase();
    return /^#[0-9a-f]{3}$/.test(s) ? `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}` : /^#[0-9a-f]{6}$/.test(s) ? s : '#0e5aa7';
  };

  function openTopicEditor(t = null) {
    editingTopic = t;
    $('#t-title').textContent = t ? `✏️ Thème « ${t.name} »` : '➕ Nouveau thème';
    $('#t-id').value = t ? t.id : '';
    $('#t-id').disabled = !!t;
    $('#t-type').value = t ? t.type : 'quiz';
    $('#t-type').disabled = !!t;
    $('#t-emoji').value = t ? t.emoji : '🎯';
    $('#t-name').value = t ? t.name : '';
    $('#t-description').value = t ? t.description : '';
    $('#t-color1').value = fullColor(t ? t.color1 : '#0E5AA7');
    $('#t-color2').value = fullColor(t ? t.color2 : '#083D77');
    $('#t-sort').value = t ? t.sort : Math.max(0, ...topics.map((x) => x.sort)) + 10;
    $('#t-ribbon').value = (t && t.ribbon) || '';
    $('#t-image').value = (t && t.image) || '';
    $('#t-featured').checked = !!(t && t.featured);
    $('#t-active').checked = t ? t.active : true;
    // 🔴 Sans choix : colonne ajoutée par supabase/maj/54-themes-sans-choix.sql
    const canHardOnly = hasHardOnly();
    $('#t-hard-only').checked = !!(t && t.hard_only);
    $('#t-hard-only').disabled = !canHardOnly || $('#t-type').value === 'love';
    $('#t-hard-only-hint').hidden = canHardOnly;
    $('#t-error').textContent = '';
    renderTopicPreview();
    $('#topic-editor').showModal();
    (t ? $('#t-name') : $('#t-id')).focus();
  }

  function readTopic() {
    const row = {
      name: clean($('#t-name').value),
      emoji: clean($('#t-emoji').value) || '❓',
      description: clean($('#t-description').value),
      color1: $('#t-color1').value,
      color2: $('#t-color2').value,
      sort: parseInt($('#t-sort').value, 10) || 100,
      ribbon: clean($('#t-ribbon').value) || null,
      image: clean($('#t-image').value) || null,
      featured: $('#t-featured').checked,
      active: $('#t-active').checked,
    };
    if (hasHardOnly()) row.hard_only = $('#t-hard-only').checked && $('#t-type').value !== 'love';
    return row;
  }

  // La base connaît-elle le réglage « 🔴 Sans choix » ? (sinon on ne l'envoie pas : l'enregistrement échouerait)
  const hasHardOnly = () => topics.some((t) => Object.prototype.hasOwnProperty.call(t, 'hard_only'));

  function renderTopicPreview() {
    $('#t-preview').replaceChildren(tileArt(readTopic()));
  }

  async function saveTopic(e) {
    e.preventDefault();
    const row = readTopic();
    const errors = [];
    if (!editingTopic) {
      row.id = clean($('#t-id').value).toLowerCase();
      row.type = $('#t-type').value;
      if (!TOPIC_ID.test(row.id)) errors.push('Identifiant : lettres minuscules sans accent, chiffres et tirets (ex. cuisine-tunisienne).');
      else if (topicOf(row.id)) errors.push('Cet identifiant existe déjà.');
    }
    if (!row.name) errors.push('Donne un nom au thème.');
    if (errors.length) {
      $('#t-error').textContent = errors.join(' ');
      return;
    }
    setBusy('#t-save', true);
    const query = editingTopic
      ? sb.from('topics').update(row).eq('id', editingTopic.id)
      : sb.from('topics').insert(row);
    const { data, error } = await query.select().single();
    setBusy('#t-save', false);
    if (error) {
      $('#t-error').textContent = errorText(error);
      return;
    }
    const created = !editingTopic;
    const i = topics.findIndex((t) => t.id === data.id);
    if (i >= 0) topics[i] = data;
    else topics.push(data);
    topics.sort((a, b) => a.sort - b.sort || (a.id < b.id ? -1 : 1));
    $('#topic-editor').close();
    toast(created
      ? `✅ Thème « ${data.name} » créé : ajoute-lui au moins ${MIN_QUESTIONS} questions pour qu'il apparaisse dans le jeu`
      : `✅ Thème « ${data.name} » enregistré`);
    renderAll();
  }

  /* =====================================================================
     🔐 Mots « كلمة السرّ » (tables kelma_categories / kelma_words — supabase/maj/44-kelma-mots.sql)
     ===================================================================== */
  const KELMA_MIN = 5;   // en dessous, la catégorie est cachée dans le jeu (voir js/data.js)
  const KELMA_PART = /^[\u0621-\u063A\u0641-\u064A\u0651\u0670]+$/;
  // Même comparaison que tools/kelma-to-sql.js : voyelles, chadda, hamza, ة/ه, ى/ي, « ال » et espaces ignorés
  const normWord = (s) => clean(s).normalize('NFC')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .split(' ').map((w) => w.replace(/^ال(?=..)/, '')).join('');
  const kelmaCat = (id) => (kelma && kelma.cats.find((c) => c.id === id)) || null;
  const sortCats = (list) => list.sort((a, b) => a.sort - b.sort || (a.id < b.id ? -1 : 1));

  async function loadKelma() {
    $('#k-summary').textContent = '⏳ Chargement…';
    try {
      const [cats, words] = await Promise.all([
        fetchAll('kelma_categories', ['sort', 'id']),
        fetchAll('kelma_words', ['category_id', 'id']),
      ]);
      kelma = { cats, words };
    } catch (e) {
      kelma = null;
      $('#k-summary').textContent = /kelma_/.test((e && e.message) || '')
        ? '⚠️ Les mots ne sont pas encore dans la base : exécute supabase/maj/44-kelma-mots.sql dans Supabase → SQL Editor.'
        : errorText(e);
      $('#k-list').replaceChildren();
      return;
    }
    renderKelma();
  }

  function renderKelma() {
    if (!kelma) return;
    const q = normWord($('#k-search').value);
    const byCat = new Map(kelma.cats.map((c) => [c.id, []]));
    kelma.words.forEach((w) => { if (byCat.has(w.category_id)) byCat.get(w.category_id).push(w); });
    const match = (w) => !q || normWord(w.word).includes(q);
    const found = kelma.words.filter(match).length;
    const playable = kelma.cats.filter((c) => c.active && byCat.get(c.id).length >= KELMA_MIN).length;
    $('#k-summary').textContent = `${plural(kelma.words.length, 'mot')} · ${plural(kelma.cats.length, 'catégorie')} `
      + `(${playable} dans le jeu)${q ? ` · ${found} trouvé(s)` : ''}`;
    const cards = kelma.cats
      .filter((c) => !q || byCat.get(c.id).some(match))
      .map((c) => kelmaCard(c, byCat.get(c.id), byCat.get(c.id).filter(match)));
    $('#k-list').replaceChildren(...(cards.length ? cards : [h('p', { class: 'empty' }, kelma.cats.length
      ? 'Aucun mot ne correspond.'
      : 'Aucune catégorie : exécute supabase/maj/44-kelma-mots.sql ou crée une catégorie ci-dessus.')]));
  }

  function kelmaCard(c, all, shown) {
    const n = all.length;
    const input = h('textarea', {
      rows: 2, dir: 'auto', spellcheck: 'false', 'aria-label': `Ajouter des mots dans ${c.name}`,
      placeholder: 'Ajouter des mots : un par ligne, ou séparés par des virgules — Ctrl + Entrée pour valider',
    });
    const add = h('button', { type: 'button', class: 'btn primary', onclick: () => addWords(c, input, add) }, '➕ Ajouter');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        addWords(c, input, add);
      }
    });
    return h('div', { class: `kcard${c.active ? '' : ' off'}` },
      h('div', { class: 'kcard-head' },
        h('span', { class: 'kcard-emoji', 'aria-hidden': 'true' }, c.emoji),
        h('b', { dir: 'auto' }, c.name),
        h('span', { class: 'chip' }, c.id),
        h('span', { class: `chip ${n >= KELMA_MIN ? 'ok' : 'warn'}` }, plural(n, 'mot')),
        c.active ? null : h('span', { class: 'chip archived' }, '🙈 masquée dans le jeu'),
        c.active && n < KELMA_MIN ? h('span', { class: 'chip warn' }, `cachée dans le jeu : moins de ${KELMA_MIN} mots`) : null,
        h('span', { class: 'kspacer' }),
        h('button', { type: 'button', class: 'btn small ghost', onclick: () => editCategory(c) }, '✏️ Modifier'),
        h('button', { type: 'button', class: 'btn small ghost', onclick: () => toggleCategory(c) }, c.active ? '🙈 Masquer' : '👀 Afficher'),
        h('button', { type: 'button', class: 'btn small ghost', title: 'Supprimer la catégorie', onclick: () => deleteCategory(c, n) }, '🗑️')),
      h('div', { class: 'kwords', dir: 'rtl' }, shown.length ? shown.map(wordChip) : h('span', { class: 'muted small' }, 'Aucun mot pour le moment.')),
      h('div', { class: 'kadd' }, input, add));
  }

  const wordChip = (w) => h('span', { class: 'kword' },
    h('span', { dir: 'auto' }, w.word),
    h('button', {
      type: 'button', class: 'kword-x', title: `Supprimer « ${w.word} »`, 'aria-label': `Supprimer ${w.word}`,
      onclick: () => deleteWord(w),
    }, '✕'));

  async function addWords(c, input, btn) {
    const typed = input.value.split(/[\n,،;؛]+/).map(clean).filter(Boolean);
    if (!typed.length) {
      toast('Écris au moins un mot.', 'error');
      return;
    }
    const known = new Map(kelma.words.map((w) => [normWord(w.word), w]));
    const rows = [];
    const dups = [];
    const invalid = [];
    typed.forEach((word) => {
      const parts = word.split(' ');
      if (parts.length > 3 || word.length < 2 || word.length > 30 || !parts.every((p) => KELMA_PART.test(p))) {
        invalid.push(word);
        return;
      }
      const same = known.get(normWord(word));
      if (same) {
        const where = kelmaCat(same.category_id);
        dups.push(`« ${word} »${same.id ? ` (déjà dans ${where ? where.name : same.category_id})` : ' (en double)'}`);
        return;
      }
      known.set(normWord(word), { word, category_id: c.id });
      rows.push({ category_id: c.id, word });
    });

    if (rows.length) {
      btn.disabled = true;
      const { data, error } = await sb.from('kelma_words').insert(rows).select();
      btn.disabled = false;
      if (error) {
        toast(/word_key|duplicate key/i.test(error.message || '')
          ? 'Un de ces mots existe déjà dans la base : clique sur 🔄 Actualiser puis réessaie.'
          : errorText(error), 'error');
        return;
      }
      kelma.words.push(...data);
    }
    renderKelma();
    // Les mots refusés restent dans la zone de saisie de la catégorie, pour être corrigés
    const box = $$('#k-list .kcard').find((card) => card.querySelector('.kcard-head .chip').textContent === c.id);
    if (box && invalid.length) box.querySelector('textarea').value = invalid.join('\n');
    const msg = [];
    if (rows.length) msg.push(`✅ ${rows.length} mot${rows.length > 1 ? 's' : ''} ajouté${rows.length > 1 ? 's' : ''} dans « ${c.name} »`);
    if (dups.length) msg.push(`🔁 déjà présents : ${dups.join(', ')}`);
    if (invalid.length) msg.push(`⛔ refusés (lettres arabes seulement, 1 à 3 mots) : ${invalid.join(', ')}`);
    toast(msg.join(' · '), rows.length ? '' : 'error');
  }

  async function deleteWord(w) {
    if (!confirm(`Supprimer le mot « ${w.word} » ?`)) return;
    const { error } = await sb.from('kelma_words').delete().eq('id', w.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    kelma.words = kelma.words.filter((x) => x.id !== w.id);
    renderKelma();
    toast(`🗑️ « ${w.word} » supprimé`);
  }

  async function createCategory(e) {
    e.preventDefault();
    if (!kelma) {
      toast('Exécute d\'abord supabase/maj/44-kelma-mots.sql dans Supabase.', 'error');
      return;
    }
    const row = {
      id: clean($('#k-cat-id').value).toLowerCase(),
      name: clean($('#k-cat-name').value),
      emoji: clean($('#k-cat-emoji').value) || '🔐',
      sort: Math.max(0, ...kelma.cats.map((c) => c.sort)) + 10,
    };
    const errors = [];
    if (!row.name) errors.push('Donne un nom à la catégorie.');
    if (!TOPIC_ID.test(row.id)) errors.push('Identifiant : lettres minuscules sans accent, chiffres et tirets (ex. makla).');
    else if (kelmaCat(row.id)) errors.push('Cet identifiant existe déjà.');
    if (errors.length) {
      toast(errors.join(' '), 'error');
      return;
    }
    setBusy('#k-cat-add', true);
    const { data, error } = await sb.from('kelma_categories').insert(row).select().single();
    setBusy('#k-cat-add', false);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    kelma.cats = sortCats([...kelma.cats, data]);
    $('#k-cat-form').reset();
    renderKelma();
    toast(`✅ Catégorie « ${data.name} » créée : ajoute-lui au moins ${KELMA_MIN} mots pour qu'elle apparaisse dans le jeu`);
  }

  async function updateCategory(c, patch, message) {
    const { data, error } = await sb.from('kelma_categories').update(patch).eq('id', c.id).select().single();
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    kelma.cats = sortCats(kelma.cats.map((x) => (x.id === data.id ? data : x)));
    renderKelma();
    toast(message(data));
  }

  function editCategory(c) {
    const name = prompt(`Nom de la catégorie « ${c.id} » (30 caractères max.) :`, c.name);
    if (name === null) return;
    const emoji = prompt('Emoji :', c.emoji);
    if (emoji === null) return;
    const sort = prompt('Ordre d\'affichage dans le jeu (plus petit = plus haut) :', String(c.sort));
    if (sort === null) return;
    const patch = { name: clean(name), emoji: clean(emoji) || '🔐', sort: Number.isFinite(parseInt(sort, 10)) ? parseInt(sort, 10) : c.sort };
    if (!patch.name || patch.name.length > 30) {
      toast('Le nom doit faire entre 1 et 30 caractères.', 'error');
      return;
    }
    updateCategory(c, patch, (d) => `✅ Catégorie « ${d.name} » enregistrée`);
  }

  function toggleCategory(c) {
    updateCategory(c, { active: !c.active }, (d) => (d.active ? `👀 « ${d.name} » visible dans le jeu` : `🙈 « ${d.name} » masquée dans le jeu`));
  }

  async function deleteCategory(c, n) {
    const question = n
      ? `Supprimer la catégorie « ${c.name} » ET ses ${plural(n, 'mot')} ? Action irréversible (tu peux plutôt la masquer).`
      : `Supprimer la catégorie « ${c.name} » ?`;
    if (!confirm(question)) return;
    const { error } = await sb.from('kelma_categories').delete().eq('id', c.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    kelma.cats = kelma.cats.filter((x) => x.id !== c.id);
    kelma.words = kelma.words.filter((w) => w.category_id !== c.id);
    renderKelma();
    toast(`🗑️ Catégorie « ${c.name} » supprimée`);
  }

  /* =====================================================================
     🎭 Gages des perdants de « كلمة السرّ » (table kelma_gages — supabase/maj/53-kelma-gages.sql)
     Le jeu tire 1 gage de chaque type à la fin de la partie ; l'équipe perdante en choisit un.
     ===================================================================== */
  const GAGE_KINDS = [
    { id: 'sing', emoji: '🎤', name: 'Chant', hint: 'ex. غنّي مقطع من أغنية تونسية قديمة' },
    { id: 'move', emoji: '💃', name: 'Mouvement / danse', hint: 'ex. ارقص رقصة الروبو 20 ثانية' },
    { id: 'act', emoji: '🎭', name: 'Imitation / défi', hint: 'ex. قلّد شخصية من «شوفلي حل»' },
  ];
  const GAGE_MAX = 160;
  const gageKey = (s) => norm(s).replace(/[^\p{L}\p{N}]+/gu, '');

  async function loadGages() {
    $('#g-summary').textContent = '⏳ Chargement…';
    try {
      gages = await fetchAll('kelma_gages', ['kind', 'sort', 'id']);
    } catch (e) {
      gages = null;
      $('#g-summary').textContent = /kelma_gages/.test((e && e.message) || '')
        ? '⚠️ Les gages ne sont pas encore dans la base : exécute supabase/maj/53-kelma-gages.sql dans Supabase → SQL Editor.'
        : errorText(e);
      $('#g-list').replaceChildren();
      return;
    }
    renderGages();
  }

  function renderGages() {
    if (!gages) return;
    const q = norm($('#g-search').value);
    const match = (g) => !q || norm(g.text).includes(q);
    const active = gages.filter((g) => g.active).length;
    const found = gages.filter(match).length;
    $('#g-summary').textContent = `${plural(gages.length, 'gage')} · ${active} proposé(s) dans le jeu`
      + `${q ? ` · ${found} trouvé(s)` : ''}`;
    $('#g-list').replaceChildren(...GAGE_KINDS.map((k) => {
      const all = gages.filter((g) => g.kind === k.id);
      return gageCard(k, all, all.filter(match));
    }));
  }

  function gageCard(k, all, shown) {
    const n = all.filter((g) => g.active).length;
    const input = h('textarea', {
      rows: 2, dir: 'auto', 'aria-label': `Ajouter des gages : ${k.name}`,
      placeholder: `Ajouter des gages, un par ligne (${k.hint}) — l'emoji ${k.emoji} est ajouté s'il manque — Ctrl + Entrée pour valider`,
    });
    const add = h('button', { type: 'button', class: 'btn primary', onclick: () => addGages(k, input, add) }, '➕ Ajouter');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        addGages(k, input, add);
      }
    });
    return h('div', { class: 'kcard' },
      h('div', { class: 'kcard-head' },
        h('span', { class: 'kcard-emoji', 'aria-hidden': 'true' }, k.emoji),
        h('b', {}, k.name),
        h('span', { class: `chip ${n ? 'ok' : 'warn'}` }, `${n} actif(s)`),
        n ? null : h('span', { class: 'chip warn' }, 'aucun gage de ce type ne sera proposé')),
      h('div', { class: 'gage-list' }, shown.length
        ? shown.map(gageRow)
        : h('span', { class: 'muted small' }, all.length ? 'Aucun gage ne correspond.' : 'Aucun gage pour le moment.')),
      h('div', { class: 'kadd' }, input, add));
  }

  const gageRow = (g) => h('div', { class: `gage-row${g.active ? '' : ' off'}` },
    h('span', { class: 'gtext', dir: 'auto' }, g.text),
    g.active ? null : h('span', { class: 'chip archived' }, '🙈 masqué'),
    h('button', { type: 'button', class: 'btn small ghost', title: 'Modifier', onclick: () => editGage(g) }, '✏️'),
    h('button', {
      type: 'button', class: 'btn small ghost', title: g.active ? 'Masquer dans le jeu' : 'Proposer de nouveau', onclick: () => toggleGage(g),
    }, g.active ? '🙈' : '👀'),
    h('button', { type: 'button', class: 'btn small ghost', title: 'Supprimer', onclick: () => deleteGage(g) }, '🗑️'));

  // Emoji du type ajouté devant un gage qui commence par une lettre ou un chiffre
  const withEmoji = (k, text) => (/^[\p{L}\p{N}«"(]/u.test(text) ? `${k.emoji} ${text}` : text);

  function checkGage(text) {
    if (text.length < 3) return 'trop court (3 caractères minimum)';
    if (text.length > GAGE_MAX) return `trop long (${GAGE_MAX} caractères maximum)`;
    return '';
  }

  async function addGages(k, input, btn) {
    const typed = input.value.split(/\n+/).map(clean).filter(Boolean).map((t) => withEmoji(k, t));
    if (!typed.length) {
      toast('Écris au moins un gage.', 'error');
      return;
    }
    const known = new Set(gages.filter((g) => g.kind === k.id).map((g) => gageKey(g.text)));
    let sort = Math.max(0, ...gages.filter((g) => g.kind === k.id).map((g) => g.sort || 0));
    const rows = [];
    const dups = [];
    const invalid = [];
    typed.forEach((text) => {
      const why = checkGage(text);
      if (why) {
        invalid.push(`« ${text} » : ${why}`);
        return;
      }
      if (known.has(gageKey(text))) {
        dups.push(`« ${text} »`);
        return;
      }
      known.add(gageKey(text));
      sort += 10;
      rows.push({ kind: k.id, text, sort });
    });
    if (rows.length) {
      btn.disabled = true;
      const { data, error } = await sb.from('kelma_gages').insert(rows).select();
      btn.disabled = false;
      if (error) {
        toast(/duplicate key/i.test(error.message || '')
          ? 'Un de ces gages existe déjà : clique sur 🔄 Actualiser puis réessaie.'
          : errorText(error), 'error');
        return;
      }
      gages.push(...data);
      input.value = '';
    }
    renderGages();
    const msg = [];
    if (rows.length) msg.push(`✅ ${plural(rows.length, 'gage')} ajouté(s) dans « ${k.name} »`);
    if (dups.length) msg.push(`🔁 déjà présents : ${dups.join(', ')}`);
    if (invalid.length) msg.push(`⛔ refusés : ${invalid.join(' ; ')}`);
    toast(msg.join(' · '), rows.length ? '' : 'error');
  }

  async function updateGage(g, patch, message) {
    const { data, error } = await sb.from('kelma_gages').update(patch).eq('id', g.id).select().single();
    if (error) {
      toast(/duplicate key/i.test(error.message || '') ? 'Ce gage existe déjà.' : errorText(error), 'error');
      return;
    }
    gages = gages.map((x) => (x.id === data.id ? data : x));
    renderGages();
    toast(message(data));
  }

  function editGage(g) {
    const k = GAGE_KINDS.find((x) => x.id === g.kind) || GAGE_KINDS[0];
    const typed = prompt(`Modifier le gage (${k.emoji} ${k.name}, ${GAGE_MAX} caractères max.) :`, g.text);
    if (typed === null) return;
    const text = withEmoji(k, clean(typed));
    const why = checkGage(text);
    if (why) {
      toast(`Gage ${why}.`, 'error');
      return;
    }
    if (text === g.text) return;
    if (gages.some((x) => x.id !== g.id && x.kind === g.kind && gageKey(x.text) === gageKey(text))) {
      toast('Ce gage existe déjà dans ce type.', 'error');
      return;
    }
    updateGage(g, { text }, () => '✅ Gage enregistré');
  }

  function toggleGage(g) {
    updateGage(g, { active: !g.active }, (d) => (d.active ? '👀 Gage de nouveau proposé dans le jeu' : '🙈 Gage masqué dans le jeu'));
  }

  async function deleteGage(g) {
    if (!confirm(`Supprimer ce gage ?\n\n${g.text}\n\n(tu peux aussi simplement le masquer 🙈)`)) return;
    const { error } = await sb.from('kelma_gages').delete().eq('id', g.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    gages = gages.filter((x) => x.id !== g.id);
    renderGages();
    toast('🗑️ Gage supprimé');
  }

  /* =====================================================================
     👥 Joueurs (modération des pseudos — phase 2)
     ===================================================================== */
  async function loadPlayers() {
    $('#p-summary').textContent = '⏳ Chargement…';
    const { data, error } = await sb.from('profiles')
      .select('id, pseudo, avatar, governorate, xp, banned, created_at')
      .order('xp', { ascending: false })
      .limit(1000);
    if (error) {
      players = [];
      $('#p-summary').textContent = /profiles/.test(error.message || '')
        ? '⚠️ Les comptes joueurs ne sont pas encore installés : exécute supabase/maj/02-comptes-classements.sql.'
        : errorText(error);
      $('#p-list').replaceChildren();
      return;
    }
    players = data;
    renderPlayers();
  }

  function renderPlayers() {
    if (!players) return;
    const terms = norm($('#p-search').value).split(' ').filter(Boolean);
    const onlyBanned = $('#p-filter').value === 'banned';
    const list = players.filter((p) => (!onlyBanned || p.banned) && terms.every((t) => norm(p.pseudo).includes(t)));
    const banned = players.filter((p) => p.banned).length;
    $('#p-summary').textContent = `${plural(players.length, 'joueur')} · ${plural(banned, 'banni')}`
      + (list.length !== players.length ? ` · ${list.length} affiché(s)` : '');
    $('#p-list').replaceChildren(...(list.length ? list.slice(0, MAX_ROWS).map(playerRow)
      : [h('p', { class: 'empty' }, players.length ? 'Aucun joueur ne correspond.' : 'Aucun joueur inscrit pour le moment.')]));
  }

  function playerRow(p) {
    return h('div', { class: `rrow${p.banned ? ' banned' : ''}` },
      h('span', { class: 'p-avatar', 'aria-hidden': 'true' }, p.avatar),
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-q', dir: 'auto' }, p.pseudo),
        h('div', { class: 'qrow-head' },
          h('span', { class: 'chip' }, `⭐ ${p.xp} XP`),
          p.governorate ? h('span', { class: 'chip' }, `📍 ${p.governorate}`) : null,
          p.banned ? h('span', { class: 'chip warn' }, '🚫 banni') : null,
          h('span', { class: 'muted small' }, `inscrit le ${dateText(p.created_at)}`))),
      h('div', { class: 'ractions' },
        h('button', { type: 'button', class: 'btn ghost', onclick: () => renamePlayer(p) }, '✏️ Renommer'),
        h('button', { type: 'button', class: p.banned ? 'btn ok' : 'btn ghost', onclick: () => banPlayer(p, !p.banned) },
          p.banned ? '✅ Réactiver' : '🚫 Bannir')));
  }

  async function updatePlayer(p, patch, message) {
    const { data, error } = await sb.from('profiles').update(patch).eq('id', p.id)
      .select('id, pseudo, avatar, governorate, xp, banned, created_at').single();
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    players = players.map((x) => (x.id === data.id ? data : x));
    renderPlayers();
    toast(message(data));
  }

  function renamePlayer(p) {
    const name = prompt(`Nouveau pseudo pour « ${p.pseudo} » (2 à 16 caractères) :`, p.pseudo);
    if (name === null) return;
    const pseudo = clean(name);
    if (pseudo.length < 2 || pseudo.length > 16) {
      toast('Le pseudo doit faire entre 2 et 16 caractères.', 'error');
      return;
    }
    if (pseudo !== p.pseudo) updatePlayer(p, { pseudo }, (d) => `✏️ Renommé en « ${d.pseudo} »`);
  }

  function banPlayer(p, banned) {
    if (banned && !confirm(`Bannir « ${p.pseudo} » ? Il disparaîtra des classements.`)) return;
    updatePlayer(p, { banned }, (d) => (d.banned ? `🚫 « ${d.pseudo} » banni` : `✅ « ${d.pseudo} » réactivé`));
  }

  /* =====================================================================
     🚩 Joueurs signalés depuis le jeu (supabase/maj/52-signaler-bloquer.sql)
     Apple / Google : réagir en moins de 24 h (bannir, renommer ou classer sans suite)
     ===================================================================== */
  const PR_REASONS = {
    pseudo: '🙊 Pseudo / avatar', insult: '🤬 Insultes', cheat: '🎭 Triche', spam: '📨 Harcèlement / spam', other: '❓ Autre',
  };
  const PR_CONTEXTS = {
    ranking: 'classement', friends: 'amis', search: 'recherche', invite: 'invitation', online: 'jeu en ligne', other: 'autre',
  };
  let playerReports = [];
  let prProfiles = new Map(); // id → { id, pseudo, avatar, banned } (joueurs signalés + auteurs)

  async function loadPlayerReports() {
    const status = $('#pr-status').value;
    $('#pr-summary').textContent = '⏳ Chargement…';
    const [list, pending] = await Promise.all([
      sb.from('player_reports').select('*').eq('status', status).order('created_at', { ascending: false }).limit(500),
      sb.from('player_reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);
    if (list.error) {
      playerReports = [];
      $('#players-badge').hidden = true;
      $('#pr-summary').textContent = /player_reports/.test(list.error.message || '')
        ? '⚠️ Signalements de joueurs pas encore installés : exécute supabase/maj/52-signaler-bloquer.sql.'
        : errorText(list.error);
      $('#pr-list').replaceChildren();
      return;
    }
    playerReports = list.data || [];
    const n = pending.count || 0;
    $('#players-badge').textContent = String(n);
    $('#players-badge').hidden = !n;
    const ids = [...new Set(playerReports.flatMap((r) => [r.reported, r.reporter]).filter(Boolean))];
    prProfiles = new Map();
    for (let i = 0; i < ids.length; i += 150) {
      const { data } = await sb.from('profiles').select('id, pseudo, avatar, banned').in('id', ids.slice(i, i + 150));
      (data || []).forEach((p) => prProfiles.set(p.id, p));
    }
    renderPlayerReports();
  }

  // Un bloc par joueur signalé (le plus signalé d'abord)
  function renderPlayerReports() {
    const pending = $('#pr-status').value === 'pending';
    const groups = new Map();
    playerReports.forEach((r) => {
      if (!groups.has(r.reported)) groups.set(r.reported, { id: r.reported, items: [] });
      groups.get(r.reported).items.push(r);
    });
    const list = [...groups.values()].sort((a, b) => b.items.length - a.items.length
      || String(b.items[0].created_at).localeCompare(String(a.items[0].created_at)));
    $('#pr-summary').textContent = `${plural(playerReports.length, 'signalement')} · ${plural(list.length, 'joueur')}`;
    $('#pr-list').replaceChildren(...(list.length ? list.map(playerReportRow)
      : [h('p', { class: 'empty' }, pending ? '🎉 Aucun joueur signalé à traiter.' : 'Rien pour le moment.')]));
  }

  function playerReportRow(g) {
    const p = prProfiles.get(g.id) || null;
    const latest = g.items[0];
    const oldest = g.items[g.items.length - 1];
    const waiting = g.items.filter((r) => r.status === 'pending');
    const hours = waiting.length ? (Date.now() - new Date(waiting[waiting.length - 1].created_at)) / 36e5 : 0;
    const reporters = new Set(g.items.map((r) => r.reporter).filter(Boolean)).size;
    const by = (r) => (r.reporter ? `par ${(prProfiles.get(r.reporter) || {}).pseudo || 'un joueur'}` : 'sans compte');
    return h('div', { class: `rrow prow${p && p.banned ? ' banned' : ''}` },
      h('span', { class: 'p-avatar', 'aria-hidden': 'true' }, p ? p.avatar : '❔'),
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-q', dir: 'auto' }, p ? p.pseudo : latest.reported_pseudo,
          p && p.pseudo !== oldest.reported_pseudo ? h('small', { class: 'muted' }, `  (signalé sous « ${oldest.reported_pseudo} »)`) : null),
        h('div', { class: 'qrow-head' },
          h('span', { class: 'chip warn' }, `🚩 ${plural(g.items.length, 'signalement')}`),
          h('span', { class: 'chip' }, `👥 ${reporters} joueur(s) connecté(s)`),
          p && p.banned ? h('span', { class: 'chip warn' }, reporters >= 3 ? '🚫 suspendu (🤖 auto ou admin)' : '🚫 banni') : null,
          p ? null : h('span', { class: 'chip' }, '🗑️ compte supprimé'),
          waiting.length && hours >= 12 ? h('span', { class: 'chip warn' }, `⏰ en attente depuis ${Math.floor(hours)} h`) : null),
        h('ul', { class: 'pr-items' },
          g.items.slice(0, 10).map((r) => h('li', { dir: 'auto' },
            `${PR_REASONS[r.reason] || r.reason} · ${PR_CONTEXTS[r.context] || r.context} · ${dateText(r.created_at)} · ${by(r)}`,
            r.excerpt ? h('span', {}, ' · a écrit : ', h('q', {}, r.excerpt)) : null)),
          g.items.length > 10 ? h('li', { class: 'muted' }, `… et ${g.items.length - 10} autre(s)`) : null)),
      h('div', { class: 'ractions' },
        p && !p.banned ? h('button', { type: 'button', class: 'btn danger', onclick: () => banReported(g, p) }, '🚫 Bannir') : null,
        p && p.banned ? h('button', { type: 'button', class: 'btn ok', onclick: () => unbanReported(p) }, '✅ Réactiver') : null,
        p ? h('button', { type: 'button', class: 'btn ghost', onclick: () => renameReported(g, p) }, '✏️ Renommer') : null,
        waiting.length
          ? h('button', { type: 'button', class: 'btn ghost', onclick: () => setPlayerReports(g, 'done', '✅ Marqué comme traité') }, '✅ Traité')
          : null,
        waiting.length
          ? h('button', { type: 'button', class: 'btn ghost', onclick: () => setPlayerReports(g, 'dismissed', '❌ Classé sans suite') }, '❌ Sans suite')
          : h('button', { type: 'button', class: 'btn ghost', onclick: () => setPlayerReports(g, 'pending', '↩️ Remis à traiter') }, '↩️ Remettre à traiter')));
  }

  async function setPlayerReports(g, status, message) {
    const ids = g.items.map((r) => r.id);
    const { error } = await sb.from('player_reports')
      .update({ status, handled_at: status === 'pending' ? null : new Date().toISOString() })
      .in('id', ids);
    if (error) {
      toast(errorText(error), 'error');
      return false;
    }
    if (message) toast(message);
    await loadPlayerReports();
    return true;
  }

  async function setBanned(p, banned) {
    const { error } = await sb.from('profiles').update({ banned }).eq('id', p.id);
    if (error) {
      toast(errorText(error), 'error');
      return false;
    }
    if (players) players = players.map((x) => (x.id === p.id ? { ...x, banned } : x));
    renderPlayers();
    return true;
  }

  async function banReported(g, p) {
    if (!confirm(`Bannir « ${p.pseudo} » ? Il disparaît des classements, du jeu en ligne et des amis.`)) return;
    if (await setBanned(p, true)) await setPlayerReports(g, 'done', `🚫 « ${p.pseudo} » banni · signalements traités`);
  }

  async function unbanReported(p) {
    if (!confirm(`Réactiver « ${p.pseudo} » ?`)) return;
    if (await setBanned(p, false)) {
      toast(`✅ « ${p.pseudo} » réactivé`);
      await loadPlayerReports();
    }
  }

  async function renameReported(g, p) {
    const name = prompt(`Nouveau pseudo pour « ${p.pseudo} » (2 à 16 caractères) :`, p.pseudo);
    if (name === null) return;
    const pseudo = clean(name);
    if (pseudo.length < 2 || pseudo.length > 16) {
      toast('Le pseudo doit faire entre 2 et 16 caractères.', 'error');
      return;
    }
    const { error } = await sb.from('profiles').update({ pseudo }).eq('id', p.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    if (players) players = players.map((x) => (x.id === p.id ? { ...x, pseudo } : x));
    renderPlayers();
    await setPlayerReports(g, 'done', `✏️ Renommé en « ${pseudo} » · signalements traités`);
  }

  /* =====================================================================
     📊 Statistiques : taux de réussite par question + 🐞 erreurs du jeu (supabase/maj/64-stats-erreurs.sql)
     ===================================================================== */
  const missingStatsSql = (e) => /question_stats|client_errors|does not exist|schema cache|PGRST205|42P01/i
    .test(`${(e && e.message) || ''} ${(e && e.code) || ''}`);
  const STATS_SQL_HINT = '⚠️ Exécute d\'abord supabase/maj/64-stats-erreurs.sql dans Supabase (SQL Editor).';

  // Réponses d'une question pour un niveau (ou tous) → { n, ok, pct } ; null s'il n'y en a pas
  function rateOf(s, level) {
    if (!s) return null;
    const levels = level === 'all' ? Object.keys(LEVEL_NAMES) : [level];
    const n = levels.reduce((sum, l) => sum + (s[`${l}_n`] || 0), 0);
    const ok = levels.reduce((sum, l) => sum + (s[`${l}_ok`] || 0), 0);
    return n ? { n, ok, pct: Math.round((ok / n) * 100) } : null;
  }

  function rateChip(rate) {
    const kind = rate.pct < RATE_LOW ? ' warn' : rate.pct > RATE_HIGH ? ' ok' : '';
    const hint = rate.pct < RATE_LOW ? ' : presque jamais trouvée (fausse ? ambiguë ?)'
      : rate.pct > RATE_HIGH ? ' : presque toujours trouvée (trop facile ?)' : '';
    return h('span', { class: `chip${kind}`, title: `Taux de réussite sur ${rate.n} réponses${hint}` }, `📊 ${rate.pct} %`);
  }

  async function loadStats() {
    $('#s-summary').textContent = '⏳ Chargement…';
    try {
      const rows = await fetchAll('question_stats', ['question_id']);
      stats = new Map(rows.map((r) => [r.question_id, r]));
    } catch (e) {
      stats = new Map();
      $('#s-summary').textContent = missingStatsSql(e) ? STATS_SQL_HINT : errorText(e);
      $('#s-list').replaceChildren();
      return;
    }
    renderStats();
    renderQuestions(); // pastilles 📊 dans la liste des questions
  }

  function renderStats() {
    if (!stats) return;
    const topicId = $('#s-topic').value;
    const level = $('#s-level').value;
    const min = Number($('#s-min').value) || 1;
    const sort = $('#s-sort').value;
    const list = [];
    let answers = 0;
    stats.forEach((s, id) => {
      const q = questionOf(id);
      const all = rateOf(s, 'all');
      if (all) answers += all.n;
      if (!q || q.status !== 'published' || (topicId && q.topic_id !== topicId)) return;
      const rate = rateOf(s, level);
      if (rate && rate.n >= min) list.push({ q, rate });
    });
    const byRate = (a, b) => (sort === 'high' ? b.rate.pct - a.rate.pct : a.rate.pct - b.rate.pct) || b.rate.n - a.rate.n;
    list.sort(sort === 'n' ? (a, b) => b.rate.n - a.rate.n : byRate);
    const low = list.filter((x) => x.rate.pct < RATE_LOW).length;
    const high = list.filter((x) => x.rate.pct > RATE_HIGH).length;
    const more = list.length > MAX_ROWS ? ` — les ${MAX_ROWS} premières sont affichées` : '';
    $('#s-summary').textContent = stats.size
      ? `${plural(answers, 'réponse')} enregistrée(s) · ${plural(list.length, 'question')} affichée(s) · `
        + `⚠️ ${low} sous ${RATE_LOW} % · ✅ ${high} au-dessus de ${RATE_HIGH} %${more}`
      : '';
    $('#s-list').replaceChildren(...(list.length ? list.slice(0, MAX_ROWS).map(statRow)
      : [h('p', { class: 'empty' }, stats.size ? 'Aucune question ne correspond (baisse le nombre minimum de réponses ?).'
        : 'Pas encore de réponses enregistrées : elles arrivent au fil des parties des joueurs.')]));
  }

  function statRow({ q, rate }) {
    const topic = topicOf(q.topic_id);
    const s = stats.get(q.id);
    const perLevel = Object.keys(LEVEL_NAMES).map((l) => {
      const r = rateOf(s, l);
      return r ? `${LEVEL_NAMES[l]} ${r.pct} % (${r.ok}/${r.n})` : null;
    }).filter(Boolean).join('   ·   ');
    return h('div', { class: 'rrow' },
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-head' },
          rateChip(rate),
          h('span', { class: 'chip' }, plural(rate.n, 'réponse')),
          topic ? h('span', { class: 'chip' }, `${topic.emoji} ${topic.name}`) : null,
          h('code', {}, q.id)),
        h('div', { class: 'qrow-q', dir: 'auto' }, q.question),
        q.answers ? h('div', { class: 'qrow-a', dir: 'auto' }, `✅ ${q.answers[q.correct]}`,
          h('small', {}, `  ·  ${q.answers.filter((_, i) => i !== q.correct).join('  ·  ')}`)) : null,
        h('div', { class: 'muted small', dir: 'auto' }, perLevel)),
      h('div', { class: 'ractions' },
        h('button', { type: 'button', class: 'btn ghost', onclick: () => openEditor(q) }, '✏️ Modifier'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => resetStats(q) }, '🔄 Remettre à zéro')));
  }

  async function resetStats(q) {
    if (!confirm(`Remettre à zéro les réponses enregistrées pour ${q.id} ? (à faire après avoir corrigé la question)`)) return;
    const { error } = await sb.from('question_stats').delete().eq('question_id', q.id);
    if (error) {
      toast(errorText(error), 'error');
      return;
    }
    stats.delete(q.id);
    renderStats();
    renderQuestions();
    toast(`🔄 Chiffres de ${q.id} remis à zéro`);
  }

  async function loadErrors() {
    $('#e-summary').textContent = '⏳ Chargement…';
    const { data, error } = await sb.from('client_errors').select('*').order('last_at', { ascending: false }).limit(300);
    if (error) {
      clientErrors = [];
      $('#e-summary').textContent = missingStatsSql(error) ? STATS_SQL_HINT : errorText(error);
      $('#e-list').replaceChildren();
      renderErrorsBadge();
      return;
    }
    clientErrors = data;
    renderErrors();
  }

  const WEEK = 7 * 24 * 3600 * 1000;
  const recentErrors = () => (clientErrors || []).filter((x) => Date.now() - new Date(x.last_at).getTime() < WEEK);

  function renderErrorsBadge() {
    const n = recentErrors().length;
    const badge = $('#errors-badge');
    badge.textContent = String(n);
    badge.hidden = !n;
  }

  function renderErrors() {
    if (!clientErrors) return;
    renderErrorsBadge();
    const hits = clientErrors.reduce((sum, x) => sum + x.hits, 0);
    const n = clientErrors.length;
    $('#e-summary').textContent = n
      ? `${n} ${n > 1 ? 'erreurs différentes' : 'erreur'} (${hits} fois en tout) · ${recentErrors().length} vue(s) ces 7 derniers jours`
      : '';
    $('#e-clear').disabled = !clientErrors.length;
    $('#e-list').replaceChildren(...(clientErrors.length ? clientErrors.map(errorRow)
      : [h('p', { class: 'empty' }, '✅ Aucune erreur remontée par le jeu.')]));
  }

  function errorRow(x) {
    return h('div', { class: 'rrow' },
      h('div', { class: 'grow' },
        h('div', { class: 'qrow-head' },
          h('span', { class: 'chip warn' }, `🐞 ${x.hits} fois`),
          x.platform ? h('span', { class: 'chip' }, x.platform) : null,
          x.version ? h('span', { class: 'chip' }, x.version) : null,
          x.screen ? h('span', { class: 'chip', title: 'Écran ouvert à ce moment' }, x.screen) : null,
          h('span', { class: 'muted small' }, `dernière fois le ${dateText(x.last_at)} · 1ʳᵉ fois le ${dateText(x.first_at)}`)),
        h('div', { class: 'qrow-q' }, x.message),
        x.source ? h('code', {}, x.source) : null,
        x.stack ? h('details', {}, h('summary', {}, 'Pile d\'appels'), h('pre', { class: 'code' }, x.stack)) : null),
      h('div', { class: 'ractions' },
        h('button', { type: 'button', class: 'btn ghost', onclick: () => deleteErrors([x.id]) }, '✅ Effacer')));
  }

  async function deleteErrors(ids) {
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await sb.from('client_errors').delete().in('id', ids.slice(i, i + 100));
      if (error) {
        toast(errorText(error), 'error');
        return;
      }
    }
    const gone = new Set(ids);
    clientErrors = clientErrors.filter((x) => !gone.has(x.id));
    renderErrors();
    toast(ids.length > 1 ? `✅ ${ids.length} erreurs effacées` : '✅ Erreur effacée');
  }

  function clearErrors() {
    if (!clientErrors || !clientErrors.length) return;
    if (!confirm(`Effacer les ${clientErrors.length} erreurs ? (à faire après avoir publié une correction)`)) return;
    deleteErrors(clientErrors.map((x) => x.id));
  }

  /* =====================================================================
     Événements
     ===================================================================== */
  $$('#tabs button').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
  $('#login-form').addEventListener('submit', login);
  $('#logout').addEventListener('click', async () => {
    await sb.auth.signOut();
    enter(null);
  });

  $('#q-topic').addEventListener('change', renderQuestions);
  $('#q-status').addEventListener('change', renderQuestions);
  $('#q-reason').addEventListener('change', renderQuestions);
  $('#q-search').addEventListener('input', debounce(renderQuestions, 150));
  $('#q-new').addEventListener('click', () => openEditor(null, $('#q-topic').value));
  $('#q-purge').addEventListener('click', purgeArchived);
  $('#b-reason').addEventListener('change', renderQuestions);
  $('#b-apply').addEventListener('click', applyReasonToArchived);
  $('#b-archive').addEventListener('click', archiveWithReason);

  $('#q-form').addEventListener('submit', saveQuestion);
  $('#q-form').addEventListener('input', renderPreview);
  $('#f-topic').addEventListener('change', updateEditorType);
  $('#f-archive').addEventListener('click', toggleArchive);
  $('#f-file').addEventListener('change', uploadPhoto);

  $('#imp-check').addEventListener('click', buildImport);
  $('#imp-go').addEventListener('click', runImport);
  $('#imp-file').addEventListener('change', loadImportFile);
  $('#imp-text').addEventListener('input', () => {
    importRows = [];
    renderImport();
  });
  ['#imp-topic', '#imp-status'].forEach((sel) => $(sel).addEventListener('change', () => {
    if (importRows.length) buildImport();
  }));

  $('#r-status').addEventListener('change', loadReports);
  $('#r-reload').addEventListener('click', loadReports);

  $('#t-new').addEventListener('click', () => openTopicEditor(null));
  $('#t-form').addEventListener('submit', saveTopic);
  $('#t-form').addEventListener('input', renderTopicPreview);
  // « 🔴 Sans choix » n'a pas de sens pour les questions libres (💕)
  $('#t-type').addEventListener('change', () => {
    $('#t-hard-only').disabled = !hasHardOnly() || $('#t-type').value === 'love';
  });

  $('#p-search').addEventListener('input', debounce(renderPlayers, 150));
  $('#p-filter').addEventListener('change', renderPlayers);
  $('#p-reload').addEventListener('click', loadPlayers);
  $('#pr-status').addEventListener('change', loadPlayerReports);
  $('#pr-reload').addEventListener('click', loadPlayerReports);

  $('#k-search').addEventListener('input', debounce(renderKelma, 150));
  $('#k-reload').addEventListener('click', loadKelma);
  $('#k-cat-form').addEventListener('submit', createCategory);

  $('#g-search').addEventListener('input', debounce(renderGages, 150));
  $('#g-reload').addEventListener('click', loadGages);

  ['#s-topic', '#s-level', '#s-sort', '#s-min'].forEach((sel) => $(sel).addEventListener('change', renderStats));
  $('#s-reload').addEventListener('click', loadStats);
  $('#e-reload').addEventListener('click', loadErrors);
  $('#e-clear').addEventListener('click', clearErrors);

  $$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

  init();
})();




