-- =====================================================================
--  Export de TOUTES les questions (publiées, brouillons ET archivées) pour l'anti-doublons des nouveaux lots
--
--  SQL Editor → New query → coller → Run → cliquer sur la cellule du résultat → copier tout son contenu
--  → coller dans le fichier contenu/base-complete.json (ce fichier n'est jamais envoyé sur GitHub).
--  Lecture seule : rien n'est modifié. À refaire avant chaque nouveau lot.
-- =====================================================================
select json_agg(json_build_object(
         'id', id, 'topic_id', topic_id, 'question', question, 'answers', answers, 'correct', correct,
         'fact', fact, 'status', status, 'archive_reason', archive_reason
       ) order by topic_id, pos) as questions
from public.questions;

