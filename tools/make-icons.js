#!/usr/bin/env node
/**
 * Fabrique TOUTES les icônes de l'application à partir du logo (tools/logo.js) :
 *   icon.svg                         icône du site (onglet, écran d'accueil)
 *   img/icon-192.png, img/icon-512.png, img/icon-maskable-512.png, img/apple-touch-icon.png   (site / PWA)
 *   assets/icon-only.png             carré plein 1024, sans transparence (iOS + anciens Android)
 *   assets/icon-foreground.png       dessin seul (Android adaptatif)
 *   assets/icon-background.png       fond bleu (Android adaptatif)
 *   assets/splash.png, splash-dark.png  écran de démarrage
 *   store/logo-preview.png           aperçu : iOS, Android rond / carré arrondi / à thème, petites tailles
 * puis « capacitor-assets generate » (mipmap-* d'Android, et iOS si le dossier ios/ existe) et ajoute la
 * couche « monochrome » des icônes à thème d'Android 13+.
 *
 *   npm run icons        (= node tools/make-icons.js)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const sharp = require('sharp');
const Logo = require('./logo');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets');
const IMG = path.join(ROOT, 'img');
const STORE = path.join(ROOT, 'store');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const BG = '#0E5AA7';         // couleur de fond (icône, écran de démarrage) : bleu de Sidi Bou Saïd
const DENSITY = 300;

const png = (svg, size) => sharp(Buffer.from(svg), { density: DENSITY }).resize(size, size).png();
// Sans transparence (App Store, apple-touch-icon, icône complète) : fond bleu sous l'icône
const opaque = (svg, size) => png(svg, size).flatten({ background: BG }).removeAlpha();

async function splash(L, file) {
  // Dessin à ~1/3 de la largeur : reste entier même recadré en portrait sur un téléphone étroit
  const body = `${L.background_}${L.art(0.46)}`;
  await sharp(Buffer.from(L.svg(body, 2732)), { density: 96 }).resize(2732, 2732).png().toFile(file);
}

// Couche « monochrome » (Android 13+, icônes à thème) : PNG par densité + déclaration dans l'icône adaptative
async function monochrome(L) {
  if (!fs.existsSync(RES)) return;
  const sizes = { ldpi: 81, mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
  for (const [d, px] of Object.entries(sizes)) {
    const dir = path.join(RES, `mipmap-${d}`);
    if (fs.existsSync(dir)) await png(L.monochrome, px).toFile(path.join(dir, 'ic_launcher_monochrome.png'));
  }
  for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
    const f = path.join(RES, 'mipmap-anydpi-v26', name);
    if (!fs.existsSync(f)) continue;
    const xml = fs.readFileSync(f, 'utf8');
    if (xml.includes('<monochrome')) continue;
    fs.writeFileSync(f, xml.replace('</adaptive-icon>', '    <monochrome>\n'
      + '        <inset android:drawable="@mipmap/ic_launcher_monochrome" android:inset="16.7%" />\n'
      + '    </monochrome>\n</adaptive-icon>'));
  }
  console.log('✅ Android 13+ : couche monochrome (icônes à thème)');
}

// Aperçu : l'icône telle que les téléphones l'affichent
async function preview(L) {
  const b64 = async (svg, size) => (await png(svg, size).toBuffer()).toString('base64');
  const full = await b64(L.icon, 512);
  const bg = await b64(L.background, 512);
  const fg = await b64(L.foreground, 512);
  // Icône à thème : Android colore la silhouette (ici bleu foncé sur bleu clair)
  const monoPng = await png(L.monochrome, 512).toBuffer();
  const mono = (await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0B3D91' } })
    .composite([{ input: monoPng, blend: 'dest-in' }]).png().toBuffer()).toString('base64');
  const img = (data, x, y, s) => `<image href="data:image/png;base64,${data}" x="${x}" y="${y}" width="${s}" height="${s}"/>`;
  const adaptive = (x, y, s, clip) => `<g clip-path="url(#${clip})">${img(bg, x, y, s)}${img(fg, x, y, s)}</g>`;
  const s = 220;
  const y = 70;
  const xs = [40, 300, 560, 820];
  const label = (x, t) => `<text x="${x + s / 2}" y="${y + s + 34}" font-family="Segoe UI, Arial" font-size="20" fill="#14213D" text-anchor="middle">${t}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="380" viewBox="0 0 1360 380">
  <defs>
    <clipPath id="ios"><rect x="${xs[0]}" y="${y}" width="${s}" height="${s}" rx="${s * 0.2237}"/></clipPath>
    <clipPath id="circle"><circle cx="${xs[1] + s / 2}" cy="${y + s / 2}" r="${s / 2}"/></clipPath>
    <clipPath id="squircle"><rect x="${xs[2]}" y="${y}" width="${s}" height="${s}" rx="${s * 0.32}"/></clipPath>
    <clipPath id="themed"><circle cx="${xs[3] + s / 2}" cy="${y + s / 2}" r="${s / 2}"/></clipPath>
  </defs>
  <rect width="1360" height="380" fill="#F6EFE3"/>
  <text x="680" y="42" font-family="Segoe UI, Arial" font-size="24" font-weight="700" fill="#0E5AA7" text-anchor="middle">Aperçu de l'icône</text>
  <g clip-path="url(#ios)">${img(full, xs[0], y, s)}</g>${label(xs[0], 'iOS')}
  ${adaptive(xs[1], y, s, 'circle')}${label(xs[1], 'Android (rond)')}
  ${adaptive(xs[2], y, s, 'squircle')}${label(xs[2], 'Android (carré arrondi)')}
  <g clip-path="url(#themed)"><rect x="${xs[3]}" y="${y}" width="${s}" height="${s}" fill="#D3E3FD"/>${img(mono, xs[3], y, s)}</g>
  ${label(xs[3], 'Android 13+ (thème)')}
  <rect x="1090" y="${y}" width="230" height="${s}" rx="24" fill="#14213D"/>
  ${img(full, 1110, y + 62, 96)}${img(full, 1222, y + 86, 48)}${img(full, 1282, y + 98, 24)}
  <text x="1205" y="${y + s + 34}" font-family="Segoe UI, Arial" font-size="20" fill="#14213D" text-anchor="middle">96 / 48 / 24 px</text>
</svg>`;
  fs.mkdirSync(STORE, { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(path.join(STORE, 'logo-preview.png'));
  console.log('✅ store/logo-preview.png (aperçu)');
}

async function main() {
  const L = await Logo.build();
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(IMG, { recursive: true });

  // Site / PWA
  fs.writeFileSync(path.join(ROOT, 'icon.svg'), `${L.icon}\n`);
  await png(L.icon, 192).toFile(path.join(IMG, 'icon-192.png'));
  await png(L.icon, 512).toFile(path.join(IMG, 'icon-512.png'));
  await png(L.maskable, 512).toFile(path.join(IMG, 'icon-maskable-512.png'));
  await opaque(L.icon, 180).toFile(path.join(IMG, 'apple-touch-icon.png'));
  console.log('✅ icon.svg + img/icon-192, icon-512, icon-maskable-512, apple-touch-icon');

  // Application (sources de capacitor-assets)
  await opaque(L.icon, 1024).toFile(path.join(OUT, 'icon-only.png'));
  await png(L.foreground, 1024).toFile(path.join(OUT, 'icon-foreground.png'));
  await png(L.background, 1024).toFile(path.join(OUT, 'icon-background.png'));
  await splash(L, path.join(OUT, 'splash.png'));
  await splash(L, path.join(OUT, 'splash-dark.png'));
  console.log('✅ assets/ : icon-only, icon-foreground, icon-background, splash, splash-dark');

  await preview(L);

  if (process.argv.includes('--no-native')) return;
  // Plateformes présentes : android/ (toujours) et ios/ (créé sur un Mac par « npx cap add ios »)
  const platforms = ['android', 'ios'].filter((p) => fs.existsSync(path.join(ROOT, p))).map((p) => `--${p}`).join(' ');
  if (platforms) {
    execSync(`npx capacitor-assets generate ${platforms} --iconBackgroundColor "${BG}" --iconBackgroundColorDark "${BG}"`
      + ` --splashBackgroundColor "${BG}" --splashBackgroundColorDark "${BG}"`, { cwd: ROOT, stdio: 'inherit' });
  }
  await monochrome(L);
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});


