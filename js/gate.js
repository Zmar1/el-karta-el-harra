/**
 * 🌐 Version web désactivée (CONFIG.webGame === false) : dans un navigateur, le jeu laisse la place à la page
 * « 📲 حمّل التطبيق » (telecharger.html). Le lien d'origine est gardé (#c=… défi, #room=… salle, #access_token=…
 * connexion par e-mail) : cette page l'ouvre directement dans l'application.
 * Dans l'application (Capacitor), ce fichier ne fait rien.
 */
(() => {
  'use strict';
  const native = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function'
    && window.Capacitor.isNativePlatform());
  const conf = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
  if (native || conf.webGame !== false) return;
  location.replace(`telecharger.html${location.search}${location.hash}`);
})();


