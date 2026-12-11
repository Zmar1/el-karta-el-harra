-- =====================================================================
--  Mise à jour n°35 — Relecture des questions : 21 corrigées, 0 retirées (archivées)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/appliquer-relecture.js » : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Chaque question est retrouvée par son thème + son texte d'origine : une question déjà modifiée depuis la page
--  admin n'est pas touchée. Les questions retirées sont ARCHIVÉES (rien n'est effacé). Ré-exécutable.
-- =====================================================================
begin;

create temporary table _relecture on commit drop as
select * from jsonb_to_recordset($relecture$
[
{"n":0,"topic_id":"choufli","old":"شنيّة خدمة جنّات في المواسم الأولى؟","question":"شنيّة خدمة جنّات في المواسم الأولى؟","answers":null,"correct":null,"fact":"تضحك على الحرفاء المساكن باش تلمّ الفلوس، و زيد شحيحة و ما تحبّش تسلّف.","accepted":null,"del":false},
{"n":1,"topic_id":"choufli","old":"شنيّة العلاقة بين سليمان و السبوعي؟","question":"السبوعي شنوّة يجي لسليمان؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":2,"topic_id":"choufli","old":"السبوعي و عزّة جابو توأم: ولد و بنية. شنوّة إسم البنية؟","question":"السبوعي و عزّة جابو توام: ولد و بنية. شنوّة إسم البنية؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":3,"topic_id":"choufli","old":"شكون البنية اللي حبّها السبوعي و عرّس بيها؟","question":"شكون البنية اللي حبّها السبوعي و عرّس بيها؟","answers":null,"correct":null,"fact":"في الموسم الأوّل قعد يحاول يقلّها اللي يحبّها، و ما نجّمش كان في آخر حلقة!","accepted":null,"del":false},
{"n":4,"topic_id":"choufli","old":"شنيّة العلاقة بين عزّة و جنّات؟","question":"عزّة شنوّة تجي لجنّات؟","answers":["بنتها اللي ربّاتها","أختها الصغيرة","بنت أختها"],"correct":0,"fact":null,"accepted":["بنتها","بنت بالتبني","بنتها بالتبنّي","ربّاتها","fille adoptive"],"del":false},
{"n":5,"topic_id":"choufli","old":"شنوّة إسم البنت الكبيرة متاع سليمان و زينب؟","question":"شنوّة إسم البنت الكبيرة متاع سليمان و زينب؟","answers":null,"correct":null,"fact":"قبيحة و راسها صحيح، و تخرج مع الشبّان و بوها ما يحبّش.","accepted":null,"del":false},
{"n":6,"topic_id":"choufli","old":"أماني عندها أخت صغيرة مشاكسة كيفها. شنوّة إسمها؟","question":"أماني عندها أخت صغيرة قبيحة كيفها. شنوّة إسمها؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":7,"topic_id":"choufli","old":"في الموسم الأوّل، فضيلة فرضت على سليمان يخدّم السبوعي في العيادة. في شنيّة خدمة؟","question":"في الموسم الأوّل، فضيلة غصبت سليمان باش يخدّم السبوعي في العيادة. شنيّة الخدمة اللي عطاهالو؟","answers":["سكريتير","محاسب","طبّاخ"],"correct":0,"fact":"و ما حبسش من الغلطات: و منها بدات برشا حكايات تضحّك.","accepted":null,"del":false},
{"n":8,"topic_id":"choufli","old":"السبوعي عطى لقب للسكريتيرة دلندة. شنوّة هو؟","question":"السبوعي ما يعيّطش لدلندة بإسمها. شنوّة يعيّطلها؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":9,"topic_id":"choufli","old":"علاش سليمان جاب معينة للدار؟","question":"علاش سليمان جاب معينة للدار؟","answers":null,"correct":null,"fact":"المعينة هي كلثوم، و هي هدّارة برشا و ما تسكتش.","accepted":null,"del":false},
{"n":10,"topic_id":"choufli","old":"كلثوم ما توقفش تحكي على راجلها و تعيّطلو «سيدي …». شنوّة إسمو؟","question":"كلثوم ما تحبسش تحكي على راجلها و تعيّطلو «سيدي …». شنوّة إسمو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":11,"topic_id":"choufli","old":"فايقة، صاحبة زينب من الصغر، شنوّة لقبها؟","question":"فايقة، صاحبة زينب من الصغر، شنوّة يعيّطولها؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":12,"topic_id":"choufli","old":"الباجي ماتريكس، شنيّة خدمتو في العمارة؟","question":"الباجي ماتريكس، شنيّة خدمتو في العمارة؟","answers":["يصلّح الإلكترونيك","يبيع الخضرة","يحجّم في الحومة"],"correct":0,"fact":"يدخّل روحو في كل شي و يحبّ يعرف أخبار عايلة سليمان و السبوعي الكل.","accepted":null,"del":false},
{"n":13,"topic_id":"choufli","old":"علاش الجيران يتجنّبو يسلّمو على الباجي؟","question":"علاش الجيران ما يحبّوش يسلّمو على الباجي؟","answers":["يحسبوه يجيب الشوم","ديما يطلب يتسلّف","ما يسكتش"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":14,"topic_id":"choufli","old":"فريد، صاحب السبوعي من الصغر اللي يخدم عند الباجي، شنوّة لقبو؟","question":"فريد، صاحب السبوعي من الصغر اللي يخدم عند الباجي، شنوّة يعيّطولو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":15,"topic_id":"choufli","old":"كي طردو الباجي من الحانوت، شنيّة الخدمة اللي عطاتها جنّات لفوشيكة؟","question":"كي طردو الباجي من الحانوت، شنيّة الخدمة اللي عطاتها جنّات لفوشيكة؟","answers":["حارس العمارة","سكريتير","شيفور"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":16,"topic_id":"choufli","old":"الصادق، المتقاعد اللي يسكن في العمارة، علاش ديما متخاصم مع جنّات؟","question":"الصادق، المتقاعد اللي يسكن في العمارة، علاش ديما متنقّر مع جنّات؟","answers":["على تصليح العمارة","على الكراء","على بلاصة الكرهبة"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":17,"topic_id":"choufli","old":"الدكتور بن عمر، أستاذ سليمان القديم، يترأس جمعية. شنوّة إسمها؟","question":"الدكتور بن عمر، أستاذ سليمان القديم، هو رئيس جمعية. شنوّة إسمها؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":18,"topic_id":"choufli","old":"في عام الباكالوريا، أماني حاولت تشدّ الأوّل في القسم. شنوّة إسمو؟","question":"في عام الباكالوريا، أماني حاولت تطيّح الأوّل في القسم في حبّها. شنوّة إسمو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":19,"topic_id":"choufli","old":"في الموسم السادس، السبوعي اشتهر بفضل إشهار. شنوّة كان دورو فيه؟","question":"في الموسم السادس، السبوعي ولّى مشهور على خاطر إشهار. شنوّة كان دورو فيه؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":20,"topic_id":"choufli","old":"في الموسم السادس، أماني لقات خطيب. شكونو؟","question":"في الموسم السادس، أماني لقات خطيب. شكونو؟","answers":["واحد يخدم معاها","جارها في العمارة","ولد خالتها"],"correct":0,"fact":null,"accepted":null,"del":false}
]
$relecture$::jsonb) as x(n integer, topic_id text, old text, question text, answers jsonb, correct smallint, fact text,
                    accepted jsonb, del boolean, reason text);

-- 1. Questions retirées : archivées, avec leur motif
update public.questions q
set status = 'archived', archive_reason = r.reason
from _relecture r
where r.del and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

-- 2. Si la version corrigée existe déjà (lot ré-importé après correction), l'ancienne version est archivée
update public.questions q
set status = 'archived'
from _relecture r
where not r.del and r.question <> r.old
  and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived'
  and exists (select 1 from public.questions q2
              where q2.topic_id = r.topic_id and btrim(q2.question) = btrim(r.question));

-- 3. Corrections
update public.questions q
set question = r.question,
    answers  = case when r.answers is null then q.answers else array(select e.v from jsonb_array_elements_text(r.answers) with ordinality as e(v, n) order by e.n) end,
    correct  = coalesce(r.correct, q.correct),
    fact     = case when r.fact is null then q.fact else nullif(r.fact, '') end,
    accepted = case when r.accepted is null then q.accepted else array(select e.v from jsonb_array_elements_text(r.accepted) with ordinality as e(v, n) order by e.n) end
from _relecture r
where not r.del and q.topic_id = r.topic_id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

commit;

-- Vérification : nombre de questions publiées par thème
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id and q.status = 'published'
group by t.id, t.name, t.sort
order by t.sort;
