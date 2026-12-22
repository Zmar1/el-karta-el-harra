-- =====================================================================
--  Mise à jour n°51 — Retrait des rubans « جديد ✨ » des thèmes
--
--  Le jeu n'est pas encore publié : rien n'est « nouveau » pour les joueurs. On retire les rubans des tuiles
--  (ديني, شوفلي حل, إختبر ذكاءك…). La version du catalogue augmente toute seule (trigger topics_bump) :
--  les téléphones reçoivent les thèmes sans ruban à leur prochaine connexion.
--  Pour remettre un ruban plus tard : page admin → 🗂️ Thèmes → « Ruban (optionnel) ».
--
--  ⚠️ Ne pas ré-exécuter ensuite 34-theme-choufli.sql, 39-theme-fhayma.sql ou 46-fhayma-32-45.sql :
--     ils remettraient le ruban (relancer alors ce fichier).
--
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
update public.topics
   set ribbon = null
 where ribbon is not null;

