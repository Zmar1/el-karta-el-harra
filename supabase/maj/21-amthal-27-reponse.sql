-- =====================================================================
--  Mise à jour n°21 — Proverbe « كمّل المثل : اللي في القلب… » (amthal-27)
--
--  La bonne réponse « في القلب » était déjà dans la question (le début et la fin
--  du proverbe se répétaient). Nouvelle bonne réponse : « في العين يبان ».
--  Le thème « amthal » est généré par code : cette mise à jour est écrite à la main.
--
--  ⚠️ Même texte que js/topics/amthal.js (et supabase/2-seed.sql régénéré).
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : une ligne n'est modifiée que si elle a encore l'ancien texte.
-- =====================================================================
begin;

update public.questions
set answers    = array['في العين يبان', 'يتنسى', 'يتبدّل'],
    correct    = 0,
    fact       = 'معناه: المشاعر الصادقة تبان في العين و في تصرّفات الإنسان، حتّى كان ما يتقالش بالكلام.',
    updated_at = now()
where id = 'amthal-27' and question = 'كمّل المثل: «اللي في القلب…»';

-- Vérification : doit renvoyer 1 ligne
select id, question, answers, correct from public.questions where id = 'amthal-27';

commit;

