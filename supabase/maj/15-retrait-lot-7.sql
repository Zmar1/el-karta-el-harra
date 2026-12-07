-- =====================================================================
--  Mise à jour n°15 — Retrait de 59 questions du lot 7 (doublons et questions trop faciles) : ARCHIVÉES
--
--  ⚠️ Fichier écrit à la main (liste tirée de contenu/lot-7/ avant nettoyage).
--  SQL Editor → New query → coller tout le fichier → Run.
--  Chaque question est retrouvée par son thème + son texte (sans guillemets « »). Rien n'est effacé :
--  pour la remettre dans le jeu, remettre status = 'published' dans la page admin.
--  Ré-exécutable. Ensuite, ré-exécuter 13-lot-7-questions.sql pour ajouter les nouvelles questions du lot 7.
-- =====================================================================
begin;

create temporary table _retrait on commit drop as
select * from (values
  ('alghaz', 'يمشي و ما يتحرّكش من بلاصتو. شنوّة هو؟'),
  ('alghaz', 'نكتب بيه و ما نعرفش نقرا. شنوّة هو؟'),
  ('amthal', 'كمّل المثل: إذا كان الكلام من فضّة، فـ…'),
  ('tunisie', 'شنوّة اليوم اللي يحتفلو فيه بعيد الاستقلال في تونس؟'),
  ('tunisie', 'شنوّة العملة الرسمية لتونس؟'),
  ('tunisie', 'شكون القائد القرطاجي اللي عدّى جبال الألب بالفيلة؟'),
  ('tunisie', 'شكون اللي هزم حنبعل في معركة زاما سنة 202 قبل الميلاد؟'),
  ('tunisie', 'شنوّة المدينة الشمالية اللي قريبة من بحيرة إشكل؟'),
  ('tunisie', 'شنوّة الخليج اللي تطلّ عليه قابس؟'),
  ('tunisie', 'شكون مؤسّس الحزب الحر الدستوري التونسي سنة 1920؟'),
  ('tunisie', 'شنوّة اللون الغالب على علم تونس؟'),
  ('tunisie', 'شنوّة السنة اللي تأسّس فيها الحزب الدستوري الجديد؟'),
  ('tunisie', 'شنوّة المدينة اللي فيها جامع عقبة الكبير؟'),
  ('tunisie', 'شنوّة البحر اللي يطلّ عليه الساحل التونسي؟'),
  ('din', 'شنوّة الشهر اللي يصوم فيه المسلمين؟'),
  ('din', 'شنوّة القبلة اللي يصلّي ليها المسلمين؟'),
  ('din', 'شنوّة الكتاب اللي نزل على داوود عليه السلام؟'),
  ('din', 'شنوّة الكتاب اللي نزل على عيسى عليه السلام؟'),
  ('din', 'شكون النبي اللي عاش 950 سنة في دعوة قومه؟'),
  ('din', 'شنوّة اللغة اللي نزل بيها القرآن؟'),
  ('din', 'شكون كان يتعبّد في غار حراء قبل ما ينزل عليه الوحي؟'),
  ('sciences', 'شنوّة الغاز اللي تحتاجو النباتات باش تعمل التمثيل الضوئي؟'),
  ('sciences', 'شنوّة العنصر اللي رمزو O؟'),
  ('sciences', 'شنوّة العنصر اللي رمزو H؟'),
  ('sciences', 'شنوّة العنصر اللي رمزو He؟'),
  ('sciences', 'شنوّة الكوكب اللي يسمّى «الكوكب الأحمر»؟'),
  ('sciences', 'شنوّة أقرب نجم للأرض؟'),
  ('sciences', 'شنوّة القمر الطبيعي الوحيد للأرض؟'),
  ('sciences', 'شنوّة العضو اللي يضخّ الدم في جسم الإنسان؟'),
  ('sciences', 'شنوّة العالم اللي اكتشف قانون الجاذبية؟'),
  ('sciences', 'شنوّة السائل اللي يتجمّد في درجة صفر مئوي؟'),
  ('sport', 'شنوّة البلاد اللي ربحت كأس العالم سنة 2014؟'),
  ('sport', 'شنوّة المدينة اللي تحتضن ألعاب الأولمبياد الصيفية سنة 2021؟'),
  ('sport', 'شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2012؟'),
  ('sport', 'شنوّة الرياضة اللي تلعب بالمضرب على طاولة صغيرة و تعرف بـ«بينغ بونغ»؟'),
  ('sport', 'شنوّة المنتخب اللي ربح كأس إفريقيا للأمم سنة 2021؟'),
  ('sport', 'شنوّة البلاد اللي ربحت كأس العالم سنة 2006؟'),
  ('sport', 'شنوّة البلاد اللي ربحت كأس العالم سنة 1994؟'),
  ('sport', 'شنوّة البلاد اللي ربحت كأس العالم سنة 2018؟'),
  ('culture', 'شكون كتب «ثلاثية القاهرة» و «زقاق المدق»؟'),
  ('culture', 'شكون صمّم برج إيفل في باريس؟'),
  ('culture', 'شنوّة الحضارة اللي بنت الأهرامات في الجيزة؟'),
  ('culture', 'شكون رسم «الموناليزا»؟'),
  ('culture', 'شنوّة الحضارة اللي بنت البتراء؟'),
  ('cinema-musique', 'شكون لعب دور «جاك» في فيلم «تيتانيك»؟'),
  ('cinema-musique', 'شكون لحّن أغنية «الأطلال» لأم كلثوم؟'),
  ('cinema-musique', 'شكون أخرج فيلم «باب الحديد»؟'),
  ('cinema-musique', 'شكون غنّى «إنت عمري»؟'),
  ('cinema-musique', 'شكون غنّى أغنية «ثريلر» الشهيرة في الثمانينات؟'),
  ('geographie', 'شنوّة البحر اللي بين إيطاليا و تونس؟'),
  ('geographie', 'شنوّة المضيق اللي يربط البحر المتوسّط بالبحر الأحمر؟'),
  ('geographie', 'شنوّة عاصمة إيطاليا؟'),
  ('geographie', 'شنوّة عاصمة اليابان؟'),
  ('geographie', 'شنوّة عاصمة مصر؟'),
  ('geographie', 'شنوّة عاصمة ألمانيا؟'),
  ('geographie', 'شنوّة أكبر دولة في إفريقيا من حيث المساحة اليوم؟'),
  ('geographie', 'شنوّة أعلى جبل في أوروبا؟'),
  ('geographie', 'شنوّة النهر اللي تمرّ منو القاهرة؟'),
  ('geographie', 'شنوّة الدولة اللي فيها أهرامات الجيزة؟')
) as x(topic_id, question);

-- Archivage (status = 'archived') : la question sort du jeu, mais reste en base
update public.questions q
set status = 'archived'
from _retrait r
where q.topic_id = r.topic_id
  and q.status <> 'archived'
  and lower(regexp_replace(btrim(q.question), '[«»]', '', 'g'))
      = lower(regexp_replace(btrim(r.question), '[«»]', '', 'g'));

-- Vérification : questions retirées trouvées et archivées (0 = déjà absentes de la base)
select q.topic_id, count(*) as archivees
from public.questions q
join _retrait r on r.topic_id = q.topic_id
  and lower(regexp_replace(btrim(q.question), '[«»]', '', 'g'))
      = lower(regexp_replace(btrim(r.question), '[«»]', '', 'g'))
where q.status = 'archived'
group by q.topic_id
order by q.topic_id;

commit;

