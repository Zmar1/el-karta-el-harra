#!/usr/bin/env node
/**
 * Fabrique les images de l'application Android à partir de icon.svg, puis les décline à toutes les tailles :
 *   assets/icon-only.png        icône complète 1024 px (anciens Android)
 *   assets/icon-foreground.png  dessin seul, centré dans la zone visible des icônes adaptatives (rondes, carrées…)
 *   assets/icon-background.png  fond bleu Sidi Bou Saïd
 *   assets/splash.png           écran de démarrage
 * puis lance « capacitor-assets generate --android » (dossiers mipmap-* et drawable-* du projet android/).
 *
 *   node tools/make-icons.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets');
const BG = '#0E5AA7';
const SPLASH_BG = '#F6EFE3';

const svg = fs.readFileSync(path.join(ROOT, 'icon.svg'), 'utf8');
// Dessin sans le carré de fond, réduit à 62 % (zone toujours visible des icônes adaptatives)
const drawing = svg
  .replace(/<rect width="512" height="512"[^>]*\/>/, '')
  .replace(/<svg([^>]*)>/, '<svg$1><g transform="translate(256 256) scale(0.62) translate(-256 -256)">')
  .replace(/<\/svg>\s*$/, '</g></svg>');

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await sharp(Buffer.from(svg), { density: 600 }).resize(1024, 1024).png().toFile(path.join(OUT, 'icon-only.png'));
  await sharp(Buffer.from(drawing), { density: 600 }).resize(1024, 1024).png().toFile(path.join(OUT, 'icon-foreground.png'));
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: BG } }).png()
    .toFile(path.join(OUT, 'icon-background.png'));
  const logo = await sharp(Buffer.from(svg), { density: 600 }).resize(800, 800).png().toBuffer();
  for (const name of ['splash.png', 'splash-dark.png']) {
    await sharp({ create: { width: 2732, height: 2732, channels: 4, background: SPLASH_BG } })
      .composite([{ input: logo, gravity: 'center' }]).png().toFile(path.join(OUT, name));
  }
  console.log('✅ assets/ : icon-only, icon-foreground, icon-background, splash, splash-dark');
  // Plateformes présentes : android/ (toujours) et ios/ (créé sur un Mac par « npx cap add ios »)
  const platforms = ['android', 'ios'].filter((p) => fs.existsSync(path.join(ROOT, p))).map((p) => `--${p}`).join(' ');
  execSync(`npx capacitor-assets generate ${platforms} --iconBackgroundColor "${BG}" --splashBackgroundColor "${SPLASH_BG}"`
    + ` --splashBackgroundColorDark "${SPLASH_BG}"`, { cwd: ROOT, stdio: 'inherit' });
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});

