-- =====================================================================
--  Mise à jour n°25 — Motif « doublon » attribué automatiquement aux archivées sans motif
--
--  Règle (sûre) : une archivée sans motif est un DOUBLON si une autre question du même thème,
--  encore dans le jeu (publiée ou brouillon), a le même texte ET la même bonne réponse
--  (comparaison sans accents, voyelles, hamza, ة/ه, ى/ي, ponctuation, majuscules).
--  Les autres restent sans motif : ce sont des cas à relire (réponse différente, question
--  reformulée…). Le script ne supprime et n'archive rien de nouveau.
--
--  À exécuter après 22 (colonne archive_reason). SQL Editor → New query → coller → Run.
--  Ré-exécutable.
-- =====================================================================
begin;

-- Textes normalisés de toutes les questions (texte + bonne réponse)
create temporary table _n on commit drop as
select q.id, q.topic_id, q.status, q.archive_reason,
  lower(regexp_replace(
    translate(btrim(q.question),
      chr(1570) || chr(1571) || chr(1573) || chr(1649) || chr(1577) || chr(1609),
      chr(1575) || chr(1575) || chr(1575) || chr(1575) || chr(1607) || chr(1610)),
    '[' || chr(1600) || chr(1611) || '-' || chr(1631) || chr(1648) || chr(171) || chr(187) || chr(1567) || '"?!.,:;()-]',
    '', 'g')) as qn,
  lower(regexp_replace(
    translate(btrim(coalesce(q.answers[q.correct + 1], '')),
      chr(1570) || chr(1571) || chr(1573) || chr(1649) || chr(1577) || chr(1609),
      chr(1575) || chr(1575) || chr(1575) || chr(1575) || chr(1607) || chr(1610)),
    '[' || chr(1600) || chr(1611) || '-' || chr(1631) || chr(1648) || chr(171) || chr(187) || chr(1567) || '"?!.,:;()-]',
    '', 'g')) as an
from public.questions q;

-- Doublon certain : même thème, même texte, même bonne réponse qu'une question encore en jeu
update public.questions q
set archive_reason = 'doublon'
from _n a
where q.id = a.id
  and q.status = 'archived'
  and q.archive_reason is null
  and exists (
    select 1 from _n b
    where b.topic_id = a.topic_id
      and b.id <> a.id
      and b.status <> 'archived'
      and b.qn = a.qn
      and b.an = a.an
  );

-- Vérification 1 : répartition des archivées par motif
select coalesce(archive_reason, 'sans motif') as motif, count(*) as archivees
from public.questions
where status = 'archived'
group by 1
order by 2 desc;

-- Vérification 2 : ce qui reste sans motif, par thème.
-- « même texte en jeu » = même question encore en jeu avec une AUTRE bonne réponse : à corriger ou à retirer ?
select a.topic_id,
  count(*) as sans_motif,
  count(*) filter (where exists (
    select 1 from _n b
    where b.topic_id = a.topic_id and b.id <> a.id and b.status <> 'archived' and b.qn = a.qn
  )) as meme_texte_en_jeu
from _n a
join public.questions q on q.id = a.id
where q.status = 'archived' and q.archive_reason is null
group by a.topic_id
order by sans_motif desc;

commit;

