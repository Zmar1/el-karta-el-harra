-- =====================================================================
--  Mise à jour n°22 — Motif du retrait : colonne archive_reason
--
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ajoute le champ « Motif du retrait » de la page admin (doublon, réponse douteuse, trop facile,
--  réponse dans la question, autre). Les questions déjà archivées restent sans motif (NULL).
--  Ré-exécutable. À exécuter AVANT d'utiliser la nouvelle page admin.
-- =====================================================================
alter table public.questions add column if not exists archive_reason text
  check (archive_reason in ('doublon', 'reponse-douteuse', 'trop-facile', 'reponse-dans-question', 'autre'));

