#!/usr/bin/env node
/**
 * Tri conservateur d'un lot généré automatiquement.
 * Les seules questions conservées sont celles que les contrôles peuvent confirmer sans ambiguïté.
 * Usage : node tools/review-lot.js lot-3
 * Résultat : contenu/<lot>/<thème>.txt (validées) + .a-revoir.md (quarantaines)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const LOT = process.argv[2] || 'lot-3';
const DIR = path.join(ROOT, 'contenu', LOT);

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s) => clean(s).normalize('NFD')
  .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
  .replace(/\u0629/g, '\u0647')
  .replace(/\u0649/g, '\u064A')
  .toLowerCase();

function loadBundled() {
  const context = vm.createContext({});
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  [...html.matchAll(/<script\s+src="(js\/topics\/[^\"]+\.js)"\s*><\/script>/g)].forEach((m) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, m[1]), 'utf8'), context, { filename: m[1] });
  });
  return JSON.parse(vm.runInContext('JSON.stringify(TOPICS)', context));
}

const TOPICS = loadBundled();
const existing = new Set();
TOPICS.forEach((t) => t.questions.forEach((q) => existing.add(`${t.id}|${norm(typeof q === 'string' ? q : q.q)}`)));

const HEADER = 'question | bonne réponse | mauvaise 1 | mauvaise 2 | anecdote | variantes';
const HESITANT = /(تقريبا|تقريباً|يعتقد|يُعتقد|يقال|يُقال|يزعم|يُزعم|قد يكون|ربما|أغلب المؤرخين|أغلب العلماء|حسب رأي|حسب البعض|تحتمل|على الأرجح|محتمل)/;
const SUBJECTIVE = /(أجمل|أهمّ|أهم|أكبر|أحسن|أفضل|أشهر|أقوى|معظم|أعظم|الخالد|الوحيد|أوّل)/;

function reason(topic, it) {
  const answers = [it.good, it.bad1, it.bad2];
  if (!it.question || it.question.length < 12 || it.question.length > 300) return 'question vide ou hors longueur';
  if (answers.some((a) => !a || a.length > 120)) return 'réponse vide ou hors longueur';
  if (new Set(answers.map(norm)).size < 3) return 'réponses identiques';
  if (it.question.includes('\uFFFD') || answers.some((a) => a.includes('\uFFFD'))) return 'caractère abîmé';
  if (norm(it.question).includes(norm(it.good))) return 'la bonne réponse apparaît dans la question';
  if (HESITANT.test(`${it.question} ${it.fact}`)) return 'formulation hésitante ou chiffre/titre incertain';
  if (SUBJECTIVE.test(it.question) || SUBJECTIVE.test(it.fact)) return 'jugement subjectif ou superlatif non défini';
  if (it.fact.length < 8) return 'anecdote absente ou trop courte';
  if (it.fact.length > 250) return 'anecdote hors longueur';
  if (existing.has(`${topic}|${norm(it.question)}`)) return 'doublon avec les questions intégrées';

  // Ces thèmes sont faciles à inventer : aucun nouveau lot n'est accepté sans vérification humaine externe.
  // (choufli : personnages, liens de parenté et répliques d'une série, très faciles à inventer pour une IA)
  if (['amthal', 'din', 'alghaz', 'choufli'].includes(topic)) return 'thème sensible : vérification humaine externe obligatoire';

  return null;
}

function lineToItem(line) {
  const c = line.split('|').map(clean);
  if (c.length > 6) return null;
  return {
    question: c[0] || '', good: c[1] || '', bad1: c[2] || '', bad2: c[3] || '', fact: c[4] || '', variants: c[5] || '',
  };
}

function itemLine(it) {
  return [it.question, it.good, it.bad1, it.bad2, it.fact, it.variants].join(' | ');
}

function main(rulesCtx) {
  if (!fs.existsSync(DIR)) throw new Error(`Dossier introuvable: ${DIR}`);
  const report = [];
  let total = 0, accepted = 0, rejected = 0, typed = 0;

  fs.readdirSync(DIR).filter((f) => f.endsWith('.a-revoir.md')).sort().forEach((file) => {
    const topic = file.replace('.a-revoir.md', '');
    const reviewFile = path.join(DIR, file);
    const txtFile = path.join(DIR, `${topic}.txt`);
    const lines = fs.readFileSync(reviewFile, 'utf8').split(/\r?\n/);
    const acceptedItems = [];
    const rejectedItems = [];
    const seen = new Set(existing);

    lines.forEach((line) => {
      if (!line.trim() || line.includes('↳') || /^#|^##/.test(line.trim())) return;
      const it = lineToItem(line);
      if (!it) return;
      total += 1;
      const key = `${topic}|${norm(it.question)}`;
      let why = reason(topic, it);
      if (!why && seen.has(key)) why = 'doublon interne';
      // Règles communes (tools/regles-questions.js) : doublons sous toutes formes, indices, propositions homogènes
      const item = { question: it.question, good: it.good, bad: [it.bad1, it.bad2], fact: it.fact,
        variants: it.variants.split(/[;\u061B]/).map(clean).filter(Boolean) };
      const r = rulesCtx.rules.checkItem(item, topic, rulesCtx.pool);
      if (!why && r.errors.length) why = r.errors.join(' ; ');
      if (why) {
        rejectedItems.push({ it, why });
        rejected += 1;
      } else {
        seen.add(key);
        rulesCtx.pool.push(rulesCtx.rules.poolEntry({ topic, q: it.question, good: it.good, bad: [it.bad1, it.bad2], src: LOT }));
        acceptedItems.push(it);
        accepted += 1;
        if (r.typable) typed += 1;
      }
    });

    if (acceptedItems.length) {
      fs.writeFileSync(txtFile, `${HEADER}\n${acceptedItems.map(itemLine).join('\n')}\n`, 'utf8');
    } else if (fs.existsSync(txtFile)) {
      fs.unlinkSync(txtFile);
    }

    const review = rejectedItems.length
      ? `# À revoir — ${topic}\n\nQuestions conservées uniquement pour vérification humaine.\n\n${rejectedItems.map(({it, why}) => `${itemLine(it)}\n   ↳ rejetée par le tri conservateur : ${why}`).join('\n\n')}\n`
      : `# À revoir — ${topic}\n\nToutes les propositions ont été validées ou rejetées par le tri conservateur.\n`;
    fs.writeFileSync(reviewFile, review, 'utf8');
    report.push(`${topic}: ${acceptedItems.length} validées, ${rejectedItems.length} mises en quarantaine`);
  });

  // .md et non .txt : lot-to-sql.js lit tous les .txt du lot comme des thèmes
  fs.writeFileSync(path.join(DIR, 'review-rapport.md'), [
    `Lot : ${LOT}`,
    `Total proposé : ${total}`,
    `Validées : ${accepted} (dont ${typed} jouables à l'écrit, niveau صعيب)`,
    `Quarantaines : ${rejected}`,
    '',
    ...report,
  ].join('\n') + '\n', 'utf8');

  console.log(`✅ Lot ${LOT} : ${accepted} validées (${typed} jouables à l'écrit), ${rejected} mises en quarantaine (total ${total})`);
  report.forEach((x) => console.log(`   ${x}`));
}

(async () => {
  const rules = require('./regles-questions');
  const { known, live, full } = await rules.loadKnown({ exclude: LOT });
  console.log(` ${known.length} questions connues hors ${LOT} (base en ligne : ${live}${full ? ', export complet inclus' : ''})`);
  main({ rules, pool: rules.makePool(known) });
})().catch((e) => {
  console.error(`❌ ${e.stack || e.message}`);
  process.exit(1);
});
