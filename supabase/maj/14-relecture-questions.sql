-- =====================================================================
--  Mise à jour n°14 — Relecture des questions : 29 corrigées, 0 retirées (archivées)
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
{"n":0,"topic_id":"cinema-musique","old":"شكون أخرج فيلم «العرّاب» (The Godfather)؟","question":"شكون أخرج فيلم «العرّاب»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":1,"topic_id":"cinema-musique","old":"شكون أخرج الفيلم العالمي الشهير «إي.تي. المخلوق الفضائي» (E.T.) في 1982؟","question":"شكون أخرج الفيلم العالمي الشهير «إي.تي. المخلوق الفضائي» في 1982؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":2,"topic_id":"cinema-musique","old":"شكون أخرج الفيلم العالمي «غلادياتور» (Gladiator) في 2000؟","question":"شكون أخرج الفيلم العالمي «غلادياتور» في 2000؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":3,"topic_id":"cinema-musique","old":"شكون المخرج العالمي اللي عمل فيلم «تاكسي درايفر» (Taxi Driver) في 1976؟","question":"شكون المخرج العالمي اللي عمل فيلم «تاكسي درايفر» في 1976؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":4,"topic_id":"cinema-musique","old":"شكون المخرج السينمائي اللي أخرج فيلم «السبعة الكبار» (The Magnificent Seven) الأصلي؟","question":"شكون المخرج السينمائي اللي أخرج فيلم «السبعة الكبار» الأصلي؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":5,"topic_id":"cinema-musique","old":"شنوّة الإسم الحقيقي للمطربة الكبيرة وردة الجزائرية؟","question":"شنوّة الإسم الحقيقي للمطربة الكبيرة وردة الجزائرية؟","answers":["وردة فتوكي","وردة بوعلام","وردة بلقاسم"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":6,"topic_id":"culture","old":"شكون كتب رواية «الغريب» (L'Étranger)؟","question":"شكون كتب رواية «الغريب»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":7,"topic_id":"culture","old":"قدّاش يساوي العدد الثنائي «101» بالعشري؟","question":"قدّاش يساوي العدد الثنائي «101» بالعشري؟","answers":["5","3","6"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":8,"topic_id":"culture","old":"شنوّة الرقم الروماني اللي يساوي 1000؟","question":"شنوّة الرقم الروماني اللي يساوي 1000؟","answers":["M","CM","MC"],"correct":0,"fact":"CM = 900 و MC = 1100، و M وحدها تساوي 1000.","accepted":null,"del":false},
{"n":9,"topic_id":"culture","old":"في شنيّة مدينة تلقى مقرّ منظّمة اليونسكو (UNESCO)؟","question":"في شنيّة مدينة تلقى مقرّ منظّمة اليونسكو؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":10,"topic_id":"culture","old":"شكون الشاعر الفرنسي اللي كتب مجموعة «أزهار الشرّ» (Les Fleurs du mal)؟","question":"شكون الشاعر الفرنسي اللي كتب مجموعة «أزهار الشرّ»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":11,"topic_id":"culture","old":"شنوّة اسم الإمبراطور الفرنسي اللي توج روحه بنفسه سنة 1804؟","question":"شنوّة اسم الإمبراطور الفرنسي اللي توج روحه بنفسه سنة 1804؟","answers":["نابليون بونابرت","نابليون الثالث","لويس الثامن عشر"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":12,"topic_id":"culture","old":"شكون كتب رواية «المسخ» (Die Verwandlung) اللي تحكي على واحد فاق لقى روحو حشرة؟","question":"شكون كتب رواية «المسخ» اللي تحكي على واحد فاق لقى روحو حشرة؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":13,"topic_id":"culture","old":"في شنيّة مدينة تلقى مقرّ منظمة التجارة العالمية (WTO)؟","question":"في شنيّة مدينة تلقى مقرّ منظمة التجارة العالمية؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":14,"topic_id":"culture","old":"شكون الكاتب الفرنسي اللي كتب «أقوال مأثورة» (Maximes) و اشتهر بتحليل النفس البشرية؟","question":"شكون الكاتب الفرنسي اللي كتب «أقوال مأثورة» و اشتهر بتحليل النفس البشرية؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":15,"topic_id":"culture","old":"شكون الكاتب الإسباني اللي كتب مسرحية «عرس الدم» (Bodas de sangre)؟","question":"شكون الكاتب الإسباني اللي كتب مسرحية «عرس الدم»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":16,"topic_id":"culture","old":"شكون الكاتب الأمريكي اللي اشتهر بروايات الرعب والغموض وكتب «الغراب» (The Raven)؟","question":"شكون الكاتب الأمريكي اللي اشتهر بروايات الرعب والغموض وكتب «الغراب»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":17,"topic_id":"culture","old":"شكون الكاتب الإيطالي اللي كتب كتاب «الأمير» (Il Principe) في السياسة والحكم؟","question":"شكون الكاتب الإيطالي اللي كتب كتاب «الأمير» في السياسة والحكم؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":18,"topic_id":"culture","old":"شنوّة اسم الإمبراطور المغولي اللي بنى ضريح «تاج محل» لروح مرتو المحبوبة؟","question":"شنوّة اسم الإمبراطور المغولي اللي بنى ضريح «تاج محل» لروح مرتو المحبوبة؟","answers":["شاه جهان","أورنغزيب","همايون"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":19,"topic_id":"culture","old":"شكون الرسّام اللي أسّس الحركة التكعيبية مع جورج براك و رسم «آنسات أفينيون»؟","question":"شكون الرسّام اللي أسّس الحركة التكعيبية مع جورج براك و رسم «آنسات أفينيون»؟","answers":["بابلو بيكاسو","هنري ماتيس","فرناند ليجيه"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":20,"topic_id":"culture","old":"شنوّة اسم المدينة الإيطالية اللي كانت جمهورية بحرية قوية ومنافس لجنوة والبندقية؟","question":"شنوّة اسم المدينة الإيطالية اللي كانت جمهورية بحرية قوية ومنافس لجنوة والبندقية؟","answers":["بيزا","فلورنسا","بادوفا"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":21,"topic_id":"culture","old":"شكون الشاعر الإنجليزي اللي كتب ملحمة «الفردوس المفقود» (Paradise Lost)؟","question":"شكون الشاعر الإنجليزي اللي كتب ملحمة «الفردوس المفقود»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":22,"topic_id":"culture","old":"شكون الحاكم الروماني اللي تقتل نهار 15 مارس 44 قبل الميلاد (Ides of March)؟","question":"شكون الحاكم الروماني اللي تقتل نهار 15 مارس 44 قبل الميلاد؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":23,"topic_id":"culture","old":"شكون الكاتب الإنجليزي اللي كتب رواية الخيال العلمي «آلة الزمن» (The Time Machine)؟","question":"شكون الكاتب الإنجليزي اللي كتب رواية الخيال العلمي «آلة الزمن»؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":24,"topic_id":"sciences","old":"شنوّة الرمز الكيميائي متاع الرصاص (plomb)؟","question":"شنوّة الرمز الكيميائي متاع الرصاص؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":25,"topic_id":"sciences","old":"قدّاش الـ pH متاع الماء الصافي؟","question":"قدّاش الـ pH متاع الماء الصافي؟","answers":["7","6","8"],"correct":0,"fact":null,"accepted":null,"del":false},
{"n":26,"topic_id":"sciences","old":"شكون العالم اللي اكتشف الأشعة السينية (Rayons X) في 1895؟","question":"شكون العالم اللي اكتشف الأشعة السينية في 1895؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":27,"topic_id":"sciences","old":"شكون العالم اللي وضع نظرية الانفجار العظيم (Big Bang) في الأصل؟","question":"شكون العالم اللي وضع نظرية الانفجار العظيم في الأصل؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":28,"topic_id":"sciences","old":"شنوّة الغاز اللي يستعملوه الغواصين في قوارير الغوص مع الأوكسيجين باش يتجنبوا تسمم النيتروجين في الأعماق الكبيرة؟","question":"شنوّة الغاز اللي يستعملوه الغواصين في قوارير الغوص مع الأوكسيجين باش يتجنبوا تسمم النيتروجين في الأعماق الكبيرة؟","answers":["الهيليوم","الأرجون","النيون"],"correct":0,"fact":null,"accepted":null,"del":false}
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
