-- =====================================================================
--  Mise à jour n°41 — « كمّل المثل » sans « شنوّة معنى المثل » + nouvel ordre des thèmes
--
--  1. Retire du jeu les questions où il faut deviner le SENS d'un proverbe (« شنوّة معنى المثل: … »).
--     Elles sont archivées (rien n'est supprimé) : le thème ne garde que « كمّل المثل ».
--  2. Ordre des tuiles sur l'accueil : دين en premier, puis تونس, puis رياضة en grand (à la place de كمّل المثل),
--     كمّل المثل passe à l'ancienne place de رياضة. (« 🦉 للفهايمية » est affiché par le jeu juste sous « 🔐 كلمة السرّ ».)
--
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

-- 1. « شنوّة معنى المثل » → archivées
update public.questions
set status = 'archived', archive_reason = 'autre', updated_at = now()
where topic_id = 'amthal'
  and status <> 'archived'
  and question like '%معنى المثل%';

-- 2. Ordre et thèmes « en avant » (featured = grande tuile en haut de la grille)
update public.topics t
set sort = x.sort, featured = x.featured, updated_at = now()
from (values
  ('din',            10, true),
  ('tunisie',        20, true),
  ('sport',          30, true),
  ('culture',        40, false),
  ('geographie',     50, false),
  ('sciences',       60, false),
  ('cinema-musique', 70, false),
  ('amthal',         80, false),
  ('choufli',        90, false),
  ('alghaz',        100, false),
  ('amoureux',      110, false),
  ('fhayma',        120, false)
) as x(id, sort, featured)
where t.id = x.id;

commit;

-- Vérifications
select id, name, sort, featured, active from public.topics order by sort, id;

select status, count(*) as questions
from public.questions
where topic_id = 'amthal'
group by status;

select id, question from public.questions
where topic_id = 'amthal' and status = 'published' and question not like 'كمّل المثل%';

