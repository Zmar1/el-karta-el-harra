/**
 * Connexion à la base de données Supabase (questions, signalements, page admin).
 * Laisse vide → le jeu fonctionne comme avant, uniquement avec les questions intégrées (js/topics/*.js).
 *
 * Où trouver les deux valeurs dans Supabase :
 *  - supabaseUrl            → https://<Project ID>.supabase.co
 *                             Project ID : Project Settings → General, ou dans l'adresse du tableau de bord
 *                             (supabase.com/dashboard/project/<Project ID>/…).
 *  - supabasePublishableKey → Project Settings → API Keys → « Publishable key » (commence par sb_publishable_)
 *                             (onglet « Legacy API Keys » : la clé « anon public » marche aussi).
 *
 * Cette clé est PUBLIQUE par conception : elle peut être publiée sur GitHub.
 * La sécurité est assurée par les règles RLS de supabase/1-schema.sql.
 * ⛔ Ne mets JAMAIS ici une « Secret key » (sb_secret_…) ni la clé « service_role » : elles donnent TOUS les
 *    droits sur la base à n'importe qui. Le jeu et la page admin refusent de s'en servir.
 */
const CONFIG = {
  supabaseUrl: 'https://wkzeeaukdiltpujrmjey.supabase.co',            // ex. 'https://abcdefghijklmnop.supabase.co'
  supabasePublishableKey: 'sb_publishable_mwQVE9zFXkECYU_1KTpQdA_grzzAjsD', // ex. 'sb_publishable_AbCdEf123…'
  // Bouton « كمّل بـ Google » : mets true seulement APRÈS avoir activé Google dans Supabase (voir README)
  googleLogin: false,
  // Adresse publique du jeu : utilisée dans les liens partagés depuis l'application Android
  siteUrl: 'https://zmar1.github.io/el-karta-el-harra/',
  // 🌐 Version web jouable dans le navigateur. false = « application seulement » : le site montre la page
  //    telecharger.html (liens vers les stores ; un lien partagé ou de connexion ouvre directement l'application).
  //    La page de confidentialité et la page admin restent en ligne. (Sans effet dans l'application elle-même.)
  webGame: true,
  // Pages des stores (page « 📲 حمّل التطبيق » et logo du jeu sur le site) ; vide = bouton masqué
  playStoreUrl: 'https://play.google.com/store/apps/details?id=tn.kartaharra.app',
  appStoreUrl: '',
  // (facultatif) lien direct vers un fichier .apk : prioritaire sur Google Play pour le logo du site sur Android
  apkUrl: '',
  // Lien « 📣 أعلن معانا » en bas de l'accueil (annonceurs) ; vide = lien masqué
  contactEmail: 'qallebellaaba@gmail.com',
  // Carte partenaire sur l'accueil (une seule, discrète, marquée « إشهار », aucun pistage) ; null = masquée.
  // ex. { emoji: '☕', title: 'قهوة الحومة', text: '-10% للاعبين الكارطة الحارّة', url: 'https://…' }
  //     (« image »: 'https://…/logo.png' remplace l'emoji ; mettre à jour confidentialite.html avant d'activer)
  sponsor: null,
};


