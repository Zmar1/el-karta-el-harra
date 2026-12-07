-- =====================================================================
--  Mise à jour n°24 — Motif des questions archivées existantes
--
--  Renseigne archive_reason pour les archivages dont le motif est connu
--  (lot 7 : liste de 16-retrait-doublons-lot-7.sql, avec son motif par ligne).
--  Les autres archivages (15, 07, 09, 10, 14, 17, 20 et la liste alghaz de 23) n'ont
--  pas de motif enregistré : ils restent sans motif, à compléter depuis la page admin
--  (filtre « Motif : sans motif »). Rien n'est modifié ni effacé.
--
--  À exécuter après 22-motif-retrait.sql et 23-motif-doublons-alghaz.sql.
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

create temporary table _motifs (topic_id text not null, question text not null, reason text not null) on commit drop;

insert into _motifs (topic_id, question, reason) values
('cinema-musique', $q$شكون لعب دور «فورست غامب»؟$q$, 'doublon'),
('cinema-musique', $q$شكون أخرج الفيلم التونسي «ريح السد»؟$q$, 'doublon'),
('cinema-musique', $q$شكون أخرج فيلم «الرسالة»؟$q$, 'doublon'),
('culture', $q$شكون كتب «الأمير»؟$q$, 'doublon'),
('culture', $q$شكون كتب «موسم الهجرة إلى الشمال»؟$q$, 'doublon'),
('culture', $q$شكون كتب «الحرب و السلام»؟$q$, 'doublon'),
('culture', $q$شكون كتب رواية «1984»؟$q$, 'doublon'),
('culture', $q$شكون رسم لوحة «ليلة النجوم»؟$q$, 'doublon'),
('din', $q$شنوّة أوّل سورة نزلت في القرآن؟$q$, 'doublon'),
('din', $q$شنوّة أطول سورة في القرآن؟$q$, 'doublon'),
('din', $q$قدّاش ركعة في صلاة الصبح؟$q$, 'doublon'),
('geographie', $q$شنوّة عاصمة كندا؟$q$, 'doublon'),
('geographie', $q$شنوّة عاصمة أستراليا؟$q$, 'doublon'),
('geographie', $q$شنوّة أكبر دولة في العالم من حيث المساحة؟$q$, 'doublon'),
('sciences', $q$شنوّة وحدة قياس الطاقة في النظام الدولي؟$q$, 'doublon'),
('sciences', $q$شنوّة العالم اللي صاحب نظرية التطوّر بالانتقاء الطبيعي؟$q$, 'doublon'),
('sciences', $q$شنوّة أكبر عضو في جسم الإنسان؟$q$, 'doublon'),
('sciences', $q$شنوّة الكوكب الأبعد عن الشمس؟$q$, 'doublon'),
('sport', $q$شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2016؟$q$, 'doublon'),
('sport', $q$شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2008؟$q$, 'doublon'),
('sport', $q$شنوّة مدّة الشوط الواحد في كرة القدم الرسمية؟$q$, 'doublon'),
('amthal', $q$كمّل المثل: «المكتوب…»$q$, 'doublon'),
('amthal', $q$كمّل المثل: «الصبر مفتاح…»$q$, 'doublon'),
('amthal', $q$كمّل المثل: «العلم في الصغر…»$q$, 'doublon'),
('alghaz', $q$عندو أسنان و ما يعضّش. شنوّة هو؟$q$, 'doublon'),
('tunisie', $q$شكون اللي يتسمّى عليه سيدي بو سعيد؟$q$, 'reponse-dans-question');

-- Motif renseigné uniquement pour les questions archivées sans motif (ne remplace pas un motif déjà saisi)
update public.questions q
set archive_reason = m.reason
from _motifs m
where q.topic_id = m.topic_id
  and q.status = 'archived'
  and q.archive_reason is null
  and lower(regexp_replace(btrim(q.question), '[«»]', '', 'g'))
      = lower(regexp_replace(btrim(m.question), '[«»]', '', 'g'));

-- Vérification : répartition des archivées par motif (« sans motif » = à compléter dans l'admin)
select coalesce(archive_reason, 'sans motif') as motif, count(*) as archivees
from public.questions
where status = 'archived'
group by 1
order by 2 desc;

commit;


