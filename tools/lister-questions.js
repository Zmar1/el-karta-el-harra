#!/usr/bin/env node
/**
 * Liste compacte des questions d'un thème, toutes sources confondues (relecture).
 *
 *   node tools/lister-questions.js tunisie            → jeu (B), contenu/lot-1 (L1), contenu/lot-3 (L3)…
 *
 * Format : source | question | ✔ bonne | ✘ mauvaise | ✘ mauvaise | 💡 anecdote | ≈ variantes acceptées à l'écrit
 *          (≈✗ = question jamais posée à l'écrit)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');
const { clean } = require('./lot-to-sql');

const ROOT = path.resolve(__dirname, '..');
const topicId = process.argv[2];
const { topics, answers } = loadBundled();
const topic = topics.find((t) => t.id === topicId);
if (!topic) {
  console.error(`Thèmes : ${topics.map((t) => t.id).join(', ')}`);
  process.exit(1);
}

const variants = (acc) => {
  if (acc === false) return '≈✗';
  return Array.isArray(acc) && acc.length ? `≈${acc.join('; ')}` : '';
};
const line = (cells) => cells.filter((c, k) => k < 5 || c).join(' | ');

const out = [];
topic.questions.forEach((q, i) => {
  if (typeof q === 'string') out.push(`B${i} | ${q}`);
  else {
    out.push(line([`B${i}`, q.q, `✔${q.a[q.c]}`, ...q.a.filter((_, k) => k !== q.c).map((a) => `✘${a}`),
      q.f ? `💡${q.f}` : '', variants(answers[`${topic.id}-${i}`])]));
  }
});

fs.readdirSync(path.join(ROOT, 'contenu')).filter((d) => /^lot-\d+$/.test(d)).sort().forEach((lot) => {
  const file = path.join(ROOT, 'contenu', lot, `${topicId}.txt`);
  if (!fs.existsSync(file)) return;
  const tag = `L${lot.split('-')[1]}`;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((text, i) => {
    if (!text.trim() || /^question\s*\|/i.test(text.trim())) return;
    const [q, good, b1, b2, fact, v = ''] = text.split('|').map(clean);
    out.push(line([`${tag}:${i + 1}`, q, `✔${good}`, `✘${b1}`, `✘${b2}`, fact ? `💡${fact}` : '',
      variants(v.split(/[;\u061B]/).map(clean).filter(Boolean))]));
  });
});

process.stdout.write(`${out.join('\n')}\n`);


