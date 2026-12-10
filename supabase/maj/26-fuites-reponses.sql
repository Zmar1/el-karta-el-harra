-- =====================================================================
--  Mise à jour n°26 — Questions qui donnent la réponse dans l'énoncé (relecture du catalogue en ligne, version 2569)
--
--  33 questions corrigées (énoncé reformulé, ou mauvaises réponses qui reprennent le même mot
--  pour que l'indice ne serve plus à rien) et 5 archivées (impossibles à reformuler, ou doublon).
--  Chaque ligne est retrouvée par son identifiant ET son texte actuel : une question modifiée depuis
--  l'admin entre-temps n'est pas touchée. Rien n'est effacé. Ré-exécutable.
--  Après 22-motif-retrait.sql. SQL Editor → New query → coller tout le fichier → Run.
--
--  Non corrigées volontairement : devinettes-pièges où la répétition fait partie du jeu
--  (alghaz-21, 22, 38, 39, 163) et din-201 (« ملك الموت » : toutes les réponses sont des anges).
-- =====================================================================
begin;

create temporary table _fuites on commit drop as
select * from jsonb_to_recordset($fuites$
[
{"id":"amthal-22","old":"كمّل المثل: «اللي ما عندو كبير…»","question":null,"answers":["يشريلو كبير","يقعد بلا كبير","يدوّر على كبير"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"amthal-43","old":"كمّل المثل: «اللي يجي بالساهل…»","question":null,"answers":["يمشي بالساهل","يقعد بالساهل","يتنسى بالساهل"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"amthal-148","old":"كمّل المثل: «اللي يسرق بيضة…»","question":null,"answers":["يسرق جمل","يسرق دجاجة","يسرق خبزة"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"amthal-163","old":"كمّل المثل: «اللي جا بلا عرضة…»","question":null,"answers":["يقعد بلا فراش","يقعد بلا ماكلة","يروّح بلا عشاء"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"amthal-51","old":"كمّل المثل: «اللي يشوف مصيبة غيرو…»","question":null,"answers":["تهون عليه مصيبتو","تكبر عليه مصيبتو","يفرح بمصيبة غيرو"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"cinema-musique-26","old":"شنوّة المهرجان السينمائي اللي يتنظّم في تونس من 1966؟","question":"شنوّة المهرجان اللي يتنظّم في تونس من 1966؟","answers":["أيّام قرطاج السينمائية","أيّام قرطاج المسرحية","أيّام قرطاج الموسيقية"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"culture-232","old":"شكون أمر بترجمة «الكتاب المقدّس» الإنجليزي المعروف بالنسخة الملكية؟","question":null,"answers":["الملك جيمس الأوّل","الملك هنري الثامن","الملكة إليزابيث الأولى"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"culture-254","old":"شنوّة المنظّمة الأممية اللي مقرّها في جنيف و تشرف على الأوبئة في العالم؟","question":null,"answers":["منظّمة الصحة العالمية","منظّمة الأغذية و الزراعة","منظّمة التجارة العالمية"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"culture-41","old":"شنيّة العملة متاع سويسرا؟","question":null,"answers":["الفرنك","اليورو","الكورونا"],"correct":0,"accepted":["الفرنك السويسري","franc suisse","franc"],"typable":null,"del":false,"reason":null},
{"id":"din-29","old":"شنوّة يوم عرفة؟","question":"يوم عرفة، شنوّة التاريخ متاعو؟","answers":["9 ذي الحجّة","10 ذي الحجّة","27 رمضان"],"correct":0,"accepted":["تاسع ذي الحجة","9 ذو الحجة"],"typable":null,"del":false,"reason":null},
{"id":"din-45","old":"كي يقلّك واحد «السلام عليكم»، شنوّة تردّ؟","question":"كي يقلّك واحد «السلام عليكم»، شنوّة أحسن ردّ؟","answers":["و عليكم السلام و رحمة الله و بركاته","و عليكم السلام","أهلا و سهلا"],"correct":0,"accepted":null,"typable":false,"del":false,"reason":null},
{"id":"din-64","old":"كي تنسى «بسم الله» في أوّل الماكلة، شنوّة تقول كي تتفكّر؟","question":null,"answers":["بسم الله أوّله و آخره","بسم الله الرحمن الرحيم","بسم الله توكّلت على الله"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"din-93","old":"زكاة الفطر، على شكون يخرجها ربّ العايلة؟","question":null,"answers":["على كل فرد من العايلة","على الكبار في العايلة برك","على رجال العايلة برك"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"din-144","old":"كي يصير كسوف الشمس، شنيّة الصلاة اللي يصلّيوها المسلمين؟","question":"شنيّة الصلاة اللي يصلّيوها المسلمين كي يغيب ضوء الشمس في وسط النهار؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"din-244","old":"شنوّة أصحّ كتاب حديث بعد صحيح البخاري، عند أغلب العلماء؟","question":null,"answers":["صحيح مسلم","صحيح ابن خزيمة","صحيح ابن حبّان"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"din-264","old":"شنيّة الغزوة اللي حفروا فيها خندق حوالين المدينة؟","question":"شنيّة الغزوة اللي حفر فيها المسلمين حفرة كبيرة حوالين المدينة، باقتراح من سلمان الفارسي؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"geographie-15","old":"شنيّة عاصمة البلاد اللي جارة تونس من الغرب؟","question":null,"answers":["الجزائر","وهران","قسنطينة"],"correct":0,"accepted":["الجزائر العاصمة","Alger"],"typable":null,"del":false,"reason":null},
{"id":"geographie-92","old":"مضيق هرمز يربط الخليج العربي بـ…","question":null,"answers":["خليج عمان","خليج عدن","البحر الأحمر"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"geographie-246","old":"شنوّة الشلالات الأكبر في الجنوب الإفريقي بين زامبيا و زيمبابوي؟","question":null,"answers":["شلالات فيكتوريا","شلالات نياغارا","شلالات إغواسو"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sciences-99","old":"شنوّة اسم العضلة اللي تمكّن العين من التركيز على الأشياء القريبة و البعيدة؟","question":"شنوّة الجزء من العين اللي يبدّل شكل العدسة باش تركّز على الأشياء القريبة و البعيدة؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sciences-124","old":"شنوّة اسم أقدم نوع شجر حي في العالم، ينتمي لفصيلة الصنوبريات؟","question":"شنوّة اسم أقدم نوع شجر حي في العالم، فيه شجرات عمرها أكثر من 4000 سنة؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sciences-128","old":"شنوّة اسم أطول سلسلة جبال موجودة في قاع المحيطات؟","question":"شنوّة أطول سلسلة جبال في الكرة الأرضية، و هي مخبّية تحت الماء؟","answers":["الحيد المحيطي الأوسط","خندق ماريانا","جبال الأنديز"],"correct":0,"accepted":["سلسلة الجبال وسط المحيط","الحيد وسط المحيط","حيد وسط المحيط"],"typable":null,"del":false,"reason":null},
{"id":"sciences-168","old":"شنوّة إسم النبتة المائية اللي تطفو على الماء وتعتبر أسرع النباتات تكاثراً في العالم؟","question":"شنوّة إسم النبتة الصغيرة اللي تطفو فوق البرك و تعتبر أسرع النباتات تكاثراً في العالم؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sciences-170","old":"شنوّة إسم أقصى نقطة في عمق المحيطات المعروفة باسم خندق ماريانا؟","question":null,"answers":["عمق تشالنجر","عمق ميلووكي","عمق كاليبسو"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sciences-175","old":"شنوّة النجم اللي يبان ثابت تقريب فوق القطب الشمالي، و يستعملوه باش يعرفو الشمال؟","question":"شنوّة النجم اللي يبان ثابت في السماء بالليل، و يستعملوه البحّارة من قديم باش يعرفو الاتجاه؟","answers":["النجم القطبي","نجم الشعرى اليمانية","نجم الدبران"],"correct":0,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sport-231","old":"شنوّة الملعب اللي فيه «كامب نو» في برشلونة؟","question":"شنوّة ملعب نادي برشلونة؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sport-232","old":"شنوّة الملعب اللي فيه «سانتياغو برنابيو»؟","question":"شنوّة ملعب نادي ريال مدريد؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sport-233","old":"شنوّة الملعب الإنجليزي المشهور اللي يتسمّى «ويمبلي»؟","question":"شنوّة الملعب اللي يلعب فيه منتخب إنجلترا في لندن؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sport-246","old":"شنوّة الحدث الرياضي اللي يتعمل كل 4 سنين و يتسمّى «الألعاب»؟","question":"شنوّة الحدث الرياضي اللي يتعمل كل 4 سنين و يجمع أغلب الرياضات في مدينة وحدة؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"sport-257","old":"شنوّة الرياضة اللي تلعب بالعصا و الكرة الصغيرة في الجليد؟","question":"شنوّة الرياضة اللي تلعب بالعصا و قرص صغير فوق الجليد؟","answers":["الهوكي","الكيرلنغ","البولو"],"correct":0,"accepted":["الهوكي على الجليد","Hockey"],"typable":null,"del":false,"reason":null},
{"id":"sport-258","old":"شنوّة الرياضة اللي فيها «الكريكيت» و الأسماء المشهورة من الهند و أستراليا؟","question":"شنوّة الرياضة اللي تلعب بالمضرب و الكرة، و هي الأشهر في الهند و باكستان؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"tunisie-274","old":"شكون مؤسّس الأسرة الحسينية في تونس سنة 1705؟","question":"شكون الباي اللي أسّس سنة 1705 العايلة اللي حكمت تونس حتى 1957؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"tunisie-299","old":"شكون اللي فرض الحماية الفرنسية على تونس سنة 1881؟","question":"شنوّة الدولة اللي فرضت الحماية على تونس سنة 1881؟","answers":null,"correct":null,"accepted":null,"typable":null,"del":false,"reason":null},
{"id":"geographie-224","old":"شنوّة الدولة اللي عاصمتها الجزائر؟","question":null,"answers":null,"correct":null,"accepted":null,"typable":null,"del":true,"reason":"reponse-dans-question"},
{"id":"geographie-39","old":"شنيّة عاصمة المكسيك؟","question":null,"answers":null,"correct":null,"accepted":null,"typable":null,"del":true,"reason":"reponse-dans-question"},
{"id":"geographie-27","old":"شنيّة عاصمة البرازيل؟","question":null,"answers":null,"correct":null,"accepted":null,"typable":null,"del":true,"reason":"reponse-dans-question"},
{"id":"tunisie-59","old":"الملوخية التونسية تتطيّب بـ…","question":null,"answers":null,"correct":null,"accepted":null,"typable":null,"del":true,"reason":"reponse-dans-question"},
{"id":"culture-249","old":"شنوّة العملة الرسمية في سويسرا؟","question":null,"answers":null,"correct":null,"accepted":null,"typable":null,"del":true,"reason":"doublon"}
]
$fuites$::jsonb) as x(id text, old text, question text, answers jsonb, correct smallint, accepted jsonb,
                    typable boolean, del boolean, reason text);

-- 1. Corrections
update public.questions q
set question = coalesce(r.question, q.question),
    answers  = case when r.answers is null then q.answers else array(select e.v from jsonb_array_elements_text(r.answers) with ordinality as e(v, n) order by e.n) end,
    correct  = coalesce(r.correct, q.correct),
    accepted = case when r.accepted is null then q.accepted else array(select e.v from jsonb_array_elements_text(r.accepted) with ordinality as e(v, n) order by e.n) end,
    typable  = coalesce(r.typable, q.typable)
from _fuites r
where not r.del and q.id = r.id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

-- 2. Archivages avec motif
update public.questions q
set status = 'archived', archive_reason = r.reason
from _fuites r
where r.del and q.id = r.id and btrim(q.question) = btrim(r.old) and q.status <> 'archived';

-- Vérification : « ok » partout (sinon la question a été modifiée depuis l'admin : à revoir à la main)
select r.id,
       case when r.del then 'archivée' else 'corrigée' end as action,
       case
         when q.id is null then 'introuvable'
         when r.del and q.status = 'archived' then 'ok'
         when not r.del and btrim(q.question) = btrim(coalesce(r.question, r.old))
              and (r.answers is null or q.answers = array(select e.v from jsonb_array_elements_text(r.answers) with ordinality as e(v, n) order by e.n)) then 'ok'
         else 'à revoir'
       end as resultat
from _fuites r
left join public.questions q on q.id = r.id
order by resultat desc, r.id;

commit;
