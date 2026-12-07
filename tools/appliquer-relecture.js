#!/usr/bin/env node
/**
 * Applique une relecture humaine des questions à TOUTES les sources, puis génère la mise à jour SQL.
 *
 *   node tools/appliquer-relecture.js <dossier>          (un fichier <thème>.json par thème)
 *   node tools/appliquer-relecture.js <dossier> --essai  (contrôle tout, n'écrit rien)
 *
 * Chaque fichier JSON est une liste d'entrées :
 *   { "src": "B12",   "check": "mots de la question", ...modifications }   question intégrée au jeu (js/topics)
 *   { "src": "L3:57", "check": "…", "del": true, "motif": "doublon" }        ligne 57 de contenu/lot-3/<thème>.txt
 *                                                                              (motif obligatoire : doublon, reponse-douteuse,
 *                                                                               trop-facile, reponse-dans-question, autre)

 * Modifications possibles : "question", "good" (bonne réponse), "bad" ([2 mauvaises]), "fact" ("" = retirer),
 * "variants" (lots : "a; b") ou "accepted" (jeu : liste de js/topics/_answers.js).
 * « check » est un morceau de la question d'origine : protège contre une ligne décalée.
 *
 * Résultat :
 *   - js/topics/*.js et _answers.js corrigés (jamais de suppression : les identifiants « thème-position » restent) ;
 *   - contenu/lot-N/<thème>.txt corrigés (lignes supprimées retirées) ;
 *   - supabase/maj/NN-relecture-questions.sql : corrige les questions déjà en ligne (repérées par thème + texte
 *     d'origine) et ARCHIVE celles supprimées. Ré-exécutable ; ne touche pas une question modifiée depuis l'admin.
 * Ensuite : node tools/export-seed.js, node tools/lot-to-sql.js lot-N (SQL des lots à jour), npm run check.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');
const { clean } = require('./lot-to-sql');

const ROOT = path.resolve(__dirname, '..');
const DIR = process.argv[2];
const MAJ = path.join(ROOT, 'supabase', 'maj');
const TAG = '$relecture$';
const MOTIFS = ['doublon', 'reponse-douteuse', 'trop-facile', 'reponse-dans-question', 'autre'];


if (!DIR || !fs.existsSync(DIR)) {
  console.error('Usage : node tools/appliquer-relecture.js <dossier des corrections>');
  process.exit(1);
}

const { topics } = loadBundled();
const problems = [];
const rows = [];
const lotLines = new Map();   // fichier → lignes (null = supprimée)
const jsSources = new Map();  // fichier → texte
const ANSWERS_FILE = path.join(ROOT, 'js', 'topics', '_answers.js');
let answersSrc = fs.readFileSync(ANSWERS_FILE, 'utf8');
const stats = { fix: 0, del: 0 };

const jsq = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

// Fin d'une chaîne JS entre apostrophes commençant à i (i = apostrophe ouvrante) → index après la fermante
function skipString(src, i) {
  for (let k = i + 1; k < src.length; k += 1) {
    if (src[k] === '\\') k += 1;
    else if (src[k] === "'") return k + 1;
  }
  throw new Error('chaîne non terminée');
}
// Fin de l'objet question qui contient la position `from` → index de son « } »
function objectEnd(src, from) {
  for (let k = from; k < src.length; k += 1) {
    if (src[k] === "'") k = skipString(src, k) - 1;
    else if (src[k] === '}') return k;
  }
  throw new Error('objet non terminé');
}

function topicFile(topicId) {
  return path.join(ROOT, 'js', 'topics', `${topicId}.js`);
}

// Ligne d'un lot au format « a | b | | d » : colonnes vides de la fin retirées (question + 3 réponses gardées)
function lotLine(cells) {
  const c = cells.map((s) => s || '');
  while (c.length > 4 && !c[c.length - 1]) c.pop();
  return c.join(' | ').replace(/ \| {2}\| /g, ' | | ');
}

function fixBundled(topic, pos, e, where) {
  const q = topic.questions[pos];
  if (!q || typeof q === 'string' || !q.a) return problems.push(`${where} : pas une question à choix`);
  if (e.del) return problems.push(`${where} : on ne supprime pas une question du jeu (identifiants), corrige-la`);
  const file = topicFile(topic.id);
  let src = jsSources.get(file) || fs.readFileSync(file, 'utf8');
  const key = `q: ${jsq(q.q)}`;
  const start = src.indexOf(key);
  if (start < 0) return problems.push(`${where} : question introuvable dans ${path.basename(file)}`);
  const end = objectEnd(src, start + key.length);
  let body = src.slice(start, end);

  const newQ = e.question ? clean(e.question) : q.q;
  const answers = q.a.slice();
  if (e.good) answers[q.c] = clean(e.good);
  if (e.bad) {
    const others = [0, 1, 2].filter((k) => k !== q.c);
    others.forEach((k, j) => { answers[k] = clean(e.bad[j]); });
  }
  body = body.replace(key, `q: ${jsq(newQ)}`);
  const aStart = body.indexOf('a: [');
  let aEnd = aStart + 4;
  while (body[aEnd] !== ']') aEnd = body[aEnd] === "'" ? skipString(body, aEnd) : aEnd + 1;
  body = `${body.slice(0, aStart)}a: [${answers.map(jsq).join(', ')}]${body.slice(aEnd + 1)}`;

  const hadFact = typeof q.f === 'string' && q.f.length > 0;
  if (e.fact !== undefined) {
    const fIdx = body.search(/,\s*f: '/);
    if (fIdx >= 0) {
      const litStart = body.indexOf("'", fIdx);
      const litEnd = skipString(body, litStart);
      body = e.fact ? `${body.slice(0, litStart)}${jsq(clean(e.fact))}${body.slice(litEnd)}` : body.slice(0, fIdx) + body.slice(litEnd);
    } else if (e.fact) {
      body = `${body.replace(/\s*$/, '')},\n      f: ${jsq(clean(e.fact))} `;
    }
  }
  src = src.slice(0, start) + body + src.slice(end);
  jsSources.set(file, src);

  const id = `${topic.id}-${pos}`;
  if (e.accepted !== undefined) {
    const line = new RegExp(`^  '${id}': .*$`, 'm');
    const value = e.accepted === false ? 'false' : `[${e.accepted.map(jsq).join(', ')}]`;
    if (line.test(answersSrc)) answersSrc = answersSrc.replace(line, `  '${id}': ${value},`);
    else answersSrc = answersSrc.replace(/\n};\s*$/, `\n  '${id}': ${value},\n};\n`);
  }
  const changedA = answers.some((a, k) => a !== q.a[k]);
  rows.push({
    topic_id: topic.id, old: q.q, question: newQ,
    answers: changedA ? answers : null, correct: changedA ? q.c : null,
    fact: e.fact === undefined ? null : clean(e.fact), accepted: Array.isArray(e.accepted) ? e.accepted : null, del: false,
  });
  stats.fix += 1;
  return null;
}

function fixLot(topic, lot, lineNo, e, where) {
  const file = path.join(ROOT, 'contenu', `lot-${lot}`, `${topic.id}.txt`);
  if (!fs.existsSync(file)) return problems.push(`${where} : ${path.relative(ROOT, file)} introuvable`);
  if (!lotLines.has(file)) lotLines.set(file, fs.readFileSync(file, 'utf8').split(/\r?\n/));
  const lines = lotLines.get(file);
  const line = lines[lineNo - 1];
  if (!line || !line.includes('|')) return problems.push(`${where} : ligne vide ou déjà supprimée`);
  const [q = '', good = '', b1 = '', b2 = '', fact = '', variants = ''] = line.split('|').map(clean);
  if (e.check && !q.includes(e.check)) return problems.push(`${where} : « ${e.check} » absent de « ${q} »`);
  if (e.del) {
    if (!MOTIFS.includes(e.motif)) return problems.push(`${where} : « motif » obligatoire pour retirer (${MOTIFS.join(', ')})`);
    lines[lineNo - 1] = null;
    rows.push({ topic_id: topic.id, old: q, question: q, answers: null, correct: null, fact: null, accepted: null, reason: e.motif, del: true });
    stats.del += 1;
    return null;
  }
  const n = {
    q: e.question ? clean(e.question) : q,
    good: e.good ? clean(e.good) : good,
    bad: e.bad ? e.bad.map(clean) : [b1, b2],
    fact: e.fact === undefined ? fact : clean(e.fact),
    variants: e.variants === undefined ? variants : clean(e.variants),
  };
  lines[lineNo - 1] = lotLine([n.q, n.good, n.bad[0], n.bad[1], n.fact, n.variants]);
  const changedA = n.good !== good || n.bad[0] !== b1 || n.bad[1] !== b2;
  rows.push({
    topic_id: topic.id, old: q, question: n.q,
    answers: changedA ? [n.good, ...n.bad] : null, correct: changedA ? 0 : null,
    fact: e.fact === undefined ? null : n.fact,
    accepted: e.variants === undefined ? null : n.variants.split(/[;\u061B]/).map(clean).filter(Boolean),
    del: false,
  });
  stats.fix += 1;
  return null;
}

fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
  const topic = topics.find((t) => t.id === f.replace(/\.json$/, ''));
  if (!topic) return problems.push(`${f} : thème inconnu`);
  JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).forEach((e) => {
    const where = `${topic.id} ${e.src}`;
    const b = /^B(\d+)$/.exec(e.src);
    const l = /^L(\d+):(\d+)$/.exec(e.src);
    if (b) {
      const q = topic.questions[+b[1]];
      if (e.check && !(q && q.q && q.q.includes(e.check))) return problems.push(`${where} : « ${e.check} » absent`);
      return fixBundled(topic, +b[1], e, where);
    }
    if (l) return fixLot(topic, l[1], +l[2], e, where);
    return problems.push(`${where} : source inconnue`);
  });
  return null;
});

// Contrôles des questions corrigées (tous les textes : un « | » casserait les colonnes d'un lot)
rows.filter((r) => !r.del).forEach((r) => {
  const texts = [r.question, ...(r.answers || []), r.fact || '', ...(r.accepted || [])];
  if (r.question.length < 3 || r.question.length > 300) problems.push(`${r.topic_id} « ${r.question} » : longueur`);
  if (texts.some((s) => s.includes('|') || s.includes('\uFFFD'))) problems.push(`${r.topic_id} « ${r.question} » : caractère interdit (| ou U+FFFD)`);
  if (r.answers && new Set(r.answers).size < 3) problems.push(`${r.topic_id} « ${r.question} » : réponses identiques`);
  if (r.answers && r.answers.some((a) => !a || a.length > 120)) problems.push(`${r.topic_id} « ${r.question} » : réponse vide ou trop longue`);
});

if (problems.length) {
  console.error(`❌ ${problems.length} problème(s), rien n'a été écrit :`);
  problems.forEach((p) => console.error(`   - ${p}`));
  process.exit(1);
}
if (process.argv.includes('--essai')) {
  console.log(`✅ Essai : ${stats.fix} corrections et ${stats.del} suppressions valides (rien n'a été écrit).`);
  process.exit(0);
}

// Écriture des sources
jsSources.forEach((src, file) => fs.writeFileSync(file, src, 'utf8'));
fs.writeFileSync(ANSWERS_FILE, answersSrc, 'utf8');
lotLines.forEach((lines, file) => {
  fs.writeFileSync(file, `${lines.filter((x) => x !== null).join('\n').replace(/\s+$/, '')}\n`, 'utf8');
});

// Mise à jour SQL
fs.mkdirSync(MAJ, { recursive: true });
const files = fs.readdirSync(MAJ);
const next = Math.max(0, ...files.map((f) => parseInt(f, 10)).filter(Number.isFinite)) + 1;
const name = `${String(next).padStart(2, '0')}-relecture-questions.sql`;
const json = `[\n${rows.map((r, n) => JSON.stringify({ n, ...r })).join(',\n')}\n]`;
if (json.includes(TAG)) throw new Error(`Une question contient ${TAG}`);
const arr = (col) => `array(select e.v from jsonb_array_elements_text(${col}) with ordinality as e(v, n) order by e.n)`;
const sql = `-- =====================================================================
--  Mise à jour n°${next} — Relecture des questions : ${stats.fix} corrigées, ${stats.del} retirées (archivées)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/appliquer-relecture.js » : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Chaque question est retrouvée par son thème + son texte d'origine : une question déjà modifiée depuis la page
--  admin n'est pas touchée. Les questions retirées sont ARCHIVÉES (rien n'est effacé). Ré-exécutable.
-- =====================================================================
begin;

create temporary table _relecture on commit drop as
select * from jsonb_to_recordset(${TAG}
${json}
${TAG}::jsonb) as x(n integer, topic_id text, old text, question text, answers jsonb, correct smallint, fact text,
                    accepted jsonb, del boolean, reason text);

-- 1. Questions retirées : archivées, avec leur motif
update public.questions q
set status = 'archived', archive_reason = r.reason
from _relecture r
where r.del and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

-- 2. Si la version corrigée existe déjà (lot ré-importé après correction), l'ancienne version est archivée
update public.questions q
set status = 'archived'
from _relecture r
where not r.del and r.question <> r.old
  and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived'
  and exists (select 1 from public.questions q2
              where q2.topic_id = r.topic_id and btrim(q2.question) = btrim(r.question));

-- 3. Corrections
update public.questions q
set question = r.question,
    answers  = case when r.answers is null then q.answers else ${arr('r.answers')} end,
    correct  = coalesce(r.correct, q.correct),
    fact     = case when r.fact is null then q.fact else nullif(r.fact, '') end,
    accepted = case when r.accepted is null then q.accepted else ${arr('r.accepted')} end
from _relecture r
where not r.del and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

commit;

-- Vérification : nombre de questions publiées par thème
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id and q.status = 'published'
group by t.id, t.name, t.sort
order by t.sort;
`;
fs.writeFileSync(path.join(MAJ, name), sql, 'utf8');
console.log(`✅ ${stats.fix} corrigées, ${stats.del} retirées → sources mises à jour + supabase/maj/${name}`);






