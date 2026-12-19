-- =====================================================================
--  Mise à jour n°47 — Renommer « للفهايمية » en « إختبر ذكاءك »
--  SQL Editor → New query → coller tout le fichier → Run.
-- =====================================================================
begin;

update public.topics
set name = 'إختبر ذكاءك',
    updated_at = now()
where id = 'fhayma';

commit;

