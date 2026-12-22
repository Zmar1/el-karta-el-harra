/**
 * 🌶️ Logo de l'application « الكارطة الحارّة » — source UNIQUE de toutes les icônes (tools/make-icons.js,
 * tools/make-store-assets.js). Modifier le dessin ici, puis relancer « npm run icons ».
 *
 * Idée : une carte à jouer blanche, penchée, avec un gros piment rouge brillant et des trèfles ♣ rouges dans
 * les coins ; derrière, une carte dorée ; fond bleu de Sidi Bou Saïd avec une étoile tunisienne à 8 branches.
 *
 * Règles des stores respectées :
 *  - iOS / App Store : carré 1024 plein, SANS coins arrondis ni transparence (Apple applique son propre masque) ;
 *  - Google Play : carré 512 plein (Google applique le masque) ;
 *  - Android adaptatif : fond et dessin séparés ; le dessin reste dans la zone sûre (cercle de 66 dp) ;
 *  - Android 13+ : couche « monochrome » (icônes à thème) ;
 *  - Web : icon.svg + PNG 192/512, PNG « maskable » (zone sûre de 80 %) et apple-touch-icon.
 */
'use strict';

const sharp = require('sharp');

const S = 1024;

/* ---------- Couleurs & dégradés ---------- */
const DEFS = `
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2385EA"/>
    <stop offset=".5" stop-color="#0E5AA7"/>
    <stop offset="1" stop-color="#062B5F"/>
  </linearGradient>
  <radialGradient id="glow" cx=".5" cy=".44" r=".55">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity=".30"/>
    <stop offset=".6" stop-color="#FFFFFF" stop-opacity=".06"/>
    <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFE07A"/>
    <stop offset=".5" stop-color="#FFC22E"/>
    <stop offset="1" stop-color="#EE8A00"/>
  </linearGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/>
    <stop offset="1" stop-color="#F3EDE2"/>
  </linearGradient>
  <linearGradient id="chili" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FF6B57"/>
    <stop offset=".5" stop-color="#E70013"/>
    <stop offset="1" stop-color="#9E0010"/>
  </linearGradient>
  <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4BE08F"/>
    <stop offset="1" stop-color="#14794A"/>
  </linearGradient>
  <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="20"/></filter>`;

/* ---------- Éléments ---------- */
// Étoile tunisienne à 8 branches (deux carrés croisés), en filigrane
const khatam = (r, width, opacity) => `<g fill="none" stroke="#FFFFFF" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linejoin="round">
    <rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="${r * 0.08}"/>
    <rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="${r * 0.08}" transform="rotate(45)"/>
  </g>`;

// Trèfle ♣ (index de la carte)
const club = (fill) => `<g fill="${fill}">
    <circle cx="0" cy="-17" r="17"/><circle cx="-18" cy="6" r="17"/><circle cx="18" cy="6" r="17"/>
    <path d="M-4 2 Q-3 22 -14 34 H14 Q3 22 4 2 Z"/>
  </g>`;

// Étincelle à 4 branches
const sparkle = (x, y, s, fill) => {
  const k = s * 0.12;
  return `<path transform="translate(${x} ${y})" fill="${fill}" d="M0 ${-s} C${k} ${-k} ${k} ${-k} ${s} 0 C${k} ${k} ${k} ${k} 0 ${s} C${-k} ${k} ${-k} ${k} ${-s} 0 C${-k} ${-k} ${-k} ${-k} 0 ${-s} Z"/>`;
};

// Piment (vertical, queue en haut) : corps brillant, reflet, collerette et queue verte
const CHILI_BODY = 'M-74 -150 Q0 -182 74 -150 C96 -60 70 60 20 150 C0 186 -6 212 8 236 C-30 214 -52 170 -62 120 C-84 20 -96 -80 -74 -150 Z';
const CALYX = 'M-84 -144 C-64 -192 64 -192 84 -144 C56 -158 34 -152 20 -132 C8 -150 -8 -150 -20 -132 C-34 -152 -56 -158 -84 -144 Z';
const STEM = 'M0 -168 C2 -208 22 -236 54 -248';
const chili = `
    <path d="${STEM}" fill="none" stroke="url(#leaf)" stroke-width="22" stroke-linecap="round"/>
    <path fill="url(#chili)" d="${CHILI_BODY}"/>
    <path d="M-46 -112 C-60 -36 -50 44 -20 104" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="18" stroke-linecap="round"/>
    <ellipse cx="-36" cy="-128" rx="10" ry="16" fill="#FFFFFF" fill-opacity=".75" transform="rotate(-20 -36 -128)"/>
    <path fill="url(#leaf)" d="${CALYX}"/>`;

const CARD = 'x="-195" y="-275" width="390" height="550" rx="54"';
const FRONT = 'rotate(8) translate(40 0)';
const BACK = 'rotate(-14) translate(-72 14)';
const CHILI_POS = 'translate(4 14) rotate(30) scale(.86)';

// Dessin complet (cartes + piment), centré sur (0, 0)
const art = `
  <g transform="${BACK}">
    <rect ${CARD} fill="#021B3D" opacity=".35" filter="url(#shadow)" transform="translate(10 20)"/>
    <rect ${CARD} fill="url(#gold)"/>
    <rect x="-167" y="-247" width="334" height="494" rx="32" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="10"/>
    <g transform="translate(-140 -205) scale(.8)">${club('#FFFFFF')}</g>
  </g>
  <g transform="${FRONT}">
    <rect ${CARD} fill="#021B3D" opacity=".45" filter="url(#shadow)" transform="translate(14 26)"/>
    <rect ${CARD} fill="url(#paper)"/>
    <rect x="-171" y="-251" width="342" height="502" rx="34" fill="none" stroke="#E70013" stroke-opacity=".16" stroke-width="6"/>
    <g transform="translate(-128 -196)">${club('#E70013')}</g>
    <g transform="translate(128 196) rotate(180)">${club('#E70013')}</g>
    <g transform="${CHILI_POS}">${chili}</g>
    ${sparkle(-108, -108, 26, '#FFB000')}
    ${sparkle(-150, 40, 13, '#FFB000')}
  </g>`;

// Silhouette blanche (Android 13+ : le système la colore selon le thème du téléphone)
const monoArt = `
  <g transform="${FRONT}">
    <rect ${CARD} fill="none" stroke="#FFFFFF" stroke-width="30"/>
    <g transform="translate(-128 -196)">${club('#FFFFFF')}</g>
    <g transform="translate(128 196) rotate(180)">${club('#FFFFFF')}</g>
    <g transform="${CHILI_POS}">
      <path d="${STEM}" fill="none" stroke="#FFFFFF" stroke-width="22" stroke-linecap="round"/>
      <path fill="#FFFFFF" d="${CHILI_BODY}"/>
      <path fill="#FFFFFF" d="${CALYX}"/>
    </g>
  </g>`;

const background = `
  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <g transform="translate(512 500)">${khatam(330, 16, 0.09)}${khatam(240, 8, 0.06)}</g>
  <rect width="${S}" height="${S}" fill="url(#glow)"/>`;

const svg = (body, size = S) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${S} ${S}">
<defs>${DEFS}</defs>${body}
</svg>`;

/* ---------- Centrage automatique du dessin (boîte englobante réelle) ---------- */
async function centerOffset() {
  const probe = svg(`<g transform="translate(512 512)">${art}</g>`);
  const { info } = await sharp(Buffer.from(probe), { density: 72 }).trim({ threshold: 40 }).toBuffer({ resolveWithObject: true });
  const left = -info.trimOffsetLeft;
  const top = -info.trimOffsetTop;
  return { dx: Math.round(512 - (left + info.width / 2)), dy: Math.round(512 - (top + info.height / 2)) };
}

/**
 * Toutes les déclinaisons en SVG (chaînes) :
 *  icon        carré plein 1024 (iOS, Google Play, anciens Android, site)
 *  background  fond seul (Android adaptatif)
 *  foreground  dessin seul, transparent (Android adaptatif : le fichier couvre la zone visible de 72 dp,
 *              le cercle sûr de 66 dp en fait 92 % → dessin à 100 %, il y tient largement)
 *  monochrome  silhouette blanche (Android 13+, icônes à thème)
 *  maskable    icône web « maskable » (dessin dans la zone sûre de 80 %)
 *  mark        dessin seul, transparent (écran de démarrage, bandeau Google Play)
 */
async function build() {
  const { dx, dy } = await centerOffset();
  const K = 1.08; // taille du dessin : ~62 % de l'icône (rayon max ≈ 400 px, zone sûre Android ≈ 470 px)
  const place = (body, scale = 1) => `<g transform="translate(${512 + dx * scale * K} ${512 + dy * scale * K}) scale(${scale * K})">${body}</g>`;
  return {
    icon: svg(`${background}${place(art)}`),
    background: svg(background),
    foreground: svg(place(art)),
    monochrome: svg(place(monoArt)),
    maskable: svg(`${background}${place(art, 0.82)}`),
    mark: svg(place(art)),
    background_: background,
    art: (scale) => place(art, scale),
    svg,
  };
}

module.exports = { build, S };


