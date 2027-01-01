/**
 * Page « 📲 حمّل التطبيق » (telecharger.html) — utilisée quand la version web est désactivée (CONFIG.webGame = false).
 *  - boutons vers Google Play / App Store (CONFIG.playStoreUrl / CONFIG.appStoreUrl) ;
 *  - lien partagé (#c=… défi, #room=… salle, #daily, #rank) ou lien de connexion reçu par e-mail
 *    (#access_token=…) : « 📲 حلّ في التطبيق » l'ouvre DANS l'application (schéma kartaharra://, voir
 *    AndroidManifest.xml et js/app.js). Android : si l'appli n'est pas installée → Google Play.
 */
(() => {
  'use strict';

  const SCHEME = 'kartaharra';
  const PACKAGE = 'tn.kartaharra.app';
  const conf = typeof CONFIG === 'object' && CONFIG ? CONFIG : {};
  const $ = (id) => document.getElementById(id);

  const ua = navigator.userAgent || '';
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Ce que l'application doit ouvrir (sans le « # ») ; les erreurs de connexion peuvent arriver dans « ?… »
  const hash = (location.hash || '').replace(/^#/, '');
  const query = (location.search || '').replace(/^\?/, '');
  let payload = '';
  if (/^(c=|room=)/.test(hash) || hash === 'daily' || hash === 'rank') payload = hash;
  else if (/(^|&)(access_token|error)=/.test(hash)) payload = hash;
  else if (/(^|&)error=/.test(query)) payload = query;
  // Jetons de connexion : retirés de la barre d'adresse (et de l'historique du navigateur)
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);

  const q = payload ? `?h=${encodeURIComponent(payload)}` : '';
  const appUrl = `${SCHEME}://open${q}`;
  const intentUrl = `intent://open${q}#Intent;scheme=${SCHEME};package=${PACKAGE};`
    + `${conf.playStoreUrl ? `S.browser_fallback_url=${encodeURIComponent(conf.playStoreUrl)};` : ''}end`;
  const openUrl = android ? intentUrl : appUrl;

  const why = payload.startsWith('c=') ? '🤝 صاحبك يتحدّاك! حلّ التطبيقة باش تقبل التحدّي.'
    : payload.startsWith('room=') ? '🌐 صاحبك يستنّى فيك في بيت أونلاين!'
      : /access_token=/.test(payload) ? '📧 باش تكمّل الدخول لحسابك، حلّ التطبيقة.'
        : /error=/.test(payload) ? '😕 الرابط هذا وفى وقتو: ارجع للتطبيقة و اطلب كود جديد.'
          : payload ? '🗓️ تحدّي اليوم يستنّى فيك في التطبيقة!' : '';
  $('why').textContent = why;

  const open = $('open');
  const play = $('play');
  const store = $('ios');
  if (payload && (android || ios)) {
    open.href = openUrl;
    open.hidden = false;
    $('hint').textContent = 'ما عندكش التطبيقة؟ حمّلها، و من بعد اضغط مرّة أخرى على الرابط اللي وصلك.';
  }
  if (conf.playStoreUrl && !ios) {
    play.href = conf.playStoreUrl;
    play.hidden = false;
  }
  if (conf.appStoreUrl && !android) {
    store.href = conf.appStoreUrl;
    store.hidden = false;
  }
  if (play.hidden && store.hidden && !payload) $('hint').textContent = '⏳ التطبيقة جاية قريب على Google Play و App Store!';

  // Lien partagé ou de connexion sur un téléphone : on essaie tout de suite d'ouvrir l'application
  if (payload && (android || ios)) setTimeout(() => { location.href = openUrl; }, 350);
})();

