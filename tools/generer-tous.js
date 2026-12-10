#!/usr/bin/env node
/**
 * Génère 100 propositions de chaque thème du quiz.
 * Usage : node tools/generer-tous.js [--count 100] [--lot lot-5] [--modele gemini-3.5-flash]
 * npm : npm run generer:all -- --count 100 --lot lot-5
 *
 * IMPORTANT : aucune question n'est écrite dans un .txt importable.
 * Chaque thème est lancé séquentiellement pour éviter les pics de quota.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const THEMES = ['tunisie', 'culture', 'geographie', 'sciences', 'cinema-musique', 'sport', 'alghaz', 'din', 'amthal', 'choufli'];

function parseArgs(argv) {
  const o = { count: 100, lot: '', modele: '', pause: 15, niveau: '' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--count') o.count = parseInt(argv[++i], 10);
    else if (argv[i] === '--lot') o.lot = argv[++i] || '';
    else if (argv[i] === '--modele') o.modele = argv[++i] || '';
    else if (argv[i] === '--pause') o.pause = parseInt(argv[++i], 10);
    else if (argv[i] === '--niveau') o.niveau = argv[++i] || '';
  }
  if (!(o.count > 0) || o.count > 500) throw new Error('--count doit être compris entre 1 et 500');
  if (!(o.pause >= 0)) throw new Error('--pause doit être positif ou nul');
  return o;
}

function nextLot() {
  const contenu = path.join(ROOT, 'contenu');
  const nums = fs.existsSync(contenu)
    ? fs.readdirSync(contenu).map((d) => /^lot-(\d+)$/.exec(d)).filter(Boolean).map((m) => +m[1])
    : [];
  return `lot-${Math.max(0, ...nums) + 1}`;
}

const opts = parseArgs(process.argv.slice(2));
const lot = opts.lot || nextLot();
// .md et non .txt : lot-to-sql.js lit tous les .txt du lot comme des thèmes
const report = path.join(ROOT, 'contenu', lot, 'generation-rapport.md');

fs.mkdirSync(path.dirname(report), { recursive: true });
const start = new Date();
const results = [];

console.log(`🤖 Génération de ${opts.count} propositions × ${THEMES.length} thèmes = ${opts.count * THEMES.length} demandes`);
console.log(`Lot : ${lot}`);

for (let i = 0; i < THEMES.length; i += 1) {
  const theme = THEMES[i];
  const args = [path.join(ROOT, 'tools', 'generer.js'), theme, String(opts.count), '--lot', lot];
  if (opts.modele) args.push('--modele', opts.modele);
  if (opts.niveau) args.push('--niveau', opts.niveau);

  console.log(`\n════════ [${i + 1}/${THEMES.length}] ${theme} ════════`);
  const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', windowsHide: false });
  const ok = r.status === 0;
  results.push({ theme, status: ok ? 'ok' : `erreur ${r.status}`, at: new Date().toISOString() });
  console.log(ok ? `✅ ${theme} terminé` : `❌ ${theme} arrêté avec le code ${r.status}`);

  if (i < THEMES.length - 1 && opts.pause > 0) {
    console.log(`⏳ Pause ${opts.pause} s avant le thème suivant…`);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, opts.pause * 1000);
  }
}

const lines = [
  `Génération démarrée : ${start.toISOString()}`,
  `Génération terminée : ${new Date().toISOString()}`,
  `Lot : ${lot}`,
  `Nombre demandé par thème : ${opts.count}`,
  '',
  ...results.map((r) => `${r.theme}: ${r.status} (${r.at})`),
];
fs.writeFileSync(report, `${lines.join('\n')}\n`, 'utf8');

console.log(`\n📊 Rapport : contenu/${lot}/generation-rapport.md`);
console.log(`👉 Toutes les propositions sont dans les fichiers .a-revoir.md, aucune n'est publiée automatiquement.`);

process.exit(results.every((r) => r.status === 'ok') ? 0 : 1);

