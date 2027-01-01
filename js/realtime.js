/**
 * Temps réel du multijoueur en ligne : Supabase Realtime via la bibliothèque officielle supabase-js
 * (js/vendor/supabase.js, copiée par « npm run vendor »). Seulement ce dont le jeu a besoin : canaux
 * PRIVÉS, Broadcast (messages) et Presence (qui est là). Petite façade pour garder js/modes/online.js simple :
 *
 *   const ch = Realtime.channel('room:ABCDE', { key: userId, token: () => Account.token() });
 *   (canal personnel « user:<id> » des invitations : { presence: false })
 *   ch.on('broadcast', (event, payload) => …);   // messages (y compris les siens : self = true)
 *   ch.on('presence', (list) => …);              // [{ key, ...meta }] à chaque changement
 *   ch.on('status', (status, reason) => …);      // 'joining' | 'joined' | 'closed' (reconnexion) | 'error'
 *   const { ok, reason } = await ch.join();
 *   ch.track({ pseudo, avatar });  ch.send('event', { … });  ch.leave();
 *
 * Connexion : jeton du joueur connecté (js/account.js) donné à supabase-js par l'option « accessToken » :
 * il est relu à chaque battement de cœur, donc renouvelé tout seul. Le serveur vérifie les droits
 * (règles RLS de realtime.messages : supabase/maj/48-multijoueur-en-ligne.sql).
 * Reconnexion automatique (réseau coupé, appli en arrière-plan) gérée par supabase-js ; la présence
 * est renvoyée à chaque nouvel abonnement.
 */
const Realtime = (() => {
  'use strict';

  const api = typeof Data !== 'undefined' ? Data.api : null;
  const lib = typeof supabase === 'object' && supabase && typeof supabase.createClient === 'function' ? supabase : null;
  const enabled = !!api && !!lib && typeof WebSocket === 'function';
  if (api && !lib) console.error('⛔ js/vendor/supabase.js manquant : lance « npm run vendor » (multijoueur en ligne désactivé).');

  let client = null;
  let tokenFn = null;

  // Client créé seulement à la 1ʳᵉ partie en ligne (pas de connexion inutile au lancement du jeu)
  function getClient() {
    if (!client) {
      client = lib.createClient(api.base, api.key, {
        // La session est gérée par js/account.js : supabase-js ne fait que lire le jeton à jour
        accessToken: async () => (tokenFn ? (await tokenFn()) || null : null),
        realtime: { params: { eventsPerSecond: 20 } },
      });
    }
    return client;
  }

  // Retour du réseau : on n'attend pas le prochain essai de reconnexion
  if (enabled) {
    window.addEventListener('online', () => {
      try { if (client) client.realtime.connect(); } catch (_) { /* ignoré */ }
    });
  }

  function channel(name, { key = '', token = null, presence = true } = {}) {
    if (token) tokenFn = token;
    const listeners = { broadcast: [], presence: [], status: [] };
    let ch = null;
    let status = 'closed';
    let joinedOnce = false;
    let meta = null;   // présence suivie (renvoyée après chaque reconnexion)
    let queue = [];    // messages envoyés pendant une reconnexion
    let waiters = [];  // promesses de join()

    const emit = (type, ...args) => listeners[type].forEach((fn) => {
      try { fn(...args); } catch (e) { console.error(e); }
    });
    const setStatus = (s, reason) => {
      if (status === s && !reason) return;
      status = s;
      emit('status', s, reason);
    };
    const settle = (result) => {
      const list = waiters;
      waiters = [];
      list.forEach((fn) => fn(result));
    };
    const list = () => {
      if (!ch) return [];
      return Object.entries(ch.presenceState() || {})
        .filter(([, metas]) => Array.isArray(metas) && metas.length)
        .map(([k, metas]) => ({ ...metas[metas.length - 1], key: k }));
    };
    const pushTrack = () => {
      if (meta && ch && status === 'joined') ch.track(meta).catch(() => { /* renvoyée au prochain abonnement */ });
    };

    function onSubscribe(state, err) {
      if (!ch) return;
      if (state === 'SUBSCRIBED') {
        joinedOnce = true;
        setStatus('joined');
        pushTrack();
        const pending = queue;
        queue = [];
        pending.forEach(([event, payload]) => self.send(event, payload));
        settle({ ok: true });
        return;
      }
      if (state === 'CLOSED') return; // départ volontaire (leave)
      const reason = err && err.message ? err.message : state;
      if (!joinedOnce) {
        // 1ᵉʳ abonnement refusé (droits RLS, jeton…) ou impossible : la salle est abandonnée
        setStatus('error', reason);
        settle({ ok: false, reason });
        return;
      }
      setStatus('closed', reason); // supabase-js se réabonne tout seul
    }

    const self = {
      get status() { return status; },
      list,

      on(type, fn) {
        if (listeners[type]) listeners[type].push(fn);
        return self;
      },

      join() {
        const p = new Promise((resolve) => waiters.push(resolve));
        if (status === 'joined') {
          settle({ ok: true });
          return p;
        }
        if (ch) return p;
        setStatus('joining');
        ch = getClient().channel(name, {
          config: {
            private: true,
            broadcast: { self: true, ack: false },
            ...(presence ? { presence: { key, enabled: true } } : {}),
          },
        });
        ch.on('broadcast', { event: '*' }, (msg) => {
          if (msg && typeof msg.event === 'string') {
            emit('broadcast', msg.event, msg.payload && typeof msg.payload === 'object' ? msg.payload : {});
          }
        });
        if (presence) ch.on('presence', { event: 'sync' }, () => emit('presence', list()));
        ch.subscribe(onSubscribe);
        return p;
      },

      leave() {
        const old = ch;
        ch = null;
        meta = null;
        queue = [];
        status = 'closed';
        settle({ ok: false, reason: 'left' });
        if (old && client) client.removeChannel(old).catch(() => { /* ignoré */ });
      },

      track(m) {
        meta = m;
        pushTrack();
      },

      send(event, payload = {}) {
        if (!ch || status !== 'joined') {
          queue = [...queue, [event, payload]].slice(-20);
          return false;
        }
        ch.send({ type: 'broadcast', event, payload }).catch(() => { /* ignoré */ });
        return true;
      },
    };
    return self;
  }

  return { enabled, channel };
})();

