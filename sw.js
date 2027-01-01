/**
 * Service worker : le jeu fonctionne hors ligne une fois ouvert.
 *  - fichiers du jeu : réseau d'abord (toujours la dernière version), cache si pas de connexion ;
 *  - polices Google : cache d'abord, mise à jour en arrière-plan ;
 *  - photos des questions hébergées dans la base (Supabase Storage) : cache d'abord
 *    (pré-téléchargées par js/data.js dans le cache IMG_CACHE).
 *  Les questions elles-mêmes sont mémorisées par js/data.js (localStorage), pas ici.
 */
const CACHE = 'karta-harra-v38';
const IMG_CACHE = 'karta-harra-img';
const PLACES = ['bizerte', 'bulla-regia', 'carthage', 'chott-el-djerid', 'djerba', 'dougga', 'el-jem', 'ichkeul',
  'kairouan', 'kerkouane', 'matmata', 'monastir', 'sbeitla', 'sidi-bou-said', 'tabarka', 'tataouine', 'testour',
  'tozeur', 'tunis-avenue', 'zaghouan', 'zitouna'];
// Images des énigmes « للفهايمية » (tools/make-puzzles.js)
const PUZZLES = ['fruits', 'parking', 'matches', 'gears-3', 'gears-6', 'glasses', 'triangles', 'squares', 'clock',
  'dice', 'ages', 'sandwich', 'snail', 'sheep', 'race', 'log', 'fence', 'bakers', 'algae', 'socks', 'family', 'boat',
  'scales', 'number-triangles', 'pyramid', 'magic-square', 'sequence', 'wheel', 'number-grid', 'strings', 'price',
  'months', 'fibonacci', 'handshakes', 'bell', 'mother', 'tunnel', 'stairs', 'weekday', 'alternate', 'coins',
  'shape-sum', 'cake', 'speed', 'nines', 'brick', 'river', 'primes', 'painted-cube', 'taps', 'mirror-clock', 'legs',
  'dice-net', 'bottle', 'grid-paths', 'matches-row', 'calendar', 'cubes-seq', 'venn', 'hole', 'rectangles',
  'overlaps', 'birthday', 'double-seq', 'circle-seats', 'gauss', 'paper-fold', 'coins-tn', 'odd-one', 'book',
  'dot-triangles', 'garden', 'consecutive', 'odometer', 'alt-seq', 'cube-pyramid',
  'gear-teeth', 'torch', 'hanoi', 'josephus', 'lockers', 'chain', 'coin-roll', 'watermelon', 'bird', 'trade', 'weights',
  'coin-triangle', 'match-number', 'frogs', 'liar', 'boxes', 'coffee-milk', 'race-100', 'ladder-wall', 'staircase',
  'calendar-block', 'number-trick', 'crypto', 'clock-sum', 'alarm', 'clock-drift', 'candles', 'letter-code', 'lamps',
  'code-lock', 'sudoku', 'map-colors', 'one-stroke', 'sticks', 'cut-cube', 'seesaw', 'shadow', 'average', 'two-digit', 'days',
  'pattern-9', 'hours-100', 'coin-flip', 'domino', 'page-digits', 'discount', 'interest', 'grades', 'day-skip', 'map-scale',
  'tiles', 'cube-tank', 'tri-angle', 'ball-bag', 'leap-day', 'hexagon', 'siblings', 'trains-meet', 'odd-sum', 'speed-ms',
  'fuel', 'price-before', 'duration', 'mult-eq', 'queue', 'ratio-class', 'digit-sum', 'seconds-day'];
const ASSETS = [
  './',
  'index.html',
  'confidentialite.html',
  'telecharger.html',
  'css/style.css',
  'icon.svg',
  'img/icon-192.png',
  'img/icon-512.png',
  'img/icon-maskable-512.png',
  'img/apple-touch-icon.png',
  'img/flag-tn.svg',
  'img/einstein.svg',
  'manifest.webmanifest',
  'js/lang.js',
  'js/config.js',
  'js/gate.js',
  'js/telecharger.js',
  'js/topics/_registry.js',
  'js/topics/tunisie.js',
  'js/topics/amthal.js',
  'js/topics/culture.js',
  'js/topics/geographie.js',
  'js/topics/sciences.js',
  'js/topics/cinema-musique.js',
  'js/topics/sport.js',
  'js/topics/alghaz.js',
  'js/topics/din.js',
  'js/topics/amoureux.js',
  'js/topics/choufli.js',
  'js/topics/fhayma.js',
  'js/topics/_answers.js',
  'js/data.js',
  'js/account.js',
  'js/sound.js',
  'js/answer.js',
  'js/core.js',
  'js/reminder.js',
  'js/moderation.js',
  'js/modes/duel.js',
  'js/modes/single.js',
  'js/words.js',
  'js/modes/kelma.js',
  'js/vendor/supabase.js',
  'js/realtime.js',
  'js/modes/online.js',
  'js/friends.js',
  'js/social.js',
  'js/app.js',
  ...PLACES.map((p) => `img/places/${p}.jpg`),
  ...PUZZLES.map((p) => `img/puzzles/${p}.svg`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => { /* un fichier manquant ne doit pas bloquer l'installation */ })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(new Request(request.url, { cache: 'no-cache' }))
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request.url, copy));
          }
          return response;
        })
        .catch(() => caches.match(request.url, { ignoreSearch: true })
          .then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : undefined))
          .then((hit) => hit || Response.error())),
    );
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE).then((cache) => cache.match(request).then((hit) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
            return response;
          })
          .catch(() => hit || Response.error());
        return hit || network;
      })),
    );
    return;
  }

  // Photos des questions ajoutées depuis la page admin (Supabase Storage)
  if (request.destination === 'image' && url.pathname.includes('/storage/v1/object/public/')) {
    event.respondWith(
      caches.open(IMG_CACHE).then((cache) => cache.match(request.url).then((hit) => hit || fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request.url, response.clone());
          return response;
        })))
        .catch(() => Response.error()),
    );
  }
});


