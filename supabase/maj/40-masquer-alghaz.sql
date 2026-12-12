-- =====================================================================
--  Mise à jour n°40 — Masquer (pour l'instant) le thème « ألغاز » (alghaz)
--  Les questions restent dans la base : rien n'est supprimé.
--  Pour le réafficher : page admin → 🎨 Thèmes → ألغاز → cocher « actif » (ou active = true ci-dessous).
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
update public.topics set active = false where id = 'alghaz';

-- Vérification
select id, name, active from public.topics where id = 'alghaz';

