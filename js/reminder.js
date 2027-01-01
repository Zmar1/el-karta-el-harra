/**
 * 🔔 Rappel du « تحدّي اليوم » (application Android / iOS uniquement, jamais sans l'accord du joueur).
 *
 *  - Proposé UNE fois, juste après le 1ᵉʳ défi du jour terminé (moment où le joueur a compris l'intérêt) ;
 *    refusé → reproposé au plus tôt 10 jours plus tard.
 *  - Accepté : une notification locale à 19 h pour chacun des 7 prochains jours, sauf aujourd'hui si le défi est
 *    déjà joué. Tout est reprogrammé à chaque ouverture de l'appli → sans ouverture pendant 7 jours, plus rien
 *    (pas de harcèlement). Aucun serveur : rien ne sort du téléphone.
 *  - Toucher la notification ouvre directement le défi du jour.
 */
const Reminder = (() => {
  'use strict';

  const { store, dayKey } = Core;
  const T = L.reminder;
  const HOUR = 19;
  const DAYS = 7;
  const BASE_ID = 4100;      // identifiants des notifications : 4100 → 4106
  const RETRY_DAYS = 10;     // « لا » → on ne redemande pas avant 10 jours
  const KEY = 'reminder';    // { on: true } | { on: false, at: '2026-12-15' }

  const plugin = () => (Core.isNative() && window.Capacitor && window.Capacitor.Plugins
    && window.Capacitor.Plugins.LocalNotifications) || null;
  const pref = () => store.get(KEY, null);
  let onOpen = null;

  function daysSince(key) {
    const [y, m, d] = String(key).split('-').map(Number);
    if (!y) return Infinity;
    return Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / 86400000);
  }

  // Textes variés : le même message tous les jours finit par être ignoré
  function message(i, streak, doneToday) {
    if (streak >= 2 && ((i === 0 && !doneToday) || (i === 1 && doneToday))) {
      return { title: T.streakTitle(streak), body: T.streakBody };
    }
    const list = T.messages;
    const pick = list[(Core.dayNumber(dayKey()) + i) % list.length];
    return { title: pick[0], body: pick[1] };
  }

  async function schedule() {
    const LN = plugin();
    if (!LN) return;
    try {
      await LN.cancel({ notifications: Array.from({ length: DAYS }, (_, i) => ({ id: BASE_ID + i })) });
      const p = pref();
      if (!p || !p.on) return;
      const perm = await LN.checkPermissions();
      if (perm.display !== 'granted') return;
      const now = new Date();
      const doneToday = !!store.get(`daily.${dayKey()}`, null);
      const streak = Core.dailyStreak();
      const notifications = [];
      for (let i = 0; i < DAYS; i += 1) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, HOUR, 0, 0);
        if (at <= now || (i === 0 && doneToday)) continue;
        const { title, body } = message(i, streak, doneToday);
        notifications.push({
          id: BASE_ID + i, title, body, schedule: { at, allowWhileIdle: true },
          smallIcon: 'ic_stat_karta', iconColor: '#E70013', extra: { open: 'daily' },
        });
      }
      if (notifications.length) await LN.schedule({ notifications });
    } catch (_) { /* notifications indisponibles : le jeu continue normalement */ }
  }

  // Après un défi du jour terminé : on propose le rappel (une fois), sinon on reprogramme simplement
  async function offer() {
    const LN = plugin();
    if (!LN) return;
    const p = pref();
    if (p && (p.on || daysSince(p.at) < RETRY_DAYS)) { schedule(); return; }
    const yes = await Core.ask({ icon: '🔔', title: T.askTitle, text: T.askText, ok: T.askOk, cancel: T.askNo });
    if (!yes) {
      store.set(KEY, { on: false, at: dayKey() });
      return;
    }
    let granted = false;
    try {
      const perm = await LN.requestPermissions();
      granted = perm.display === 'granted';
    } catch (_) { granted = false; }
    store.set(KEY, granted ? { on: true } : { on: false, at: dayKey() });
    Core.toast(granted ? T.on : T.denied);
    schedule();
  }

  const LN = plugin();
  let pending = false; // notification touchée avant que l'accueil soit prêt (appli lancée par la notification)
  if (LN) {
    try {
      LN.addListener('localNotificationActionPerformed', (e) => {
        const extra = e && e.notification && e.notification.extra;
        if (!extra || extra.open !== 'daily') return;
        if (onOpen) onOpen();
        else pending = true;
      });
    } catch (_) { /* ignoré */ }
  }

  return {
    refresh: schedule,
    offer,
    onOpenDaily(fn) {
      onOpen = typeof fn === 'function' ? fn : null;
      if (onOpen && pending) { pending = false; onOpen(); }
    },
  };
})();



