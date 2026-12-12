#!/usr/bin/env node
/**
 * Contrôle un lot de nouvelles questions (contenu/<lot>/<thème>.txt) et génère la mise à jour SQL.
 *
 *   node tools/lot-to-sql.js lot-1     → supabase/maj/NN-lot-1-questions.sql (NN = prochain numéro libre)
 *
 * Vérifie : thème connu, au plus 6 colonnes, question de 3 à 300 caractères, 3 réponses non vides et
 * différentes (≤ 120 caractères), aucun caractère abîmé (U+FFFD), aucun doublon dans le lot ni avec les
 * questions intégrées au jeu (même thème + même texte normalisé).
 * Le SQL produit est ré-exécutable : une question déjà présente dans la base (même thème + même texte)
 * n'est jamais ajoutée deux fois. Identifiants, position et date de publication sont donnés par la base.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');

const ROOT = path.resolve(__dirname, '..');
const LOT = process.argv[2] || 'lot-1';
const DIR = path.join(ROOT, 'contenu', LOT);
const MAJ = path.join(ROOT, 'supabase', 'maj');
const TAG = '$lot$';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
// Comparaison tolérante (comme la page admin) : accents, voyelles arabes, hamza, ة/ه, ى/ي, majuscules
const norm = (s) => clean(s).normalize('NFD')
  .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
  .replace(/\u0629/g, '\u0647')
  .replace(/\u0649/g, '\u064A')
  .toLowerCase();

function parse(file, topic, problems) {
  const rows = [];
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    if (i === 0 && /^question\s*\|/i.test(line.trim())) return; // en-tête
    const where = `${path.basename(file)}:${i + 1}`;
    const cells = line.split('|').map(clean);
    const [question = '', good = '', bad1 = '', bad2 = '', fact = '', variants = ''] = cells;
    const answers = [good, bad1, bad2];
    if (line.includes('\uFFFD')) problems.push(`${where} : caractère abîmé (U+FFFD)`);
    if (cells.length > 6) problems.push(`${where} : ${cells.length} colonnes (6 au maximum)`);
    if (question.length < 3 || question.length > 300) problems.push(`${where} : question vide ou de plus de 300 caractères`);
    // « كمّل المثل » : seulement compléter le proverbe, jamais deviner son sens (réponses trop vagues à l'écrit)
    if (topic.id === 'amthal' && /معنى/.test(question)) problems.push(`${where} : « معنى المثل » interdit (seulement « كمّل المثل »)`);
    if (topic.type === 'quiz') {
      if (answers.some((a) => !a)) problems.push(`${where} : il faut 3 réponses`);
      else if (new Set(answers.map(norm)).size < 3) problems.push(`${where} : réponses identiques`);
      if (answers.some((a) => a.length > 120)) problems.push(`${where} : réponse de plus de 120 caractères`);
    }
    rows.push({
      where,
      topic_id: topic.id,
      question,
      answers: topic.type === 'quiz' ? answers : null,
      fact: fact || null,
      accepted: variants.split(/[;\u061B]/).map(clean).filter(Boolean),
    });
  });
  return rows;
}

function main() {
  if (!fs.existsSync(DIR)) {
    console.error(`❌ Dossier introuvable : contenu/${LOT}`);
    process.exit(1);
  }
  const { topics } = loadBundled();
  const byId = new Map(topics.map((t) => [t.id, t]));
  // Questions déjà dans le jeu : « thème | texte normalisé »
  const existing = new Set();
  topics.forEach((t) => t.questions.forEach((q) => existing.add(`${t.id}|${norm(typeof q === 'string' ? q : q.q)}`)));
  // Et les questions des autres lots (lot-1, lot-3, lot-5…) : elles aussi sont (ou seront) dans la base
  fs.readdirSync(path.join(ROOT, 'contenu')).filter((d) => /^lot-\d+$/.test(d) && d !== LOT).forEach((other) => {
    const dir = path.join(ROOT, 'contenu', other);
    fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).forEach((f) => {
      const id = f.replace(/\.txt$/, '');
      fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
        if (!line.trim() || (i === 0 && /^question\s*\|/i.test(line.trim()))) return;
        const q = clean(line.split('|')[0]);
        if (q) existing.add(`${id}|${norm(q)}`);
      });
    });
  });


  const problems = [];
  const rows = [];
  const perTopic = {};
  fs.readdirSync(DIR).filter((f) => f.endsWith('.txt')).sort().forEach((f) => {
    const id = f.replace(/\.txt$/, '');
    const topic = byId.get(id);
    if (!topic) {
      problems.push(`${f} : thème « ${id} » inconnu (${[...byId.keys()].join(', ')})`);
      return;
    }
    const list = parse(path.join(DIR, f), topic, problems);
    perTopic[id] = list.length;
    rows.push(...list);
  });

  const seen = new Map();
  rows.forEach((r) => {
    const key = `${r.topic_id}|${norm(r.question)}`;
    if (existing.has(key)) problems.push(`${r.where} : existe déjà dans le jeu → « ${r.question} »`);
    if (seen.has(key)) problems.push(`${r.where} : doublon de ${seen.get(key)}`);
    seen.set(key, r.where);
  });

  if (problems.length) {
    console.error(`❌ ${problems.length} problème(s) à corriger :`);
    problems.forEach((p) => console.error(`   - ${p}`));
    process.exit(1);
  }

  // Numéro de la mise à jour : celui déjà attribué à ce lot, sinon le prochain libre
  fs.mkdirSync(MAJ, { recursive: true });
  const files = fs.readdirSync(MAJ);
  const mine = files.find((f) => f.endsWith(`-${LOT}-questions.sql`));
  const next = Math.max(0, ...files.map((f) => parseInt(f, 10)).filter(Number.isFinite)) + 1;
  const name = mine || `${String(next).padStart(2, '0')}-${LOT}-questions.sql`;

  const json = `[\n${rows.map((r, n) => JSON.stringify({
    n, topic_id: r.topic_id, question: r.question, answers: r.answers, fact: r.fact, accepted: r.accepted,
  })).join(',\n')}\n]`;
  if (json.includes(TAG)) {
    console.error(`❌ Une question contient « ${TAG} »`);
    process.exit(1);
  }
  const detail = Object.entries(perTopic).map(([t, n]) => `${t} ${n}`).join(', ');
  const sql = `-- =====================================================================
--  Mise à jour n°${parseInt(name, 10)} — Lot « ${LOT} » : ${rows.length} nouvelles questions
--  (${detail})
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js ${LOT} » depuis contenu/${LOT}/ : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : une question déjà présente dans la base (même thème, même texte) n'est jamais ajoutée deux fois.
--  Les nouvelles questions sortent en premier chez les joueurs (✨ جديد) et entrent dans le défi du jour 2 jours après.
-- =====================================================================
insert into public.questions (topic_id, question, answers, correct, fact, accepted)
select x.topic_id,
       x.question,
       case when x.answers is null then null
            else array(select e.v from jsonb_array_elements_text(x.answers) with ordinality as e(v, n) order by e.n)
       end,
       case when x.answers is null then null else 0 end,
       x.fact,
       array(select e.v from jsonb_array_elements_text(coalesce(x.accepted, '[]'::jsonb)) with ordinality as e(v, n)
             order by e.n)
from jsonb_to_recordset(${TAG}
${json}
${TAG}::jsonb) as x(n integer, topic_id text, question text, answers jsonb, fact text, accepted jsonb)
where exists (select 1 from public.topics t where t.id = x.topic_id)
  and not exists (
    select 1 from public.questions q
    where q.topic_id = x.topic_id and lower(btrim(q.question)) = lower(btrim(x.question))
  )
order by x.n;

-- Vérification : nombre de questions par thème après l'ajout
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id and q.status = 'published'
group by t.id, t.name, t.sort
order by t.sort;
`;
  fs.writeFileSync(path.join(MAJ, name), sql, 'utf8');
  console.log(`✅ supabase/maj/${name} : ${rows.length} questions (${detail})`);
}

if (require.main === module) main();

module.exports = { clean, norm };


