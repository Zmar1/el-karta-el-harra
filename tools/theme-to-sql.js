#!/usr/bin/env node
/**
 * Génère le SQL qui ajoute UN thème intégré au jeu (js/topics/<id>.js) dans la base en ligne,
 * avec ses questions et leurs réponses acceptées (_answers.js).
 *
 *   node tools/theme-to-sql.js choufli
 *   node tools/theme-to-sql.js fhayma --depuis 32   → seulement les questions ajoutées à partir de fhayma-32
 *
 * → supabase/maj/NN-theme-<id>.sql (ou NN-<id>-<de>-<à>.sql avec --depuis), à coller dans Supabase → SQL Editor → Run.
 * Ré-exécutable : un thème ou une question déjà présents ne sont jamais modifiés.
 * Les questions sont publiées « maintenant » : elles sortent en premier chez les joueurs (✨ جديد).
 * ⚠️ --depuis : vérifie d'abord que ces identifiants sont libres dans la base (node tools/check-live.js), sinon
 *    « on conflict do nothing » les ignorerait (cas d'un thème complété par des lots ou par l'admin).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { build } = require('./export-seed');

const ROOT = path.resolve(__dirname, '..');
const MAJ = path.join(ROOT, 'supabase', 'maj');
const TAG = '$theme$';

const id = process.argv[2];
if (!id || id.startsWith('-')) {
  console.error('Usage : node tools/theme-to-sql.js <id-du-thème> [--depuis N]');
  process.exit(1);
}
const at = process.argv.indexOf('--depuis');
const from = at > 0 ? parseInt(process.argv[at + 1], 10) : 0;
if (at > 0 && !(from >= 0)) {
  console.error('--depuis : donne la position de la première nouvelle question (ex. --depuis 32)');
  process.exit(1);
}

const { topicRows, questionRows, problems } = build();
if (problems.length) {
  console.error(`❌ ${problems.length} problème(s) :`);
  problems.forEach((p) => console.error(`   - ${p}`));
  process.exit(1);
}
const topic = topicRows.find((t) => t.id === id);
if (!topic) {
  console.error(`❌ Thème « ${id} » introuvable (fichier js/topics/${id}.js chargé dans index.html ?)`);
  process.exit(1);
}
const questions = questionRows.filter((q) => q.topic_id === id && q.pos >= from);
if (!questions.length) {
  console.error(`❌ Aucune question à partir de la position ${from}`);
  process.exit(1);
}
const last = questions[questions.length - 1].pos;
const suffix = from ? `-${id}-${from}-${last}.sql` : `-theme-${id}.sql`;

const existing = fs.existsSync(MAJ) ? fs.readdirSync(MAJ) : [];
const already = existing.find((f) => f.endsWith(suffix));
const num = already ? already.slice(0, 2)
  : String(Math.max(0, ...existing.map((f) => parseInt(f, 10)).filter(Number.isFinite)) + 1).padStart(2, '0');
const out = path.join(MAJ, `${num}${suffix}`);

const rows = (list) => `[\n${list.map((r) => JSON.stringify(r)).join(',\n')}\n]`;
// Après les thèmes déjà en ligne (les « love » restent en dernier à l'affichage de toute façon)
const topicRow = { ...topic, sort: 110 };
const title = from
  ? `Thème « ${topic.name} » (${id}) : ${questions.length} nouvelles questions (${id}-${from} à ${id}-${last})`
  : `Nouveau thème « ${topic.name} » (${id}) : ${questions.length} questions`;
const cmd = `node tools/theme-to-sql.js ${id}${from ? ` --depuis ${from}` : ''}`;

const sql = `-- =====================================================================
--  Mise à jour n°${num} — ${title}
--
--  ⚠️ Fichier GÉNÉRÉ par « ${cmd} » depuis js/topics/${id}.js : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : le thème et les questions déjà présents dans la base ne sont pas modifiés.
-- =====================================================================
begin;

insert into public.topics (id, name, emoji, description, color1, color2, type, image, featured, ribbon,
                           sort, next_pos, created_at)
select x.id, x.name, x.emoji, x.description, x.color1, x.color2, x.type, x.image, x.featured, x.ribbon,
       x.sort, x.next_pos, now()
from jsonb_to_recordset(${TAG}
${rows([topicRow])}
${TAG}::jsonb) as x(id text, name text, emoji text, description text, color1 text, color2 text, type text,
                    image text, featured boolean, ribbon text, sort integer, next_pos integer)
on conflict (id) do nothing;

insert into public.questions (id, topic_id, pos, question, answers, correct, fact, img, credit, accepted, typable,
                              status, published_at, created_at, updated_at)
select x.id, x.topic_id, x.pos, x.question,
       array(select e.v from jsonb_array_elements_text(x.answers) with ordinality as e(v, n) order by e.n),
       x.correct, x.fact, x.img, x.credit,
       array(select e.v from jsonb_array_elements_text(coalesce(x.accepted, '[]'::jsonb)) with ordinality as e(v, n)
             order by e.n),
       coalesce(x.typable, true), 'published', now(), now(), now()
from jsonb_to_recordset(${TAG}
${rows(questions)}
${TAG}::jsonb) as x(id text, topic_id text, pos integer, question text, answers jsonb, correct smallint,
                    fact text, img text, credit text, accepted jsonb, typable boolean)
on conflict (id) do nothing;

-- La prochaine question ajoutée (page admin ou lot) prend la position suivante
update public.topics t
set next_pos = greatest(t.next_pos, (select coalesce(max(q.pos), -1) + 1 from public.questions q where q.topic_id = t.id))
where t.id = '${id}';

commit;

-- Vérification
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id
where t.id = '${id}'
group by t.id, t.name;
`;

if (sql.split(TAG).length !== 5) {
  console.error(`❌ Une question contient « ${TAG} » : change la constante TAG.`);
  process.exit(1);
}
fs.mkdirSync(MAJ, { recursive: true });
fs.writeFileSync(out, sql, 'utf8');
console.log(`✅ ${path.relative(ROOT, out)} : thème « ${topic.name} », ${questions.length} questions`);

