#!/usr/bin/env node
/**
 * Copie la bibliothèque officielle supabase-js (version navigateur) dans js/vendor/supabase.js.
 * Le jeu n'utilise aucun CDN (CSP « script-src 'self' », fonctionne dans l'application) : le fichier
 * est donc livré avec le jeu. Utilisée par le multijoueur en ligne (js/realtime.js → Supabase Realtime).
 *
 *   npm install            (installe @supabase/supabase-js)
 *   npm run vendor         (recopie le fichier : à refaire après chaque mise à jour de supabase-js)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
const OUT = path.join(ROOT, 'js', 'vendor', 'supabase.js');

if (!fs.existsSync(SRC)) {
  console.error('❌ @supabase/supabase-js introuvable : lance d\'abord « npm install ».');
  process.exit(1);
}
const { version } = require('@supabase/supabase-js/package.json');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const header = `/*! @supabase/supabase-js v${version} — MIT License — https://github.com/supabase/supabase-js */\n`;
fs.writeFileSync(OUT, header + fs.readFileSync(SRC, 'utf8'));
console.log(`✅ js/vendor/supabase.js ← supabase-js v${version} (${(fs.statSync(OUT).size / 1024).toFixed(0)} Ko)`);

