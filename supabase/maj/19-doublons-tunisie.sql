-- =====================================================================
--  Mise à jour n°19 — Doublons du thème « tunisie » (7 questions reformulées)
--
--  Les questions « 📍 » gardaient le même texte pour des photos différentes :
--  (76, 89), (77, 90), (87, 88, 93). Aucune question n'est supprimée : les identifiants
--  restent les mêmes (liens « تحدّى صاحبك », réponses acceptées, défi du jour).
--
--  ⚠️ Même texte que js/topics/tunisie.js (et supabase/2-seed.sql régénéré).
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : une ligne n'est modifiée que si elle a encore l'ancien texte.
-- =====================================================================
begin;

update public.questions
set question = '📍 في شنيّة مدينة تلقى جامع عقبة بن نافع هذا؟', updated_at = now()
where id = 'tunisie-76' and question = '📍 في شنيّة مدينة تلقى الجامع هذا؟';

update public.questions
set question = '📍 في شنيّة مدينة تلقى جامع بناه الأندلسيين؟', updated_at = now()
where id = 'tunisie-89' and question = '📍 في شنيّة مدينة تلقى الجامع هذا؟';

update public.questions
set question = '📍 شنوّة إسم الموقع الأثري هذا في ولاية باجة؟', updated_at = now()
where id = 'tunisie-77' and question = '📍 شنوّة إسم الموقع الأثري هذا؟';

update public.questions
set question = '📍 شنوّة إسم الموقع الأثري هذا في ولاية جندوبة؟', updated_at = now()
where id = 'tunisie-90' and question = '📍 شنوّة إسم الموقع الأثري هذا؟';

update public.questions
set question = '📍 شنيّة المدينة الساحلية هاذي في الشمال الغربي؟', updated_at = now()
where id = 'tunisie-87' and question = '📍 شنيّة المدينة هاذي؟';

update public.questions
set question = '📍 شنيّة المدينة هاذي في الجريد؟', updated_at = now()
where id = 'tunisie-88' and question = '📍 شنيّة المدينة هاذي؟';

update public.questions
set question = '📍 شنيّة المدينة اللي فيها هذا الشارع الكبير؟', updated_at = now()
where id = 'tunisie-93' and question = '📍 شنيّة المدينة هاذي؟';

-- Vérification : doit renvoyer 0 ligne (aucun texte identique restant dans le thème)
select lower(btrim(question)) as texte, count(*) as nb
from public.questions
where topic_id = 'tunisie' and status <> 'archived'
group by lower(btrim(question))
having count(*) > 1;

commit;

