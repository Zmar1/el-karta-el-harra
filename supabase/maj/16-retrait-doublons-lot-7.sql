-- =====================================================================
--  Lot 7 : retrait de 26 questions (doublons avec les autres lots / le jeu,
--  questions qui donnent la réponse). Archivage uniquement : rien n'est supprimé.
--  Restaurable depuis la page admin (status = 'published').
--
--  À exécuter dans Supabase : SQL Editor > New query > coller tout le fichier > Run.
--  Ordre : après 15-retrait-lot-7.sql et 13-lot-7-questions.sql (régénéré).
-- =====================================================================
begin;

create temporary table _retrait (topic_id text not null, question text not null) on commit drop;

insert into _retrait (topic_id, question) values
-- doublon lot-6
('cinema-musique', $q$شكون لعب دور «فورست غامب»؟$q$),
-- doublon lot-1
('cinema-musique', $q$شكون أخرج الفيلم التونسي «ريح السد»؟$q$),
-- doublon lot-1
('cinema-musique', $q$شكون أخرج فيلم «الرسالة»؟$q$),
-- doublon du jeu (culture-2)
('culture', $q$شكون كتب «الأمير»؟$q$),
-- doublon lot-1
('culture', $q$شكون كتب «موسم الهجرة إلى الشمال»؟$q$),
-- doublon lot-1
('culture', $q$شكون كتب «الحرب و السلام»؟$q$),
-- doublon lot-1 (même livre)
('culture', $q$شكون كتب رواية «1984»؟$q$),
-- doublon du jeu (culture-16)
('culture', $q$شكون رسم لوحة «ليلة النجوم»؟$q$),
-- quasi-doublon de din-33 (même thème)
('din', $q$شنوّة أوّل سورة نزلت في القرآن؟$q$),
-- doublon du jeu (din-31)
('din', $q$شنوّة أطول سورة في القرآن؟$q$),
-- doublon du jeu (din-5)
('din', $q$قدّاش ركعة في صلاة الصبح؟$q$),
-- doublon du jeu (geographie-8)
('geographie', $q$شنوّة عاصمة كندا؟$q$),
-- doublon du jeu (geographie-0)
('geographie', $q$شنوّة عاصمة أستراليا؟$q$),
-- doublon lot-6
('geographie', $q$شنوّة أكبر دولة في العالم من حيث المساحة؟$q$),
-- doublon lot-6
('sciences', $q$شنوّة وحدة قياس الطاقة في النظام الدولي؟$q$),
-- doublon lot-1
('sciences', $q$شنوّة العالم اللي صاحب نظرية التطوّر بالانتقاء الطبيعي؟$q$),
-- doublon du jeu (sciences-8)
('sciences', $q$شنوّة أكبر عضو في جسم الإنسان؟$q$),
-- doublon lot-6
('sciences', $q$شنوّة الكوكب الأبعد عن الشمس؟$q$),
-- doublon lot-6 (أولمبياد 2016)
('sport', $q$شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2016؟$q$),
-- doublon lot-6 (أولمبياد 2008)
('sport', $q$شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2008؟$q$),
-- doublon lot-6
('sport', $q$شنوّة مدّة الشوط الواحد في كرة القدم الرسمية؟$q$),
-- doublon lot-5 (المكتوب على الجبين)
('amthal', $q$كمّل المثل: «المكتوب…»$q$),
-- doublon lot-6
('amthal', $q$كمّل المثل: «الصبر مفتاح…»$q$),
-- doublon lot-6
('amthal', $q$كمّل المثل: «العلم في الصغر…»$q$),
-- doublon du jeu (alghaz-0)
('alghaz', $q$عندو أسنان و ما يعضّش. شنوّة هو؟$q$),
-- la question donne la réponse (بو سعيد)
('tunisie', $q$شكون اللي يتسمّى عليه سيدي بو سعيد؟$q$);

update public.questions q
set status = 'archived'
from _retrait r
where q.topic_id = r.topic_id
  and q.status <> 'archived'
  and lower(regexp_replace(btrim(q.question), '[«»]', '', 'g'))
      = lower(regexp_replace(btrim(r.question), '[«»]', '', 'g'));

-- Vérification : chaque ligne doit afficher un id et status = 'archived'
-- (id vide = question introuvable en base : texte modifié depuis l'admin)
select r.topic_id, r.question, q.id, q.status
from _retrait r
left join public.questions q
  on q.topic_id = r.topic_id
 and lower(regexp_replace(btrim(q.question), '[«»]', '', 'g'))
     = lower(regexp_replace(btrim(r.question), '[«»]', '', 'g'))
order by r.topic_id, r.question;

commit;
