#!/usr/bin/env node
/**
 * Rubrique « 🔐 كلمة السرّ » : vérifie la liste intégrée (js/words.js) et génère le SQL qui crée les tables des mots
 * dans la base (kelma_categories, kelma_words), met à jour game_catalog (le jeu reçoit les mots avec les questions)
 * et y ajoute les mots de départ.
 *
 *   node tools/kelma-to-sql.js            → vérifie + écrit supabase/maj/NN-kelma-mots.sql
 *   node tools/kelma-to-sql.js --check    → vérifie seulement (code de sortie 1 s'il y a un problème)
 *
 * Contrôles : identifiants, un mot = 1 à 3 mots arabes (pas de chiffre, pas de lettre latine, pas de caractère
 * abîmé), pas d'espace en trop, AUCUN doublon toutes catégories confondues (même mot écrit avec ou sans chadda,
 * hamza, « ال »…), au moins 10 mots par catégorie.
 * Ensuite, les mots se gèrent dans la page admin → « 🔐 Mots » (ajout / suppression sans redéployer).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const MAJ = path.join(ROOT, 'supabase', 'maj');
const TAG = '$kelma$';
const MIN_PER_CATEGORY = 10;

function loadWords() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'words.js'), 'utf8');
  const context = vm.createContext({});
  return JSON.parse(vm.runInContext(`${src}\n;JSON.stringify(KELMA_WORDS);`, context, { filename: 'js/words.js' }));
}

// Clé de comparaison tolérante (même règle que la page admin) : voyelles, chadda, hamza, ة/ه, ى/ي, « ال », espaces
const normWord = (s) => String(s || '').normalize('NFC')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .trim().split(/\s+/).map((w) => w.replace(/^ال(?=..)/, '')).join('');

const ARABIC_WORD = /^[\u0621-\u063A\u0641-\u064A\u0651\u0670]+$/;

function checkWords(cats) {
  const problems = [];
  const ids = new Set();
  const seen = new Map(); // clé → « mot (catégorie) »
  if (!Array.isArray(cats) || !cats.length) return ['KELMA_WORDS vide'];
  cats.forEach((c, i) => {
    const where = `catégorie ${c && c.id ? c.id : `n°${i + 1}`}`;
    if (!c || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id || '')) problems.push(`${where} : identifiant invalide`);
    else if (ids.has(c.id)) problems.push(`${where} : identifiant en double`);
    ids.add(c && c.id);
    if (!c || typeof c.name !== 'string' || !c.name.trim() || c.name.length > 30) problems.push(`${where} : nom vide ou trop long`);
    if (!c || typeof c.emoji !== 'string' || !c.emoji.trim()) problems.push(`${where} : emoji manquant`);
    const words = c && Array.isArray(c.words) ? c.words : [];
    if (words.length < MIN_PER_CATEGORY) problems.push(`${where} : seulement ${words.length} mots (minimum ${MIN_PER_CATEGORY})`);
    words.forEach((w) => {
      const label = `${where} : « ${w} »`;
      if (typeof w !== 'string') { problems.push(`${label} n'est pas un texte`); return; }
      if (w !== w.trim() || /\s{2,}/.test(w)) problems.push(`${label} : espace en trop`);
      if (w.includes('\uFFFD')) problems.push(`${label} : caractère abîmé`);
      const parts = w.trim().split(/\s+/);
      if (parts.length > 3) problems.push(`${label} : plus de 3 mots`);
      if (w.length < 2 || w.length > 30) problems.push(`${label} : longueur ${w.length} (2 à 30)`);
      const bad = parts.find((p) => !ARABIC_WORD.test(p));
      if (bad) problems.push(`${label} : « ${bad} » contient autre chose que des lettres arabes`);
      const key = normWord(w);
      if (seen.has(key)) problems.push(`${label} : doublon de ${seen.get(key)}`);
      else seen.set(key, `« ${w} » (${c.id})`);
    });
  });
  return problems;
}

/* ---------- SQL ---------- */
// Tables, règles d'accès et game_catalog : même contenu que dans supabase/1-schema.sql
const SCHEMA = `-- ---------------------------------------------------------------------
-- Rubrique « 🔐 كلمة السرّ » : catégories et mots (gérés dans la page admin → « 🔐 Mots »)
--   word_key : forme simplifiée (sans voyelles ni chadda, hamza → ا, ة → ه, ى → ي, sans espaces) → pas de doublon
-- ---------------------------------------------------------------------
create table if not exists public.kelma_categories (
  id         text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text not null check (char_length(name) between 1 and 30),
  emoji      text not null default '🔐',
  sort       integer not null default 100,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kelma_words (
  id          bigint generated always as identity primary key,
  category_id text not null references public.kelma_categories (id) on update cascade on delete cascade,
  word        text not null check (char_length(btrim(word)) between 1 and 30),
  word_key    text generated always as (
                regexp_replace(translate(btrim(word), 'أإآٱةىؤئ', 'ااااهيوي'), '[\\u064B-\\u0652\\u0670\\u0640[:space:]]', '', 'g')
              ) stored,
  active      boolean not null default true,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now()
);
create unique index if not exists kelma_words_word_key on public.kelma_words (word_key);
create index if not exists kelma_words_category_idx on public.kelma_words (category_id);

drop trigger if exists kelma_categories_touch on public.kelma_categories;
create trigger kelma_categories_touch
  before update on public.kelma_categories
  for each row execute function public.touch_updated_at();

-- Toute modification des mots change la version du catalogue → les téléphones les retéléchargent
drop trigger if exists kelma_categories_bump on public.kelma_categories;
create trigger kelma_categories_bump
  after insert or update or delete on public.kelma_categories
  for each statement execute function public.bump_catalog_version();

drop trigger if exists kelma_words_bump on public.kelma_words;
create trigger kelma_words_bump
  after insert or update or delete on public.kelma_words
  for each statement execute function public.bump_catalog_version();

alter table public.kelma_categories enable row level security;
alter table public.kelma_words      enable row level security;

drop policy if exists kelma_categories_select on public.kelma_categories;
create policy kelma_categories_select on public.kelma_categories
  for select using (active or (select public.is_admin()));
drop policy if exists kelma_categories_write on public.kelma_categories;
create policy kelma_categories_write on public.kelma_categories
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists kelma_words_select on public.kelma_words;
create policy kelma_words_select on public.kelma_words
  for select using (active or (select public.is_admin()));
drop policy if exists kelma_words_write on public.kelma_words;
create policy kelma_words_write on public.kelma_words
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.kelma_categories, public.kelma_words to anon, authenticated;
grant insert, update, delete on public.kelma_categories, public.kelma_words to authenticated;`;

const CATALOG = `-- ---------------------------------------------------------------------
-- Catalogue du jeu : UN seul appel au démarrage (POST /rest/v1/rpc/game_catalog).
--   known = version déjà présente sur le téléphone → réponse minuscule { unchanged: true } si rien n'a changé.
--   Format des questions et des mots « كلمة السرّ » (kelma) : voir js/data.js.
-- ---------------------------------------------------------------------
create or replace function public.game_catalog(known bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v bigint;
begin
  select version into v from public.app_meta where id = 1;
  if known is not null and known = v then
    return jsonb_build_object('version', v, 'unchanged', true);
  end if;

  return jsonb_strip_nulls(jsonb_build_object(
    'version', v,
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'emoji', t.emoji,
        'description', t.description,
        'colors', jsonb_build_array(t.color1, t.color2),
        'type', t.type,
        'image', nullif(t.image, ''),
        'featured', case when t.featured then true end,
        'ribbon', nullif(t.ribbon, '')
      ) order by t.sort, t.id)
      from public.topics t
      where t.active
    ), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id,
        'topic', q.topic_id,
        'q', q.question,
        'a', to_jsonb(q.answers),
        'c', q.correct,
        'f', nullif(q.fact, ''),
        'img', nullif(q.img, ''),
        'credit', nullif(q.credit, ''),
        'alt', case when cardinality(q.accepted) > 0 then to_jsonb(q.accepted) end,
        'typable', case when not q.typable then false end,
        'since', to_char(coalesce(q.published_at, q.created_at) at time zone 'UTC', 'YYYY-MM-DD')
      ) order by q.topic_id, q.pos, q.id)
      from public.questions q
      join public.topics t on t.id = q.topic_id
      where q.status = 'published' and t.active
    ), '[]'::jsonb),
    -- Mots « كلمة السرّ » : absent (null) tant qu'il n'y a aucun mot → le jeu garde sa liste intégrée
    'kelma', (
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'emoji', c.emoji,
        'words', (select jsonb_agg(w.word order by w.id)
                  from public.kelma_words w where w.category_id = c.id and w.active)
      ) order by c.sort, c.id)
      from public.kelma_categories c
      where c.active
        and exists (select 1 from public.kelma_words w where w.category_id = c.id and w.active)
    )
  ));
end $$;

grant execute on function public.game_catalog(bigint) to anon, authenticated;`;

const rows = (list) => `[\n${list.map((r) => JSON.stringify(r)).join(',\n')}\n]`;

function sql(cats, num) {
  const categories = cats.map((c, i) => ({ id: c.id, name: c.name, emoji: c.emoji, sort: (i + 1) * 10 }));
  const words = cats.flatMap((c) => c.words.map((word) => ({ category_id: c.id, word })));
  return `-- =====================================================================
--  Mise à jour n°${num} — « 🔐 كلمة السرّ » : les mots passent dans la base de données
--  ${categories.length} catégories, ${words.length} mots. Ensuite : page admin → « 🔐 Mots » pour ajouter / supprimer
--  des mots sans redéployer le jeu (les téléphones les reçoivent avec le catalogue).
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/kelma-to-sql.js » depuis js/words.js : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : tables et fonction mises à jour, catégories existantes inchangées ; seuls les mots ABSENTS de
--  la base sont ajoutés (⚠️ un mot supprimé dans l'admin reviendrait : ne relance ce fichier qu'en cas de besoin).
-- =====================================================================
begin;

${SCHEMA}


${CATALOG}


-- ---------------------------------------------------------------------
-- Mots de départ (liste de js/words.js)
-- ---------------------------------------------------------------------
insert into public.kelma_categories (id, name, emoji, sort)
select x.id, x.name, x.emoji, x.sort
from jsonb_to_recordset(${TAG}
${rows(categories)}
${TAG}::jsonb) as x(id text, name text, emoji text, sort integer)
on conflict (id) do nothing;

insert into public.kelma_words (category_id, word)
select x.category_id, x.word
from jsonb_to_recordset(${TAG}
${rows(words)}
${TAG}::jsonb) as x(category_id text, word text)
on conflict do nothing;

commit;

-- Vérification : nombre de mots par catégorie
select c.emoji, c.id, c.name, count(w.id) as mots
from public.kelma_categories c
left join public.kelma_words w on w.category_id = c.id
group by c.emoji, c.id, c.name, c.sort
order by c.sort;
`;
}

function main() {
  const cats = loadWords();
  const problems = checkWords(cats);
  const total = cats.reduce((n, c) => n + c.words.length, 0);
  if (problems.length) {
    console.error(`❌ ${problems.length} problème(s) dans js/words.js :`);
    problems.forEach((p) => console.error(`   - ${p}`));
    process.exit(1);
  }
  console.log(`✅ js/words.js : ${cats.length} catégories, ${total} mots, aucun doublon`);
  cats.forEach((c) => console.log(`   ${c.emoji}  ${c.id.padEnd(10)} ${String(c.words.length).padStart(4)}  ${c.name}`));
  if (process.argv.includes('--check')) return;

  const existing = fs.existsSync(MAJ) ? fs.readdirSync(MAJ) : [];
  const already = existing.find((f) => f.endsWith('-kelma-mots.sql'));
  const num = already ? already.slice(0, 2)
    : String(Math.max(0, ...existing.map((f) => parseInt(f, 10)).filter(Number.isFinite)) + 1).padStart(2, '0');
  const out = path.join(MAJ, `${num}-kelma-mots.sql`);
  const content = sql(cats, num);
  if (content.split(TAG).length !== 5) {
    console.error(`❌ Un mot contient « ${TAG} » : change la constante TAG.`);
    process.exit(1);
  }
  fs.mkdirSync(MAJ, { recursive: true });
  fs.writeFileSync(out, content, 'utf8');
  console.log(`✅ ${path.relative(ROOT, out)} écrit (${(Buffer.byteLength(content) / 1024).toFixed(0)} Ko)`);
}

if (require.main === module) main();

module.exports = { loadWords, checkWords, normWord, SCHEMA, CATALOG };

