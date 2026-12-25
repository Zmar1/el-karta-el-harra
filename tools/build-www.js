#!/usr/bin/env node
/**
 * Prépare le dossier www/ = le jeu tel qu'il est embarqué dans l'application Android (Capacitor).
 * Seuls les fichiers du jeu sont copiés : ni la page admin, ni la base, ni les outils.
 *
 *   node tools/build-www.js        (ou : npm run www ; « npm run android » le fait avant chaque synchro)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const INCLUDE = ['index.html', 'confidentialite.html', 'telecharger.html', 'manifest.webmanifest', 'icon.svg', 'css/style.css', 'img', 'js'];
const EXCLUDE = new Set(['js/admin.js']);

function main() {
  // La politique de confidentialité doit avoir une vraie adresse de contact avant d'être publiée
  if (fs.readFileSync(path.join(ROOT, 'confidentialite.html'), 'utf8').includes('CONTACT_EMAIL')) {
    console.warn('⚠️  confidentialite.html : remplace CONTACT_EMAIL par ton adresse de contact avant de publier l\'application.');
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  INCLUDE.forEach((item) => {
    fs.cpSync(path.join(ROOT, item), path.join(OUT, item), {
      recursive: true,
      filter: (src) => !EXCLUDE.has(path.relative(ROOT, src).split(path.sep).join('/')),
    });
  });

  // Contrôle : tout ce que index.html charge doit être présent
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  // (« ?v=6 » = simple numéro de version contre le cache du navigateur : ignoré pour le contrôle)
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1].split('?')[0]);
  const missing = refs.filter((ref) => !fs.existsSync(path.join(OUT, ref)));
  if (missing.length) {
    console.error(`❌ Fichiers manquants dans www/ : ${missing.join(', ')}`);
    process.exit(1);
  }
  let files = 0;
  let size = 0;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else { files += 1; size += fs.statSync(f).size; }
  });
  walk(OUT);
  console.log(`✅ www/ prêt : ${files} fichiers, ${(size / 1024 / 1024).toFixed(1)} Mo (${refs.length} références de index.html vérifiées)`);
}

main();


