-- =====================================================================
--  Mise à jour n°20 — Relecture des questions : 47 corrigées, 0 retirées (archivées)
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
{"n":0,"topic_id":"alghaz","old":"بو منير عندو 4 صغار: نونو، نانا و نيني. شكون الرابع؟","question":"شنوّة اللي يكبر بالحطب و يموت بالماء؟","answers":["النار","الدخّان","الرمل"],"correct":0,"fact":null,"accepted":[],"del":false},
{"n":1,"topic_id":"alghaz","old":"كان فتّ الثاني في سباق، في أنا مرتبة تولّي؟","question":"في سباق كنت الثالث، فتّ اللي قدّامك، في أنا مرتبة تولّي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":2,"topic_id":"alghaz","old":"تنجّم تشدّها بيدّك اليمين، و ما تنجّمش تشدّها بيدّك اليسار. شنيّة هي؟","question":"تنجّم تشدّها بيدّك اليمين، و ما تنجّمش تشدّها بالأخرى. شنيّة هي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":3,"topic_id":"alghaz","old":"عندك 10 حوتات في الأكواريوم، 3 غرقو. قدّاش يقعدو؟","question":"يمشي معاك و ما تنجّمش تمسكو. شنوّة هو؟","answers":["الصورة","الصدى","الظلّ"],"correct":2,"fact":null,"accepted":[],"del":false},
{"n":4,"topic_id":"alghaz","old":"الطبيب عطاك 3 حبّات دواء، و قالّك خوذ حبّة كل نصف ساعة. قدّاش يلزمك باش تكمّلهم؟","question":"الطبيب عطاك 3 حبّات دواء، و قالّك خوذ حبّة كل 30 دقيقة. قدّاش من الوقت يلزمك باش تكمّلهم؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":5,"topic_id":"alghaz","old":"3 بيوت: الأولى فيها نار شاعلة، الثانية فيها غاز قتّال، و الثالثة فيها سبوعة ما كلاوش عندهم 3 شهور. شنيّة البيت اللي تنجّم تدخلها بلا خوف؟","question":"تلاتة بيوت: الأولى فيها نار شاعلة، الثانية فيها غاز قتّال، و اللي تلقاها بعدهم فيها سبوعة ما كلاوش عندهم تلاتة شهور. شنيّة البيت اللي تنجّم تدخلها بلا خوف؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":6,"topic_id":"alghaz","old":"5 شمعات شاعلين، جا طفل و طفّى زوز منهم. بعد ساعات، قدّاش من شمعة تقعد؟","question":"بيت بلا باب و لا شبّاك، و لو تكسّرو يطلع منو شي حي. شنوّة هو؟","answers":["البيضة","الجوزة","الخبزة"],"correct":0,"fact":"الفرخ يطلع بعد حوالي 21 يوم من الحضانة.","accepted":[],"del":false},
{"n":7,"topic_id":"cinema-musique","old":"شكون اللي يسمّيوه «ملك البوب»؟","question":"شكون المغنّي الأمريكي اللي غنّى «Billie Jean» و «Beat It»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":8,"topic_id":"cinema-musique","old":"شكون المطربة اللبنانية اللي يسمّيوها «جارة القمر»؟","question":"شكون المطربة اللبنانية اللي غنّات «زهرة المدائن»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":9,"topic_id":"cinema-musique","old":"شكون المطرب اللي يسمّيوه «العندليب الأسمر»؟","question":"شكون المطرب المصري اللي غنّى «صافيني مرّة»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":10,"topic_id":"cinema-musique","old":"شكون الممثّل المصري اللي يسمّيوه «الزعيم»؟","question":"شكون الممثّل المصري اللي عمل فيلم «الإرهاب و الكباب»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":11,"topic_id":"cinema-musique","old":"شكون الفنّان الجزائري اللي يسمّيوه «ملك الراي»؟","question":"شكون الفنّان الجزائري اللي غنّى «ديدي»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":12,"topic_id":"cinema-musique","old":"في «توم و جيري»، شكون اللي ديما يهرب من توم؟","question":"في كرطون شهير، شكون الفار اللي ديما يهرب من القطّ توم؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":13,"topic_id":"cinema-musique","old":"شكون اللي يسمّيوه «ملك الروك أند رول»؟","question":"شكون المغنّي اللي غنّى «Hound Dog» و «Heartbreak Hotel»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":14,"topic_id":"cinema-musique","old":"شنيّة الآلة اللي يسمّيوها «سلطان الآلات» في الموسيقى العربية؟","question":"شنيّة الآلة الوترية الشرقية اللي ظهرها بيضوي و ما فيهاش فرتات؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":15,"topic_id":"cinema-musique","old":"شكون الممثّلة المصرية اللي يسمّيوها «سيّدة الشاشة العربية»؟","question":"شكون الممثّلة المصرية اللي لعبت دور «دعاء الكروان»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":16,"topic_id":"cinema-musique","old":"شكون الممثّلة اللي يسمّيوها «سندريلا الشاشة العربية»؟","question":"شكون الممثّلة المصرية اللي عملت فيلم «خلّي بالك من زوزو»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":17,"topic_id":"cinema-musique","old":"شكون الممثّل الهندي اللي يسمّيوه «الملك خان»؟","question":"شكون الممثّل الهندي اللي لعب دور «ديفداس» في فيلم 2002؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":18,"topic_id":"culture","old":"شنيّة اللغة اللي فيها كلمة «Ciao»؟","question":"شنيّة اللغة اللي تحكيها الناس في فلورنسا و البندقية؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":19,"topic_id":"din","old":"شنيّة الصلاة اللي تتصلّى في الجامع نهار الجمعة في بلاصة الظهر؟","question":"شنيّة الصلاة اللي تتصلّى بدل الظهر في الجامع كل أسبوع؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":20,"topic_id":"din","old":"شكون النبي اللي يسمّيوه «كليم الله»؟","question":"شكون النبي اللي فرعون و جيشو غرقو قدّامو في البحر؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":21,"topic_id":"din","old":"شكون الصحابي اللي يلقّبوه «الفاروق»؟","question":"شكون ثاني الخلفاء الراشدين؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":22,"topic_id":"din","old":"علاش يلقّبو عثمان بن عفّان «ذو النورين»؟","question":"شكون الصحابي اللي تزوّج زوز من بنات النبي ﷺ؟","answers":["عثمان بن عفّان","علي بن أبي طالب","أبو بكر الصدّيق"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":23,"topic_id":"din","old":"في شنيّة معركة استشهد جعفر بن أبي طالب، اللي يلقّبوه «ذو الجناحين»؟","question":"في شنيّة معركة استشهد جعفر بن أبي طالب؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":24,"topic_id":"din","old":"قدّاش من مرّة تذكرت كلمة «رمضان» في القرآن؟","question":"شحال يجي لفظ «رمضان» في القرآن؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":25,"topic_id":"din","old":"شكون الصحابي اللي يلقّبوه «حبر الأمّة» و «ترجمان القرآن»؟","question":"شكون الصحابي اللي دعا ليه النبي ﷺ بالفقه في الدين؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":26,"topic_id":"din","old":"شكون النبي اللي يلقّبوه «خليل الله»؟","question":"شكون النبي اللي كسّر الأصنام في قومو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":27,"topic_id":"din","old":"شكون الصحابي اللي يلقّبوه «صاحب سرّ رسول الله ﷺ» و يعرف أسماء المنافقين؟","question":"شكون الصحابي اللي أعطاه النبي ﷺ أسماء المنافقين؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":28,"topic_id":"din","old":"شنوّة المسجد اللي يتسمّى «أولى القبلتين»؟","question":"شنوّة المسجد اللي كان القبلة الأولى للمسلمين قبل الكعبة؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":29,"topic_id":"geographie","old":"شنيّة البلاد اللي يسمّيوها «بلاد الشمس المشرقة»؟","question":"شنيّة البلاد الآسيوية اللي عاصمتها طوكيو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":30,"topic_id":"geographie","old":"شنيّة البلاد اللي يسمّيوها «بلاد الألف بحيرة»؟","question":"شنيّة البلاد الأوروبية اللي عاصمتها هلسنكي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":31,"topic_id":"sciences","old":"شنوّة الكوكب اللي يسمّيوه «الكوكب الأحمر»؟","question":"شنوّة الكوكب الرابع في ترتيب الكواكب من الشمس؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":32,"topic_id":"sciences","old":"شكون العالم العربي اللي يسمّيوه «أبو علم البصريات»؟","question":"شكون العالم العربي اللي كتب «كتاب المناظر»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":33,"topic_id":"sciences","old":"شكون الطبيب الأندلسي اللي يسمّيوه «أبو الجراحة»؟","question":"شكون الطبيب الأندلسي اللي كتب «التصريف لمن عجز عن التأليف»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":34,"topic_id":"sport","old":"شنوّة الفريق الإسباني اللي يسمّيوه «الملكي»؟","question":"شنوّة الفريق الإسباني اللي ملعبو «سانتياغو برنابيو»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":35,"topic_id":"sport","old":"في شنيّة لعبة نقولو «كش مات»؟","question":"في شنيّة لعبة فيها «الفيل» و «الفرس» و «الوزير»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":36,"topic_id":"sport","old":"شنيّة الفريق اللي يلقّبوه «الشياطين الحمر»؟","question":"شنيّة الفريق الإنجليزي اللي ملعبو «أولد ترافورد»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":37,"topic_id":"sport","old":"شنيّة الفريق اللي يلقّبوه «البلوغرانا»؟","question":"شنيّة الفريق الإسباني اللي ملعبو «كامب نو»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":38,"topic_id":"tunisie","old":"شنيّة المدينة اللي يسمّيوها «باب الصحراء» و فيها مهرجان الصحراء الدولي؟","question":"شنيّة المدينة الجنوبية اللي فيها مهرجان الصحراء الدولي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":39,"topic_id":"tunisie","old":"شنيّة المدينة اللي يسمّيوها «جوهرة الساحل»؟","question":"شنيّة المدينة الساحلية اللي فيها مدينة عتيقة مصنّفة في اليونسكو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":40,"topic_id":"tunisie","old":"📍 في شنيّة مدينة تلقى جامع عقبة بن نافع هذا؟","question":"📍 في شنيّة مدينة تلقى الجامع هذا؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":41,"topic_id":"tunisie","old":"📍 شنوّة إسم الموقع الأثري هذا في ولاية باجة؟","question":"📍 شنوّة إسم الموقع الأثري هذا؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":42,"topic_id":"tunisie","old":"📍 شنيّة المدينة الساحلية هاذي في الشمال الغربي؟","question":"📍 شنيّة المدينة الساحلية هاذي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":43,"topic_id":"tunisie","old":"📍 شنيّة المدينة هاذي في الجريد؟","question":"📍 شنيّة المدينة اللي تبان في الصورة؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":44,"topic_id":"tunisie","old":"📍 شنوّة إسم الموقع الأثري هذا في ولاية جندوبة؟","question":"📍 شنوّة إسم الموقع الأثري اللي في الصورة؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":45,"topic_id":"tunisie","old":"القيروان يسمّيوها «رابعة الثلاث». شنيّة المدن الثلاثة اللي قبلها؟","question":"شنيّة المدن الثلاثة المقدّسة عند المسلمين؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":46,"topic_id":"tunisie","old":"شنوّة المدينة اللي فيها واحة قريبة من البحر و تطلّ على خليج قابس؟","question":"شنوّة المدينة الساحلية اللي فيها واحة مشهورة قريبة من البحر؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false}
]
$relecture$::jsonb) as x(n integer, topic_id text, old text, question text, answers jsonb, correct smallint, fact text,
                    accepted jsonb, del boolean);

-- 1. Questions retirées : archivées
update public.questions q
set status = 'archived'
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
