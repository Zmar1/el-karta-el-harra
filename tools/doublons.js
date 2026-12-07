#!/usr/bin/env node
/**
 * Repère les questions d'un lot qui ressemblent à une question déjà connue :
 * jeu intégré (js/topics) + tous les autres lots (contenu/lot-N/*.txt) + le lot lui-même.
 *
 *   node tools/doublons.js lot-6            → paires suspectes (seuil par défaut 0.3)
 *   node tools/doublons.js lot-6 0.25       → seuil plus strict
 *
 * Compare les mots utiles (sans mots vides, accents et voyelles arabes ignorés) : signale une paire si elle
 * partage au moins 2 mots et si au moins 30 % de ses mots sont communs (ou si les textes sont identiques).
 * Sortie non bloquante : à relire à la main (deux questions peuvent parler du même sujet sans se répéter).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');
const { norm } = require('./lot-to-sql');

const ROOT = path.resolve(__dirname, '..');
const LOT = process.argv[2] || 'lot-6';
const SEUIL = Number(process.argv[3] || 0.3);
const CONTENU = path.join(ROOT, 'contenu');

const STOP = new Set([
  'شنيه', 'شنوه', 'شكون', 'وقتاش', 'قداش', 'في', 'من', 'و', 'على', 'اللي', 'هو', 'هي', 'عند', 'ما', 'لا', 'كان',
  'the', 'les', 'des', 'une', 'est', 'quel', 'quelle', 'quels', 'quelles', 'quoi', 'quand', 'combien', 'dans', 'sur',
  'par', 'pour', 'avec', 'qui', 'que', 'du', 'le', 'la', 'un', 'et', 'en', 'au', 'aux', 'ce', 'cette', 'il', 'elle',
  'of', 'the', 'and', 'what', 'which', 'who', 'how', 'is', 'in', 'on', 'at', 'to', 'for',
].map((w) => norm(w)));

const tokens = (text) => new Set(norm(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w)));

// Lecture d'un fichier de lot : question = 1re colonne, en-tête ignoré
function readLot(dir, file) {
  const id = file.replace(/\.txt$/, '');
  const out = [];
  fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || (i === 0 && /^question\s*\|/i.test(line.trim()))) return;
    const q = line.split('|')[0].replace(/\s+/g, ' ').trim();
    if (q) out.push({ src: `${path.basename(dir)}/${file}:${i + 1}`, topic: id, text: q });
  });
  return out;
}

function main() {
  const { topics } = loadBundled();
  const known = [];
  topics.forEach((t) => t.questions.forEach((q, i) => {
    const text = typeof q === 'string' ? q : q.q;
    known.push({ src: `jeu ${t.id}-${i}`, topic: t.id, text });
  }));
  fs.readdirSync(CONTENU).filter((d) => /^lot-\d+$/.test(d) && d !== LOT).sort().forEach((lot) => {
    const dir = path.join(CONTENU, lot);
    fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).forEach((f) => known.push(...readLot(dir, f)));
  });

  const dirLot = path.join(CONTENU, LOT);
  if (!fs.existsSync(dirLot)) {
    console.error(`❌ Dossier introuvable : contenu/${LOT}`);
    process.exit(1);
  }
  const target = [];
  fs.readdirSync(dirLot).filter((f) => f.endsWith('.txt')).sort().forEach((f) => target.push(...readLot(dirLot, f)));

  const pairs = [];
  target.forEach((t, i) => {
    const A = tokens(t.text);
    const others = [...known, ...target.slice(i + 1)];
    others.forEach((e) => {
      const same = norm(e.text) === norm(t.text);
      const B = tokens(e.text);
      const common = [...A].filter((w) => B.has(w));
      const union = new Set([...A, ...B]).size;
      const score = union ? common.length / union : 0;
      const flag = same || (common.length >= 2 && score >= SEUIL);
      if (flag) pairs.push({ score: same ? 1 : score, t, e, common, sameTopic: e.topic === t.topic });
    });
  });

  pairs.sort((a, b) => b.score - a.score);
  if (!pairs.length) {
    console.log(`✅ ${LOT} : aucun quasi-doublon (seuil ${SEUIL}) parmi ${target.length} questions comparées à ${known.length + target.length} existantes`);
    return;
  }
  console.log(`⚠️ ${LOT} : ${pairs.length} paire(s) à relire (seuil ${SEUIL}) :\n`);
  pairs.forEach((p) => {
    console.log(`[${p.score.toFixed(2)}]${p.sameTopic ? ' même thème' : ''} mots communs : ${p.common.join(' ')}`);
    console.log(`   NOUVELLE ${p.t.src} : ${p.t.text}`);
    console.log(`   EXISTANTE ${p.e.src} : ${p.e.text}\n`);
  });
}

main();

