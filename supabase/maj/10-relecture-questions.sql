-- =====================================================================
--  Mise à jour n°10 — Relecture des questions : 30 corrigées, 0 retirées (archivées)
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
{"n":0,"topic_id":"cinema-musique","old":"شكون أخرج الفيلم العالمي «غلادياتور» (Gladiator) في 2000؟","question":"شكون أخرج الفيلم العالمي «غلادياتور» (Gladiator) في 2000؟","answers":null,"correct":null,"fact":"برشا مشاهد من «غلادياتور» تصوّرت في ورزازات في المغرب.","accepted":null,"del":false},
{"n":1,"topic_id":"cinema-musique","old":"شكون المخرج التونسي اللي عمل فيلم «صيف حلق الواد» في 1996؟","question":"شكون المخرج التونسي اللي عمل فيلم «صيف حلق الواد» في 1996؟","answers":["فريد بوغدير","النوري بوزيد","رضا الباهي"],"correct":0,"fact":null,"accepted":["Férid Boughedir","Boughedir"],"del":false},
{"n":2,"topic_id":"culture","old":"شكون كتب الملحمة الشعريّة «الكوميديا الإلهية»؟","question":"شكون كتب الملحمة الشعريّة «الكوميديا الإلهية»؟","answers":null,"correct":null,"fact":"دانتي كتبها بلهجة فلورنسا الإيطالية، موش باللاتينية اللي كانت لغة الكتابة في وقتو.","accepted":null,"del":false},
{"n":3,"topic_id":"culture","old":"شكون الشاعر الفرنسي اللي كتب مجموعة «أزهار الشرّ» (Les Fleurs du mal)؟","question":"شكون الشاعر الفرنسي اللي كتب مجموعة «أزهار الشرّ» (Les Fleurs du mal)؟","answers":null,"correct":null,"fact":"كي خرج الكتاب في 1857، المحكمة غرّمت بودلير و منعت 6 قصائد منو.","accepted":null,"del":false},
{"n":4,"topic_id":"culture","old":"شنوّة اسم الإمبراطور الفرنسي اللي توج روحه بنفسه سنة 1804؟","question":"شنوّة اسم الإمبراطور الفرنسي اللي توج روحه بنفسه سنة 1804؟","answers":null,"correct":null,"fact":"نابليون خذا التاج بيدو و حطّو على راسو، باش يورّي اللي سلطتو موش جاية من البابا.","accepted":null,"del":false},
{"n":5,"topic_id":"culture","old":"شكون الرسام الهولندي اللي قطع ودنو اليسار في حادثة شهيرة؟","question":"شكون الرسام الهولندي اللي قطع ودنو اليسار في حادثة شهيرة؟","answers":null,"correct":null,"fact":"يقولو اللي فان غوغ ما باع كان لوحة وحدة في حياتو، و اليوم لوحاتو من أغلى اللوحات في الدنيا.","accepted":null,"del":false},
{"n":6,"topic_id":"culture","old":"في شنيّة مدينة تلقى مقرّ منظمة التجارة العالمية (WTO)؟","question":"في شنيّة مدينة تلقى مقرّ منظمة التجارة العالمية (WTO)؟","answers":null,"correct":null,"fact":"سويسرا موش عضو في الإتّحاد الأوروبي، أمّا برشا منظّمات دولية مقرّها في جنيف.","accepted":null,"del":false},
{"n":7,"topic_id":"culture","old":"شكون الكاتب الإسباني اللي كتب مسرحية «عرس الدم» (Bodas de sangre)؟","question":"شكون الكاتب الإسباني اللي كتب مسرحية «عرس الدم» (Bodas de sangre)؟","answers":null,"correct":null,"fact":"لوركا تقتل في أوّل الحرب الأهلية الإسبانية، في 1936.","accepted":null,"del":false},
{"n":8,"topic_id":"culture","old":"في شنيّة مدينة إيطالية تلقى لوحة «العشاء الأخير» المرسومة على حائط دير سانتا ماريا ديلي غراسي؟","question":"في شنيّة مدينة إيطالية تلقى لوحة «العشاء الأخير» المرسومة على حائط دير سانتا ماريا ديلي غراسي؟","answers":null,"correct":null,"fact":"ليوناردو رسمها على الحيط و هو ناشف، و لهذا بدات تتفسد بالزربة.","accepted":null,"del":false},
{"n":9,"topic_id":"culture","old":"شنيّة عاصمة الإمبراطورية البيزنطية، اللي ولّى إسمها توّة «إسطنبول»؟","question":"شنيّة عاصمة الإمبراطورية البيزنطية، اللي ولّى إسمها توّة «إسطنبول»؟","answers":null,"correct":null,"fact":"قسطنطين الكبير خلاّها عاصمة في 330، و قعدت عاصمة أكثر من ألف عام.","accepted":null,"del":false},
{"n":10,"topic_id":"culture","old":"شنوّة اسم الإمبراطور المغولي اللي بنى ضريح «تاج محل» لروح مرتو المحبوبة؟","question":"شنوّة اسم الإمبراطور المغولي اللي بنى ضريح «تاج محل» لروح مرتو المحبوبة؟","answers":null,"correct":null,"fact":"تاج محل في مدينة آغرا في الهند، و بنيانو خذا أكثر من 20 عام.","accepted":null,"del":false},
{"n":11,"topic_id":"culture","old":"شكون المهندس اللي صمم برج إيفل؟","question":"في شنيّة عام تدشّن برج إيفل في باريس، بمناسبة المعرض الدولي؟","answers":["1889","1900","1867"],"correct":0,"fact":"برج إيفل صمّموه مهندسين من شركة غوستاف إيفل، و كان المفروض يتفكّ بعد 20 عام.","accepted":["1889"],"del":false},
{"n":12,"topic_id":"culture","old":"شكون الكاتب الإنجليزي اللي كتب رواية الخيال العلمي «آلة الزمن» (The Time Machine)؟","question":"شكون الكاتب الإنجليزي اللي كتب رواية الخيال العلمي «آلة الزمن» (The Time Machine)؟","answers":null,"correct":null,"fact":"يعرفوه بـ H.G. Wells، و هو و جول فيرن من آباء روايات الخيال العلمي.","accepted":null,"del":false},
{"n":13,"topic_id":"culture","old":"شكون الكاتب الفرنسي اللي كتب مسرحية «تارتوف» و انتقد فيها النفاق الديني؟","question":"شكون الكاتب الفرنسي اللي كتب مسرحية «تارتوف» و انتقد فيها النفاق الديني؟","answers":null,"correct":null,"fact":"المسرحية تمنعت قريب 5 سنين (1664–1669)، خاطر رجال الدين في وقتها حسّوها إهانة ليهم.","accepted":null,"del":false},
{"n":14,"topic_id":"geographie","old":"شنيّة عاصمة ماليزيا الإدارية الجديدة؟","question":"شنيّة عاصمة ماليزيا الإدارية الجديدة؟","answers":null,"correct":null,"fact":"بوتراجايا فيها الحكومة و الوزارات، أمّا كوالالمبور تبقى هي العاصمة الرسمية.","accepted":null,"del":false},
{"n":15,"topic_id":"geographie","old":"شنيّة عاصمة تركمانستان؟","question":"شنيّة عاصمة تركمانستان؟","answers":null,"correct":null,"fact":"عشق آباد دخلت كتاب غينيس للأرقام القياسية بعدد البنايات المكسية بالرخام الأبيض.","accepted":null,"del":false},
{"n":16,"topic_id":"geographie","old":"شنيّة عاصمة البوسنة والهرسك؟","question":"شنيّة عاصمة البوسنة والهرسك؟","answers":null,"correct":null,"fact":"سراييفو يلقّبوها «قدس أوروبا» خاطر فيها جوامع و كنايس و بيعات قريبين لبعضهم.","accepted":null,"del":false},
{"n":17,"topic_id":"geographie","old":"شنيّة عاصمة بروناي؟","question":"شنيّة عاصمة بروناي؟","answers":null,"correct":null,"fact":"العاصمة تسمّات «بندر سري بكاوان» في 1970، على لقب السلطان عمر علي سيف الدين الثالث.","accepted":null,"del":false},
{"n":18,"topic_id":"geographie","old":"شنيّة عاصمة طاجيكستان؟","question":"شنيّة عاصمة طاجيكستان؟","answers":null,"correct":null,"fact":"«دوشنبة» معناها «الإثنين» بالطاجيكية، خاطر المدينة بدات سوق يتعمل نهار الإثنين.","accepted":null,"del":false},
{"n":19,"topic_id":"geographie","old":"شنيّة عاصمة ليبريا؟","question":"شنيّة عاصمة ليبريا؟","answers":null,"correct":null,"fact":"مونروفيا تسمّات على الرئيس الأمريكي جيمس مونرو، اللي عاون باش تتأسّس البلاد للعبيد المحرّرين.","accepted":null,"del":false},
{"n":20,"topic_id":"geographie","old":"شنوّة أعلى جبل في قارة أستراليا وأوقيانوسيا، إذا نحكيو على القارة الكلّ مش كان جزيرة أستراليا؟","question":"شنوّة أعلى جبل في أوقيانوسيا (القارّة الكلّ، موش كان أستراليا)؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":21,"topic_id":"sciences","old":"شنوّة الغاز اللي إكتشفوه في الشمس قبل ما يلقاوه على الأرض؟","question":"شنوّة الغاز اللي إكتشفوه في الشمس قبل ما يلقاوه على الأرض؟","answers":null,"correct":null,"fact":"إسم «هيليوم» جاي من «هيليوس»، الشمس باليوناني: لقاوه في 1868 كي حلّلو ضوء الشمس.","accepted":null,"del":false},
{"n":22,"topic_id":"sciences","old":"شنوّة الغاز اللي يستعملوه في المصابيح الكهربائية العادية باش يحميو السلك من الاحتراق؟","question":"شنوّة الغاز اللي يستعملوه في المصابيح الكهربائية العادية باش يحميو السلك من الاحتراق؟","answers":["الأرغون","النيون","الهيليوم"],"correct":0,"fact":"الأرغون غاز خامل: ما يتفاعلش مع السلك حتّى كي يسخن برشا.","accepted":null,"del":false},
{"n":23,"topic_id":"sciences","old":"شنوّة إسم العضلة اللي مسؤولة على تنظيم كمية الضوء اللي تدخل للعين عبر توسيع وتضييق بؤبؤ العين؟","question":"شنوّة الجزء من العين اللي يكبّر و يصغّر البؤبؤ باش ينظّم كمّية الضوء اللي تدخل؟","answers":null,"correct":null,"fact":null,"accepted":null,"del":false},
{"n":24,"topic_id":"sciences","old":"شنوّة إسم النبتة المائية اللي تطفو على الماء وتعتبر أسرع النباتات تكاثراً في العالم؟","question":"شنوّة إسم النبتة المائية اللي تطفو على الماء وتعتبر أسرع النباتات تكاثراً في العالم؟","answers":null,"correct":null,"fact":"عدس الماء صغير برشا، و في ظروف باهية ينجّم يضاعف عددو في يوم ولا زوز.","accepted":null,"del":false},
{"n":25,"topic_id":"sport","old":"شكون الفريق الإنجليزي اللي حقق لقب البريميرليغ من غير ما يخسر حتّى ماتش في موسم كامل؟","question":"شكون الفريق الإنجليزي اللي حقق لقب البريميرليغ من غير ما يخسر حتّى ماتش في موسم كامل؟","answers":null,"correct":null,"fact":"أرسنال سمّاوهم «اللي ما يتغلبوش» (The Invincibles) بعد ما كمّلو موسم 2003-2004 بلا حتّى هزيمة.","accepted":["Arsenal","نادي أرسنال"],"del":false},
{"n":26,"topic_id":"sport","old":"شكون المدرب الأجنبي اللي قاد الترجي الرياضي التونسي للتتويج برابطة أبطال إفريقيا في سنة 2011؟","question":"شكون المدرّب اللي قاد الترجي الرياضي التونسي لربح رابطة أبطال إفريقيا في 2011؟","answers":null,"correct":null,"fact":"نبيل معلول مدرّب تونسي، و الترجي غلب الوداد البيضاوي في الفينال.","accepted":["نبيل معلول","Nabil Maaloul","Maaloul"],"del":false},
{"n":27,"topic_id":"tunisie","old":"في أنا قرن تبنى السور متاع مدينة صفاقس العتيقة؟","question":"في أنا قرن تبنى السور متاع مدينة صفاقس العتيقة؟","answers":null,"correct":null,"fact":null,"accepted":["القرن 9","القرن التاسع","9"],"del":false},
{"n":28,"topic_id":"tunisie","old":"شنيّة الموسيقى التونسية الروحية اللي تستعمل «القمبري» و «الشقاشق»، و أصلها من إفريقيا جنوب الصحراء؟","question":"شنيّة الموسيقى التونسية الروحية اللي تستعمل «القمبري» و «الشقاشق»، و أصلها من إفريقيا جنوب الصحراء؟","answers":null,"correct":null,"fact":null,"accepted":["Stambali","Stambeli"],"del":false},
{"n":29,"topic_id":"tunisie","old":"شنيّة المعركة الكبيرة اللي صارت في 1535 و احتلّ فيها الملك «شارلكان» مدينة تونس؟","question":"شنيّة المعركة الكبيرة اللي صارت في 1535 و احتلّ فيها الملك «شارلكان» مدينة تونس؟","answers":null,"correct":null,"fact":"بعد الحملة هاذي، الإسبان قعدو في حصن حلق الوادي لين 1574.","accepted":null,"del":false}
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
