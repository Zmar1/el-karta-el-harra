#!/usr/bin/env node
/**
 * Images demandées par les stores, fabriquées à partir du logo (tools/logo.js) — dossier store/, non publié :
 *   store/play-icon-512.png          icône de la fiche Google Play (512 × 512, PNG 32 bits, carré plein :
 *                                    Google arrondit lui-même)
 *   store/play-feature-1024x500.png  « image de présentation » Google Play (1024 × 500)
 *   store/appstore-icon-1024.png     icône App Store (1024 × 1024, SANS transparence ni coins arrondis : sinon Apple refuse)
 * Les captures d'écran se font sur le téléphone / l'émulateur / le simulateur (voir PUBLIER-STORES.md).
 *
 *   node tools/make-store-assets.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const Logo = require('./logo');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'store');

// Bandeau 1024 × 500 : bleu Sidi Bou Saïd, cartes à jouer en éventail, icône au centre (pas de texte :
// Google affiche déjà le nom de l'application à côté, et le bandeau reste lisible dans toutes les langues)
const card = (x, y, rot, fill) => `<g transform="translate(${x} ${y}) rotate(${rot})">
  <rect x="-70" y="-100" width="140" height="200" rx="18" fill="${fill}" stroke="#fff" stroke-width="6"/>
  <rect x="-52" y="-82" width="104" height="164" rx="10" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>
</g>`;
const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1D6FC4"/><stop offset=".55" stop-color="#0E5AA7"/><stop offset="1" stop-color="#083D77"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".45" r=".5">
      <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <pattern id="tiles" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M28 4 L52 28 L28 52 L4 28 Z" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
    </pattern>
  </defs>
  <rect width="1024" height="500" fill="url(#bg)"/>
  <rect width="1024" height="500" fill="url(#tiles)"/>
  <ellipse cx="512" cy="240" rx="420" ry="260" fill="url(#glow)"/>
  ${card(250, 270, -24, '#E70013')}
  ${card(330, 240, -10, '#F2C14E')}
  ${card(774, 270, 24, '#1F8A5B')}
  ${card(694, 240, 10, '#D6336C')}
  <path d="M0 440 q32 -14 64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0 V500 H0 Z" fill="#fff" fill-opacity=".14"/>
</svg>`;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const L = await Logo.build();
  const icon = Buffer.from(L.icon);
  await sharp(icon, { density: 300 }).resize(512, 512).png().toFile(path.join(OUT, 'play-icon-512.png'));
  await sharp(icon, { density: 300 }).resize(1024, 1024).flatten({ background: '#0E5AA7' }).removeAlpha().png()
    .toFile(path.join(OUT, 'appstore-icon-1024.png'));
  // Bandeau : le dessin seul (cartes + piment), sans le carré de l'icône
  const logo = await sharp(Buffer.from(L.mark), { density: 300 }).resize(460, 460).png().toBuffer();
  const flat = await sharp(Buffer.from(banner)).composite([{ input: logo, top: 20, left: 282 }]).png().toBuffer();
  // Google Play : bandeau en JPEG ou PNG 24 bits (sans transparence)
  await sharp(flat).flatten({ background: '#0E5AA7' }).removeAlpha().png()
    .toFile(path.join(OUT, 'play-feature-1024x500.png'));
  for (const f of ['play-icon-512.png', 'play-feature-1024x500.png', 'appstore-icon-1024.png']) {
    const m = await sharp(path.join(OUT, f)).metadata();
    console.log(`✅ store/${f} : ${m.width} × ${m.height}${m.hasAlpha ? ' (avec transparence)' : ' (sans transparence)'}`);
  }
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});

