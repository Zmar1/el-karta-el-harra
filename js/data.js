/**
 * Source des questions : base de données Supabase, avec repli sur les questions intégrées.
 *
 *  1. Au démarrage (synchrone, avant le moteur) : le jeu prend le dernier catalogue téléchargé, mémorisé
 *     sur le téléphone ; sinon les questions intégrées (js/topics/*.js) → démarrage instantané, même hors ligne.
 *  2. Data.refresh() demande à Supabase si le catalogue a changé (game_catalog) : si oui, il le télécharge,
 *     le mémorise et l'applique aussitôt (les parties en cours gardent leurs cartes).
 *  3. Data.report() envoie une réponse écrite refusée à l'admin (page admin → Signalements).
 *     Sans Internet, le signalement attend dans une file et part au prochain lancement.
 *  4. Data.recordAnswer() note, de façon anonyme, si une question a été trouvée ou ratée (par niveau) : envoi groupé
 *     → page admin → 📊 Statistiques (supabase/maj/64-stats-erreurs.sql).
 *  5. Les erreurs du jeu (window.onerror, promesses rejetées) sont envoyées, anonymes et regroupées, à la page admin.
 *  Le catalogue est mémorisé dans localStorage (lu tout de suite au démarrage) ; s'il devient trop gros pour
 *  localStorage, il est gardé dans IndexedDB et appliqué dès qu'il est lu (comme une mise à jour).
 *
 * Sans configuration (js/config.js vide), rien ne change : questions intégrées uniquement.
 *
 * Format d'une question reçue (voir game_catalog dans supabase/1-schema.sql) :
 *   { id, topic, q, a: [3 choix], c, f, img, credit, alt: [réponses acceptées], typable: false, since: 'AAAA-MM-JJ' }
 * Mots de « 🔐 كلمة السرّ » (champ kelma, gérés dans l'admin → « 🔐 Mots ») : ils remplacent ceux de js/words.js
 *   [{ id, name, emoji, words: ['…', …] }]  — absent = on garde la liste intégrée.
 */
const Data = (() => {
  'use strict';

  const CACHE_KEY = 'quizcards.catalog';
  const QUEUE_KEY = 'quizcards.reports';
  const STATS_KEY = 'quizcards.stats';               // réponses à envoyer (📊 taux de réussite par question)
  const ERRORS_KEY = 'quizcards.errors';             // erreurs du jeu à envoyer (🐞)
  const IDB_FLAG = 'quizcards.catalog.idb';          // catalogue gardé dans IndexedDB (trop gros pour localStorage)
  const IDB_NAME = 'karta-harra';
  const IDB_STORE = 'kv';
  const IMG_CACHE = 'karta-harra-img';             // photos hébergées dans Supabase (servies hors ligne par sw.js)
  const MIN_QUESTIONS = 10;                   // un thème avec moins de questions publiées reste caché
  const MIN_KELMA = 5;                        // une catégorie « كلمة السرّ » avec moins de mots reste cachée
  const MIN_KELMA_TOTAL = 30;                 // moins de mots au total : liste reçue ignorée (base abîmée ?)
  const CHECK_EVERY = 10 * 60 * 1000;         // nouvelle vérification au plus toutes les 10 min
  const TIMEOUT = 10000;
  const FALLBACK_COLORS = ['#0E5AA7', '#083D77'];
  const STATS_BATCH = 20;                     // réponses envoyées par paquets
  const STATS_MAX = 200;                      // au plus 200 réponses en attente sur le téléphone
  const ERRORS_PER_SESSION = 10;              // au plus 10 erreurs différentes envoyées par lancement
  const RETRY_LATER = 15 * 60 * 1000;         // envoi refusé (SQL pas encore exécuté ?) : nouvel essai 15 min après

  const conf = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
  const base = apiUrl(conf.supabaseUrl);
  const key = String(conf.supabasePublishableKey || conf.supabaseAnonKey || '').trim();
  const secret = isSecretKey(key);
  const enabled = !secret && /^https:\/\/[^\s/]+$/.test(base) && key.length > 20;
  if (secret) {
    console.error('⛔ js/config.js contient une clé SECRÈTE : base de données désactivée. '
      + 'Mets la « Publishable key » (sb_publishable_…) et supprime cette clé secrète dans Supabase si elle a été publiée.');
  }

  const listeners = [];
  let current = { source: 'bundle', version: null, count: 0 };
  let lastCheck = 0;
  let checking = null;
  let flushing = null;

  /* ---------- Configuration ---------- */
  // Adresse de l'API : accepte aussi l'adresse du tableau de bord (supabase.com/dashboard/project/<id>/…)
  function apiUrl(url) {
    const u = String(url || '').trim().replace(/\/+$/, '');
    const dashboard = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
    return dashboard ? `https://${dashboard[1]}.supabase.co` : u.replace(/\/(rest|auth|storage)\/v1(\/.*)?$/i, '');
  }

  // Clé secrète (sb_secret_…) ou ancienne clé service_role : elle ne doit JAMAIS être dans le jeu
  function isSecretKey(k) {
    if (/^sb_secret_/i.test(k)) return true;
    try {
      const payload = (k.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload)).role === 'service_role';
    } catch (_) { return false; }
  }

  /* ---------- Stockage local ---------- */
  function read(k, fallback) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? fallback : JSON.parse(v);
    } catch (_) { return fallback; }
  }
  function write(k, value) {
    try {
      localStorage.setItem(k, JSON.stringify(value));
      return true;
    } catch (_) { return false; } // mémoire pleine : le catalogue reste utilisable pendant la session
  }
  function remove(k) {
    try { localStorage.removeItem(k); } catch (_) { /* ignoré */ }
  }

  /* ---------- IndexedDB : catalogue trop gros pour localStorage (~5 Mo par site) ---------- */
  function idb(mode, fn) {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponible'));
        return;
      }
      const open = indexedDB.open(IDB_NAME, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(IDB_STORE);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        let req = null;
        try {
          const tx = db.transaction(IDB_STORE, mode);
          req = fn(tx.objectStore(IDB_STORE));
          tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
          tx.onerror = () => { db.close(); reject(tx.error); };
          tx.onabort = () => { db.close(); reject(tx.error); };
        } catch (e) {
          db.close();
          reject(e);
        }
      };
    });
  }

  // Mémorise le catalogue : localStorage d'abord (lu tout de suite au prochain démarrage), sinon IndexedDB
  function saveCatalog(entry) {
    if (write(CACHE_KEY, entry)) {
      remove(IDB_FLAG);
      return;
    }
    remove(CACHE_KEY); // ancienne version devenue inutile : on libère la place
    idb('readwrite', (s) => s.put(entry, 'catalog'))
      .then(() => write(IDB_FLAG, { url: entry.url, version: entry.catalog.version }))
      .catch(() => { /* aucune place : le catalogue reste utilisable pendant la session */ });
  }

  /* ---------- API REST de Supabase ---------- */
  function headers() {
    const h = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`; // clé « anon » (JWT) ; inutile pour sb_publishable_…
    return h;
  }

  async function rpc(name, body, { keepalive = false } = {}) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl && setTimeout(() => ctrl.abort(), TIMEOUT);
    try {
      const res = await fetch(`${base}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(body || {}),
        signal: ctrl ? ctrl.signal : undefined,
        keepalive: keepalive || undefined, // envoi qui doit aboutir même si l'appli passe en arrière-plan
      });
      if (!res.ok) throw new Error(`Supabase ${name} : HTTP ${res.status}`);
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* ---------- Catalogue → thèmes au format du jeu (voir js/topics/_registry.js) ---------- */
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const isColor = (c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
  const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const LEGACY_HARD_ONLY = ['amthal', 'fhayma'];

  function build(cat) {
    if (!cat || !Array.isArray(cat.topics) || !Array.isArray(cat.questions)) return null;
    const byId = new Map();
    const answers = {};

    cat.topics.forEach((t) => {
      if (!t || !str(t.id) || !str(t.name) || (t.type !== 'quiz' && t.type !== 'love')) return;
      const ok = Array.isArray(t.colors) && t.colors.length === 2 && t.colors.every(isColor);
      const topic = {
        id: str(t.id),
        name: str(t.name),
        emoji: str(t.emoji) || '❓',
        description: str(t.description),
        colors: ok ? t.colors : FALLBACK_COLORS,
        type: t.type,
        questions: [],
      };
      if (str(t.image)) topic.image = str(t.image);
      if (t.featured) topic.featured = true;
      if (str(t.ribbon)) topic.ribbon = str(t.ribbon);
      // 🔴 Sans choix (toujours صعيب) : réglage du thème dans la page admin ; base pas encore mise à jour
      // (supabase/maj/54-themes-sans-choix.sql) → thèmes sans choix d'origine
      const hardOnly = typeof t.hard_only === 'boolean' ? t.hard_only : LEGACY_HARD_ONLY.includes(topic.id);
      if (hardOnly) topic.hardOnly = true;
      byId.set(topic.id, topic);
    });

    cat.questions.forEach((x) => {
      const topic = x && byId.get(x.topic);
      const id = str(x && x.id);
      const q = str(x && x.q);
      if (!topic || !id || !q) return;
      const since = isDay(x.since) ? x.since : null;
      if (topic.type === 'love') {
        topic.questions.push({ id, q, since });
        return;
      }
      const a = Array.isArray(x.a) ? x.a.map(str) : [];
      if (a.length !== 3 || a.some((s) => !s) || ![0, 1, 2].includes(x.c)) return; // question incomplète : ignorée
      topic.questions.push({
        id, q, a, c: x.c, f: str(x.f), img: str(x.img) || null, credit: str(x.credit), since,
      });
      if (x.typable === false) answers[id] = false;
      else if (Array.isArray(x.alt) && x.alt.length) answers[id] = x.alt.map(str).filter(Boolean);
    });

    const topics = [...byId.values()].filter((t) => t.questions.length >= MIN_QUESTIONS);
    if (!topics.some((t) => t.type === 'quiz')) return null; // catalogue vide ou abîmé : on garde l'actuel
    return { topics, answers, count: countOf(topics), kelma: buildKelma(cat.kelma) };
  }

  // Mots « كلمة السرّ » : catégories valides, sans mot vide ni doublon ; null = garder la liste actuelle
  function buildKelma(list) {
    if (!Array.isArray(list)) return null;
    const seen = new Set();
    const cats = [];
    list.forEach((c) => {
      if (!c || !str(c.id) || !str(c.name) || !Array.isArray(c.words)) return;
      const words = [];
      c.words.forEach((w) => {
        const word = str(w);
        if (word && !seen.has(word)) {
          seen.add(word);
          words.push(word);
        }
      });
      if (words.length >= MIN_KELMA) cats.push({ id: str(c.id), name: str(c.name), emoji: str(c.emoji) || '🔐', words });
    });
    return seen.size >= MIN_KELMA_TOTAL && cats.length ? cats : null;
  }

  const countOf = (topics) => topics.reduce((n, t) => n + (t.mix ? 0 : (t.questions || []).length), 0);

  // Remplace le contenu de TOPICS et ANSWERS (les thèmes virtuels comme « خلطة » sont conservés)
  // et, si la base en fournit, les mots de « كلمة السرّ » (KELMA_WORDS, js/words.js)
  function apply(built) {
    const virtual = TOPICS.filter((t) => t.mix);
    TOPICS.splice(0, TOPICS.length, ...built.topics, ...virtual);
    if (typeof ANSWERS === 'object' && ANSWERS) {
      Object.keys(ANSWERS).forEach((k) => { delete ANSWERS[k]; });
      Object.assign(ANSWERS, built.answers);
    }
    if (built.kelma && typeof KELMA_WORDS !== 'undefined' && Array.isArray(KELMA_WORDS)) {
      KELMA_WORDS.splice(0, KELMA_WORDS.length, ...built.kelma);
    }
  }

  /* ---------- Démarrage : dernier catalogue mémorisé ---------- */
  // Thème intégré masqué (« active: false », comme la case « actif » de la page admin)
  for (let i = TOPICS.length - 1; i >= 0; i -= 1) if (TOPICS[i].active === false) TOPICS.splice(i, 1);
  current.count = countOf(TOPICS);
  let idbLoading = null; // lecture du catalogue gardé dans IndexedDB (si localStorage était trop petit)
  if (enabled) {
    const saved = read(CACHE_KEY, null);
    const built = saved && saved.url === base ? build(saved.catalog) : null;
    if (built) {
      apply(built);
      current = { source: 'cache', version: saved.catalog.version, count: built.count };
    } else {
      const flag = read(IDB_FLAG, null);
      if (flag && flag.url === base) {
        idbLoading = idb('readonly', (s) => s.get('catalog'))
          .then((entry) => {
            // Une mise à jour plus récente a pu arriver entre-temps : on ne revient jamais en arrière
            if (!entry || entry.url !== base || current.source === 'remote') return;
            const fromIdb = build(entry.catalog);
            if (!fromIdb) return;
            apply(fromIdb);
            current = { source: 'cache', version: entry.catalog.version, count: fromIdb.count };
            notify({ added: 0 });
          })
          .catch(() => { /* IndexedDB illisible : questions intégrées, puis mise à jour depuis la base */ })
          .finally(() => { idbLoading = null; });
      }
    }
  }

  /* ---------- Mise à jour depuis la base ---------- */
  function notify(info) {
    listeners.forEach((fn) => {
      try { fn(info); } catch (e) { console.error(e); }
    });
  }

  // force : ignore le délai minimal entre deux vérifications
  function refresh({ force = false } = {}) {
    if (!enabled || navigator.onLine === false) return Promise.resolve(false);
    if (checking) return checking;
    if (!force && Date.now() - lastCheck < CHECK_EVERY) return Promise.resolve(false);
    lastCheck = Date.now();
    checking = (async () => {
      try {
        if (idbLoading) await idbLoading; // version déjà connue d'abord : pas de téléchargement complet inutile
        const cat = await rpc('game_catalog', { known: current.version });
        const built = cat && !cat.unchanged ? build(cat) : null;
        if (!built) return false;
        const before = current.count;
        saveCatalog({ url: base, savedAt: Date.now(), catalog: cat });
        apply(built);
        current = { source: 'remote', version: cat.version, count: built.count };
        notify({ added: built.count - before });
        prefetchImages(built.topics);
        return true;
      } catch (_) {
        return false; // hors ligne ou base indisponible : on garde les questions actuelles
      } finally {
        checking = null;
        flushReports();
        flushStats();
        flushErrors();
      }
    })();
    return checking;
  }

  // Photos hébergées dans la base (Supabase Storage) : téléchargées à l'avance pour jouer hors ligne
  // (sw.js les sert ensuite depuis ce cache)
  async function prefetchImages(topics) {
    if (typeof caches === 'undefined') return;
    const urls = [...new Set(topics.flatMap((t) => t.questions.map((q) => q.img))
      .filter((u) => typeof u === 'string' && /^https:\/\/.+\/storage\/v1\/object\/public\//.test(u)))];
    try {
      const cache = await caches.open(IMG_CACHE);
      // Photos des questions retirées ou archivées : effacées, le cache ne grossit pas sans fin
      const keep = new Set(urls);
      for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
      for (const url of urls) {
        if (await cache.match(url)) continue;
        try {
          const res = await fetch(url, { mode: 'cors' });
          if (res.ok) await cache.put(url, res);
        } catch (_) { /* réessayée à la prochaine mise à jour */ }
      }
    } catch (_) { /* Cache Storage indisponible */ }
  }

  /* ---------- Signalements « 📮 جوابي صحيح؟ » ---------- */
  function flushReports() {
    if (!enabled || flushing || navigator.onLine === false) return flushing;
    const queue = read(QUEUE_KEY, []);
    if (!Array.isArray(queue) || !queue.length) return null;
    flushing = (async () => {
      const left = [];
      for (const r of queue) {
        try {
          await rpc('report_answer', { p_question: r.q, p_typed: r.t });
        } catch (_) {
          left.push(r); // pas de réseau : on réessaiera
        }
      }
      // Des signalements ont pu être ajoutés pendant l'envoi
      const added = read(QUEUE_KEY, []).slice(queue.length);
      write(QUEUE_KEY, [...left, ...added].slice(-50));
    })().finally(() => { flushing = null; });
    return flushing;
  }

  // true = pris en charge (envoyé tout de suite ou dès que possible) ; false = pas de base configurée
  function report(questionId, typed) {
    const text = String(typed || '').trim().slice(0, 80);
    if (!enabled || !questionId || !text) return false;
    const queue = read(QUEUE_KEY, []);
    write(QUEUE_KEY, [...(Array.isArray(queue) ? queue : []), { q: questionId, t: text }].slice(-50));
    if (flushing) flushing.then(flushReports);
    else flushReports();
    return true;
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  /* ---------- 📊 Taux de réussite par question (anonyme : identifiant de la question, niveau, juste / faux) ---------- */
  const LEVELS = ['easy', 'medium', 'hard'];
  const retryAt = { stats: 0, errors: 0 };
  let statsFlushing = null;
  let errorsFlushing = null;

  function recordAnswer(q, level, ok) {
    if (!enabled || !q || !q.id || !Array.isArray(q.answers) || !LEVELS.includes(level)) return;
    const queue = read(STATS_KEY, []);
    const list = [...(Array.isArray(queue) ? queue : []), { q: String(q.id).slice(0, 80), l: level, ok: !!ok }];
    write(STATS_KEY, list.slice(-STATS_MAX));
    if (list.length >= STATS_BATCH) flushStats();
  }

  function flushStats({ keepalive = false } = {}) {
    if (!enabled || statsFlushing || navigator.onLine === false || Date.now() < retryAt.stats) return statsFlushing;
    const queue = read(STATS_KEY, []);
    if (!Array.isArray(queue) || !queue.length) return null;
    const batch = queue.slice(0, 50);
    statsFlushing = rpc('record_answers', { p_items: batch }, { keepalive })
      .then(() => {
        // Des réponses ont pu s'ajouter pendant l'envoi : on ne retire que celles envoyées
        const now = read(STATS_KEY, []);
        write(STATS_KEY, (Array.isArray(now) ? now : []).slice(batch.length));
      })
      .catch(() => { retryAt.stats = Date.now() + RETRY_LATER; }) // hors ligne, ou SQL pas encore exécuté
      .finally(() => {
        statsFlushing = null;
        // Retour de connexion après une longue absence : la suite part par paquets de 50
        const rest = read(STATS_KEY, []);
        if (Array.isArray(rest) && rest.length >= STATS_BATCH && Date.now() >= retryAt.stats) setTimeout(flushStats, 0);
      });
    return statsFlushing;
  }

  /* ---------- 🐞 Erreurs du jeu (anonymes, regroupées) → page admin ---------- */
  const sentErrors = new Set();
  let appVersion = '';
  const NOISE = /^Script error\.?$|ResizeObserver loop|Failed to fetch|NetworkError|Load failed|AbortError|aborted|Network request failed/i;

  function platformText() {
    const cap = typeof window !== 'undefined' && window.Capacitor;
    const native = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
    const ua = typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '';
    // Par ordre de priorité : un téléphone Android se présente aussi comme « Linux »
    const osRe = [/Android [\d.]+/, /(iPhone|iPad); CPU (iPhone )?OS [\d_]+/, /Windows NT [\d.]+/, /Mac OS X [\d_.]+/, /Linux/];
    const os = osRe.map((re) => (ua.match(re) || [''])[0]).find(Boolean) || '';
    const browser = (ua.match(/(Chrome|Firefox|Version)\/[\d.]+/) || [''])[0];
    return `${native ? 'appli' : 'site'} · ${os} · ${browser}`.slice(0, 160);
  }

  function logError(message, source, stack) {
    try {
      if (!enabled) return;
      const msg = String(message || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      const origin = typeof location !== 'undefined' && location.origin ? location.origin : '';
      const src = String(source || '').replace(origin, '').slice(0, 300);
      if (!msg || NOISE.test(msg) || /^(chrome|moz|safari)-extension:/.test(src)) return; // bruit, extensions du navigateur
      const sig = `${msg}|${src}`;
      if (sentErrors.has(sig) || sentErrors.size >= ERRORS_PER_SESSION) return;
      sentErrors.add(sig);
      const active = typeof document !== 'undefined' && document.querySelector ? document.querySelector('.screen.active') : null;
      const entry = {
        m: msg, s: src, k: String(stack || '').slice(0, 2000), sc: String((active && active.id) || '').slice(0, 40),
        v: `${appVersion || 'web'} · c${current.version || '-'}`.slice(0, 40), p: platformText(),
      };
      const queue = read(ERRORS_KEY, []);
      write(ERRORS_KEY, [...(Array.isArray(queue) ? queue : []), entry].slice(-20));
      flushErrors();
    } catch (_) { /* le rapport d'erreur ne doit jamais casser le jeu */ }
  }

  function flushErrors({ keepalive = false } = {}) {
    if (!enabled || errorsFlushing || navigator.onLine === false || Date.now() < retryAt.errors) return errorsFlushing;
    const queue = read(ERRORS_KEY, []);
    if (!Array.isArray(queue) || !queue.length) return null;
    errorsFlushing = (async () => {
      const left = [];
      for (const x of queue) {
        try {
          await rpc('report_client_error', {
            p_message: x.m, p_source: x.s, p_stack: x.k, p_screen: x.sc, p_version: x.v, p_platform: x.p,
          }, { keepalive });
        } catch (_) {
          left.push(x);
        }
      }
      if (left.length) retryAt.errors = Date.now() + RETRY_LATER;
      const added = read(ERRORS_KEY, []).slice(queue.length);
      write(ERRORS_KEY, [...left, ...added].slice(-20));
    })().finally(() => {
      errorsFlushing = null;
      // Erreurs arrivées pendant l'envoi : envoyées à leur tour (sauf si la base vient de refuser)
      const rest = read(ERRORS_KEY, []);
      if (Array.isArray(rest) && rest.length && Date.now() >= retryAt.errors) setTimeout(flushErrors, 0);
    });
    return errorsFlushing;
  }

  if (enabled && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('error', (e) => {
      if (!e || !e.message) return; // image ou fichier qui ne charge pas : pas une erreur du code
      logError(e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : '', e.error && e.error.stack);
    });
    window.addEventListener('unhandledrejection', (e) => {
      const r = e && e.reason;
      logError(r && r.message ? r.message : String(r), '', r && r.stack);
    });
    // Appli en arrière-plan ou fermée : les réponses et erreurs en attente partent tout de suite
    window.addEventListener('pagehide', () => { flushStats({ keepalive: true }); flushErrors({ keepalive: true }); });
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App && typeof App.getInfo === 'function') {
      App.getInfo().then((info) => { appVersion = `v${info.version}`; }).catch(() => { /* ignoré */ });
    }
  }
  if (enabled && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushStats({ keepalive: true });
        flushErrors({ keepalive: true });
      }
    });
  }

  return {
    enabled,
    refresh,
    report,
    recordAnswer,
    logError,
    onChange,
    get source() { return current.source; },   // 'bundle' | 'cache' | 'remote'
    get version() { return current.version; },
    get api() { return enabled ? { base, key } : null; }, // pour js/account.js
  };
})();



