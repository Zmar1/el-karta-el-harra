-- =====================================================================
--  Mise à jour n°42 — Modération des pseudos (classements publics)
--
--  Les pseudos sont le seul contenu écrit par les joueurs et visible par tous (classements).
--  Apple (règle 1.2) et Google (contenu généré par les utilisateurs) demandent un filtre : un pseudo
--  grossier est désormais refusé (« pseudo_rude » → message « اختار اسم محترم » dans le jeu).
--
--  - Liste de mots dans public.banned_words (modifiable : insert into public.banned_words values ('mot', false);)
--      whole = false → interdit même collé dans un pseudo (mots longs, sans risque de faux positif)
--      whole = true  → interdit seulement comme mot entier (mots courts : « nik » ne bloque pas « Monika »)
--  - Comparaison insensible aux majuscules, voyelles arabes, tatweel, séparateurs (« n.i.k »),
--    et au « leet » (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s).
--  - Pseudos DÉJÀ existants à vérifier (puis bannir dans la page admin si besoin) :
--      select id, pseudo from public.profiles where not public.pseudo_is_clean(pseudo);
--
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

create table if not exists public.banned_words (
  word text primary key check (word = lower(word) and char_length(word) between 2 and 30),
  whole boolean not null default false
);
-- Lecture/écriture réservées à l'admin du projet (SQL Editor) : aucune politique RLS = aucun accès public
alter table public.banned_words enable row level security;
revoke all on public.banned_words from anon, authenticated;

insert into public.banned_words (word, whole) values
  -- français / anglais (mots courts ou contenus dans des prénoms → « true » : Monique, Nazih…)
  ('putain', false), ('salope', false), ('connard', false), ('connasse', false), ('encule', false),
  ('enculé', false), ('niquer', false), ('batard', false), ('bâtard', false), ('merde', false),
  ('fuck', false), ('bitch', false), ('porno', false), ('hitler', false),
  ('nique', true), ('shit', true), ('nazi', true), ('pute', true), ('ntm', true), ('fdp', true), ('pd', true),
  ('nik', true), ('sex', true), ('sexe', true),
  -- derja en lettres latines
  ('zebi', false), ('zeby', false), ('zabour', false), ('kahba', false), ('9a7ba', false), ('qahba', false),
  ('miboun', false), ('mibun', false), ('nayek', false), ('naiek', false), ('zokk', false), ('t7an', false),
  ('zok', true), ('terma', true), ('tahan', true), ('zeb', true),
  -- derja / arabe (« زبي » entier seulement : زبيدة est un prénom)
  ('قحبه', false), ('قحاب', false), ('ميبون', false), ('نياك', false), ('نايك', false), ('شرموطه', false),
  ('كسم', false), ('عاهره', false), ('منيوك', false),
  ('زبي', true), ('زب', true), ('زك', true), ('مبون', true), ('نيك', true), ('منيك', true), ('طحان', true),
  ('ترمه', true)
on conflict (word) do nothing;

create or replace function public.pseudo_is_clean(p_pseudo text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  -- minuscules, sans voyelles arabes (harakat, shadda) ni tatweel, lettres arabes unifiées (أإآ→ا, ى→ي, ة→ه)
  ar text := translate(
    regexp_replace(lower(coalesce(p_pseudo, '')), '[\u064B-\u0652\u0640]', '', 'g'),
    'أإآىة', 'ااايه');
  leet text := translate(ar, '013457@$', 'oieastas');
  v text;
  w public.banned_words;
begin
  foreach v in array array[ar, leet] loop
    for w in select * from public.banned_words loop
      if w.whole then
        if w.word = any (regexp_split_to_array(btrim(v, ' ._-'), '[\s._-]+')) then
          return false;
        end if;
      elsif position(w.word in regexp_replace(v, '[\s._-]+', '', 'g')) > 0 then
        return false;
      end if;
    end loop;
  end loop;
  return true;
end $$;

revoke execute on function public.pseudo_is_clean(text) from public, anon, authenticated;

-- save_profile : identique à la mise à jour n°02, avec le filtre en plus
create or replace function public.save_profile(p_pseudo text, p_avatar text, p_governorate text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_pseudo text := btrim(regexp_replace(coalesce(p_pseudo, ''), '\s+', ' ', 'g'));
  v_avatar text := coalesce(nullif(btrim(coalesce(p_avatar, '')), ''), '🙂');
  v_gov text := nullif(btrim(coalesce(p_governorate, '')), '');
  r public.profiles;
begin
  if uid is null then
    raise exception 'not_signed_in';
  end if;
  if char_length(v_pseudo) not between 2 and 16
     or v_pseudo !~ '^[A-Za-z0-9\u00C0-\u024F\u0600-\u06FF_. -]+$'
     or v_pseudo !~ '[A-Za-z0-9\u00C0-\u024F\u0621-\u064A\u0660-\u0669]' then
    raise exception 'pseudo_invalid';
  end if;
  if not public.pseudo_is_clean(v_pseudo) then
    raise exception 'pseudo_rude';
  end if;
  if char_length(v_avatar) > 8 or v_avatar ~ '[A-Za-z0-9\u0600-\u06FF<>]' then
    raise exception 'avatar_invalid';
  end if;
  if exists (select 1 from public.profiles where lower(pseudo) = lower(v_pseudo) and id <> uid) then
    raise exception 'pseudo_taken';
  end if;

  insert into public.profiles (id, pseudo, avatar, governorate)
  values (uid, v_pseudo, v_avatar, v_gov)
  on conflict (id) do update
    set pseudo = excluded.pseudo, avatar = excluded.avatar, governorate = excluded.governorate
  returning * into r;

  return jsonb_build_object('pseudo', r.pseudo, 'avatar', r.avatar, 'governorate', r.governorate, 'xp', r.xp,
    'banned', r.banned);
exception
  when unique_violation then
    raise exception 'pseudo_taken';
  when check_violation then
    raise exception 'profile_invalid';
end $$;

revoke execute on function public.save_profile(text, text, text) from public, anon;
grant execute on function public.save_profile(text, text, text) to authenticated;

commit;

-- Contrôle : doit renvoyer « false, true »
select public.pseudo_is_clean('Z.e.b.i') as grossier, public.pseudo_is_clean('Monika') as correct;


