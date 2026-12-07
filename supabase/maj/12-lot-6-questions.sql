-- =====================================================================
--  Mise à jour n°12 — Lot « lot-6 » : 108 nouvelles questions
--  (alghaz 6, amthal 9, cinema-musique 14, culture 9, din 12, geographie 16, sciences 13, sport 19, tunisie 10)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-6 » depuis contenu/lot-6/ : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : une question déjà présente dans la base (même thème, même texte) n'est jamais ajoutée deux fois.
--  Les nouvelles questions sortent en premier chez les joueurs (✨ جديد) et entrent dans le défi du jour 2 jours après.
-- =====================================================================
insert into public.questions (topic_id, question, answers, correct, fact, accepted)
select x.topic_id,
       x.question,
       case when x.answers is null then null
            else array(select e.v from jsonb_array_elements_text(x.answers) with ordinality as e(v, n) order by e.n)
       end,
       case when x.answers is null then null else 0 end,
       x.fact,
       array(select e.v from jsonb_array_elements_text(coalesce(x.accepted, '[]'::jsonb)) with ordinality as e(v, n)
             order by e.n)
from jsonb_to_recordset($lot$
[
{"n":0,"topic_id":"alghaz","question":"شنوّة اللي كل ما يكبر يصغر؟","answers":["الشمعة","الجمل","البيضة"],"fact":null,"accepted":["bougie"]},
{"n":1,"topic_id":"alghaz","question":"شنوّة اللي ياكل و ما يشبعش أبداً؟","answers":["النار","الريح","الماء"],"fact":null,"accepted":["feu"]},
{"n":2,"topic_id":"alghaz","question":"شنوّة اللي يحمل بيتو على ضهرو؟","answers":["السلحفاة","الغزال","الفأر"],"fact":null,"accepted":["tortue"]},
{"n":3,"topic_id":"alghaz","question":"شنوّة اللي ما عندوش أوّل و لا آخر؟","answers":["الدايرة","الخيط","الشمس"],"fact":null,"accepted":["cercle"]},
{"n":4,"topic_id":"alghaz","question":"شنوّة اللي يتكلّم و ما عندوش لسان؟","answers":["الكتاب","الحمار","الديك"],"fact":null,"accepted":["livre"]},
{"n":5,"topic_id":"alghaz","question":"شنوّة اللي يطلع الصباح و يغيب العشيّة و يرجع كل يوم؟","answers":["الشمس","القمر","النجمة"],"fact":null,"accepted":["soleil"]},
{"n":6,"topic_id":"amthal","question":"الصبر مفتاح …","answers":["الفرج","القوّة","الحظ"],"fact":null,"accepted":[]},
{"n":7,"topic_id":"amthal","question":"الكلب ينبح و القافلة …","answers":["تمشي","تقف","ترجع"],"fact":null,"accepted":[]},
{"n":8,"topic_id":"amthal","question":"العلم في الصغر …","answers":["كالنقش على الحجر","كالكتابة على الماء","كالرسم في الرمل"],"fact":null,"accepted":[]},
{"n":9,"topic_id":"amthal","question":"الحاجة أمّ …","answers":["الاختراع","الفقر","الرحلة"],"fact":null,"accepted":[]},
{"n":10,"topic_id":"amthal","question":"اللي يعيش بالفاس …","answers":["يموت بالفاس","يبني بالفاس","يخدم بالفاس"],"fact":null,"accepted":[]},
{"n":11,"topic_id":"amthal","question":"الجار قبل …","answers":["الدار","الرفيق","الصاحب"],"fact":null,"accepted":[]},
{"n":12,"topic_id":"amthal","question":"من زرع …","answers":["حصد","نام","جرى"],"fact":null,"accepted":[]},
{"n":13,"topic_id":"amthal","question":"خير الكلام ما قلّ و …","answers":["دلّ","كثر","طال"],"fact":null,"accepted":[]},
{"n":14,"topic_id":"amthal","question":"يد واحدة ما …","answers":["تصفّقش","تكتبش","تحملش"],"fact":null,"accepted":[]},
{"n":15,"topic_id":"cinema-musique","question":"شكون مخرج فيلم «الحلفاوين»؟","answers":["فريد بوغدير","نوري بوزيد","يوسف شاهين"],"fact":"«الحلفاوين» (1990) يحكي على طفل في حيّ شعبي بتونس العتيقة.","accepted":["Ferid Boughedir","Férid Boughedir"]},
{"n":16,"topic_id":"cinema-musique","question":"شكون مخرج «قائمة شيندلر»؟","answers":["ستيفن سبيلبرغ","ألفريد هيتشكوك","ستانلي كوبريك"],"fact":"الفيلم صدر سنة 1993.","accepted":["Steven Spielberg","Spielberg"]},
{"n":17,"topic_id":"cinema-musique","question":"شكون اللي لعب دور «فورست غامب»؟","answers":["توم هانكس","بيل موراي","جوني ديب"],"fact":null,"accepted":["Tom Hanks"]},
{"n":18,"topic_id":"cinema-musique","question":"شكون ممثّل «روكي»؟","answers":["سيلفستر ستالون","أرنولد شوارزنيغر","براد بيت"],"fact":"ستالون كتب سيناريو «روكي» و لعب دور البطل.","accepted":["Sylvester Stallone","Stallone"]},
{"n":19,"topic_id":"cinema-musique","question":"شكون ممثّل دور «نيو» في سلسلة «ماتريكس»؟","answers":["كيانو ريفز","مات ديمون","ويل سميث"],"fact":null,"accepted":["Keanu Reeves"]},
{"n":20,"topic_id":"cinema-musique","question":"شكون المغنّي اللي غنّى «Gangnam Style»؟","answers":["سَاي","بي تي إس","جاستن بيبر"],"fact":null,"accepted":["Psy"]},
{"n":21,"topic_id":"cinema-musique","question":"شكون غنّى «Shape of You»؟","answers":["إد شيران","جاستن بيبر","شون مندس"],"fact":null,"accepted":["Ed Sheeran"]},
{"n":22,"topic_id":"cinema-musique","question":"شكون المغنّية اللي غنّت «Single Ladies»؟","answers":["بيونسيه","ريهانا","ليدي غاغا"],"fact":null,"accepted":["Beyoncé","Beyonce"]},
{"n":23,"topic_id":"cinema-musique","question":"شكون غنّى «Hello» سنة 2015؟","answers":["أديل","بيونسيه","شاكيرا"],"fact":null,"accepted":["Adele"]},
{"n":24,"topic_id":"cinema-musique","question":"شكون غنّى «Lose Yourself»؟","answers":["إيمينيم","دريك","كانييه ويست"],"fact":"الأغنية من فيلم «8 Mile».","accepted":["Eminem"]},
{"n":25,"topic_id":"cinema-musique","question":"شكون غنّى «Bad Romance»؟","answers":["ليدي غاغا","بيونسيه","كاتي بيري"],"fact":null,"accepted":["Lady Gaga"]},
{"n":26,"topic_id":"cinema-musique","question":"شكون فرقة «Hotel California»؟","answers":["الإيغلز","الرولينغ ستونز","بينك فلويد"],"fact":null,"accepted":["Eagles"]},
{"n":27,"topic_id":"cinema-musique","question":"شكون ملحّن موسيقى «الأب الروحي»؟","answers":["نينو روتا","إنيو موريكوني","هانز زيمر"],"fact":null,"accepted":["Nino Rota"]},
{"n":28,"topic_id":"cinema-musique","question":"شنيّة الشركة اللي عملت «توي ستوري»، أوّل فيلم رسوم متحرّكة كامل بالحاسوب؟","answers":["بيكسار","دريم ووركس","سوني بيكتشرز"],"fact":"«توي ستوري» (1995) أوّل فيلم رسوم متحرّكة كامل بالحاسوب.","accepted":["Pixar"]},
{"n":29,"topic_id":"culture","question":"شكون كتب «موبي ديك»؟","answers":["هيرمان ملفيل","إرنست هيمنغواي","ويليام فولكنر"],"fact":null,"accepted":["Herman Melville","Melville"]},
{"n":30,"topic_id":"culture","question":"شكون كتب «المسخ»؟","answers":["فرانز كافكا","ألبير كامو","جان بول سارتر"],"fact":null,"accepted":["Kafka","Franz Kafka"]},
{"n":31,"topic_id":"culture","question":"شكون قاد الهند للإستقلال بالمقاومة اللاعنيفة؟","answers":["المهاتما غاندي","جواهرلال نهرو","رابيندرانات طاغور"],"fact":null,"accepted":["Gandhi","Mahatma Gandhi"]},
{"n":32,"topic_id":"culture","question":"شنيّة الدولة اللي فيها بيغ بن؟","answers":["المملكة المتحدة","فرنسا","ألمانيا"],"fact":"بيغ بن برج الساعة في لندن.","accepted":["Royaume-Uni","Royaume Uni","Angleterre"]},
{"n":33,"topic_id":"culture","question":"شكون اخترع الشبكة العنكبوتية (الويب)؟","answers":["تيم بيرنرز-لي","بيل غيتس","ستيف جوبز"],"fact":"الويب اخترعوه سنة 1989 في مختبر سيرن بسويسرا.","accepted":["Tim Berners-Lee"]},
{"n":34,"topic_id":"culture","question":"شنيّة المتحف اللي يتزار أكثر في العالم؟","answers":["اللوفر","المتحف البريطاني","متحف الإرميتاج"],"fact":"اللوفر في باريس، و يستقبل ملايين الزوّار كل عام.","accepted":["Louvre","Musée du Louvre"]},
{"n":35,"topic_id":"culture","question":"شكون نحت «الفكّر»؟","answers":["أوغست رودان","أنطونيو كانوفا","جان لورنزو برنيني"],"fact":"«الفكّر» (Le Penseur) تمثال مشهور لرودان.","accepted":["Rodin","Auguste Rodin"]},
{"n":36,"topic_id":"culture","question":"شنيّة اللغة اللي فيها كلمة «Ciao»؟","answers":["الإيطالية","الإسبانية","البرتغالية"],"fact":"«Ciao» تتستعمل للتحية و الوداع.","accepted":["Italien"]},
{"n":37,"topic_id":"culture","question":"شنيّة الحركة الفنّية اللي تشتهر بيها لوحات سالفادور دالي؟","answers":["السريالية","الكلاسيكية","الإنطباعية"],"fact":"دالي من أشهر رسّامين السريالية.","accepted":["Surréalisme"]},
{"n":38,"topic_id":"din","question":"قدّاش من ركعة في صلاة الظهر؟","answers":["4","2","3"],"fact":null,"accepted":["quatre"]},
{"n":39,"topic_id":"din","question":"شنيّة آخر سورة في المصحف؟","answers":["الناس","الإخلاص","الفلق"],"fact":"«الناس» آخر سورة في القرآن.","accepted":["An-Nas","Annas"]},
{"n":40,"topic_id":"din","question":"شكون الخليفة اللي جمع المسلمين على مصحف واحد؟","answers":["عثمان بن عفان","عمر بن الخطاب","علي بن أبي طالب"],"fact":"عثمان أمر بنسخ المصحف و توزيعو على الأمصار.","accepted":["Othman","Uthman"]},
{"n":41,"topic_id":"din","question":"شكون الخليفة اللي تسمّى «الفاروق»؟","answers":["عمر بن الخطاب","علي بن أبي طالب","عثمان بن عفان"],"fact":null,"accepted":["Omar"]},
{"n":42,"topic_id":"din","question":"شكون الخليفة اللي تسمّى «ذو النورين»؟","answers":["عثمان بن عفان","أبو بكر الصدّيق","عمر بن الخطاب"],"fact":"تزوّج بنتين من بنات النبي ﷺ.","accepted":["Othman"]},
{"n":43,"topic_id":"din","question":"شكون ابن عمّ النبي اللي تزوّج فاطمة الزهراء؟","answers":["علي بن أبي طالب","حمزة بن عبد المطلب","العبّاس بن عبد المطلب"],"fact":null,"accepted":["Ali"]},
{"n":44,"topic_id":"din","question":"شنيّة أوّل غزوة كبيرة انتصر فيها المسلمين؟","answers":["بدر","أحد","حنين"],"fact":null,"accepted":["Badr"]},
{"n":45,"topic_id":"din","question":"شنيّة الغزوة اللي حفروا فيها خندق حوالين المدينة؟","answers":["الخندق","أحد","خيبر"],"fact":null,"accepted":["Khandaq","Al-Khandaq"]},
{"n":46,"topic_id":"din","question":"شكون النبي اللي كان يفهم لغة الطير؟","answers":["سليمان","داوود","يوسف"],"fact":"في سورة النمل: «علّمنا منطق الطير».","accepted":["Salomon","Soulayman"]},
{"n":47,"topic_id":"din","question":"قدّاش من نبي من أولي العزم؟","answers":["5","4","7"],"fact":"أولو العزم: نوح، إبراهيم، موسى، عيسى، محمّد ﷺ.","accepted":["خمسة","five"]},
{"n":48,"topic_id":"din","question":"شكون أوّل خليفة في الإسلام؟","answers":["أبو بكر الصدّيق","عمر بن الخطاب","علي بن أبي طالب"],"fact":null,"accepted":["Abou Bakr","Abu Bakr"]},
{"n":49,"topic_id":"din","question":"شكون الملاك اللي ينزّل الوحي على الأنبياء؟","answers":["جبريل","ميكائيل","إسرافيل"],"fact":"جبريل نزّل الوحي على النبي ﷺ.","accepted":["Gabriel","Jibril"]},
{"n":50,"topic_id":"geographie","question":"شنيّة عاصمة كينيا؟","answers":["نيروبي","كمبالا","أديس أبابا"],"fact":null,"accepted":["Nairobi"]},
{"n":51,"topic_id":"geographie","question":"شنيّة عاصمة اليمن؟","answers":["صنعاء","عدن","تعز"],"fact":null,"accepted":["Sanaa"]},
{"n":52,"topic_id":"geographie","question":"شنيّة عاصمة قطر؟","answers":["الدوحة","المنامة","مسقط"],"fact":null,"accepted":["Doha"]},
{"n":53,"topic_id":"geographie","question":"شنيّة عاصمة البحرين؟","answers":["المنامة","الدوحة","مسقط"],"fact":null,"accepted":["Manama"]},
{"n":54,"topic_id":"geographie","question":"شنيّة عاصمة الكويت؟","answers":["الكويت","المنامة","مسقط"],"fact":null,"accepted":["Koweït","Koweit"]},
{"n":55,"topic_id":"geographie","question":"شنيّة عاصمة الصومال؟","answers":["مقديشو","هرجيسا","جيبوتي"],"fact":null,"accepted":["Mogadishu"]},
{"n":56,"topic_id":"geographie","question":"شنيّة عاصمة مالي؟","answers":["باماكو","نيامي","واغادوغو"],"fact":null,"accepted":["Bamako"]},
{"n":57,"topic_id":"geographie","question":"شنيّة عاصمة النيجر؟","answers":["نيامي","باماكو","واغادوغو"],"fact":null,"accepted":["Niamey"]},
{"n":58,"topic_id":"geographie","question":"شنيّة أكبر دولة في أمريكا الجنوبية؟","answers":["البرازيل","الأرجنتين","بيرو"],"fact":"البرازيل تشغل حوالي نصف مساحة أمريكا الجنوبية.","accepted":["Brazil","Brésil"]},
{"n":59,"topic_id":"geographie","question":"شنيّة المدينة اللي فيها تمثال المسيح الفادي؟","answers":["ريو دي جانيرو","ساو باولو","بوينس آيرس"],"fact":"التمثال فوق جبل كوركوفادو.","accepted":["Rio","Rio de Janeiro"]},
{"n":60,"topic_id":"geographie","question":"شنيّة أكبر دولة في العالم من حيث المساحة؟","answers":["روسيا","كندا","الصين"],"fact":"روسيا تشغل حوالي 17 % من مساحة الأرض.","accepted":["Russie","Russia"]},
{"n":61,"topic_id":"geographie","question":"شنيّة المدينة اللي فيها برج مايل مشهور؟","answers":["بيزا","فلورنسا","ميلانو"],"fact":"البرج بدا يميل أثناء البناء بسبب أرض رخوة.","accepted":["Pise","Pisa"]},
{"n":62,"topic_id":"geographie","question":"شنيّة الجزيرة الكبيرة اللي تتبع الدنمارك و تعيش فيها أغلب الناس الإنويت؟","answers":["غرينلاند","آيسلندا","النرويج"],"fact":null,"accepted":["Greenland"]},
{"n":63,"topic_id":"geographie","question":"شنيّة الدولة اللي فيها مدينة «بيرغن» و فيوردات مشهورة؟","answers":["النرويج","السويد","فنلندا"],"fact":"الفيوردات من أشهر معالم النرويج.","accepted":["Norway"]},
{"n":64,"topic_id":"geographie","question":"شنيّة الدولة اللي فيها مدينة «مراكش»؟","answers":["المغرب","الجزائر","تونس"],"fact":null,"accepted":["Maroc"]},
{"n":65,"topic_id":"geographie","question":"شنيّة المحيط اللي فيه جزيرة مدغشقر؟","answers":["المحيط الهندي","المحيط الأطلسي","المحيط الهادي"],"fact":"مدغشقر أكبر جزيرة في المحيط الهندي من ناحية المساحة.","accepted":["Océan Indien"]},
{"n":66,"topic_id":"sciences","question":"شنيّة الكوكب الأبعد عن الشمس في المجموعة الشمسية؟","answers":["نبتون","أورانوس","زحل"],"fact":null,"accepted":["Neptune"]},
{"n":67,"topic_id":"sciences","question":"شنيّة الفيتامين اللي الجسم ينتجو تحت الشمس؟","answers":["فيتامين د","فيتامين ج","فيتامين ك"],"fact":"الجلد ينتج فيتامين د كي يتعرّض للشمس.","accepted":["Vitamine D"]},
{"n":68,"topic_id":"sciences","question":"شنيّة الفيتامين اللي تلقاه في الحوامض (الليمون و البرتقال)؟","answers":["فيتامين ج","فيتامين أ","فيتامين ب12"],"fact":null,"accepted":["Vitamine C"]},
{"n":69,"topic_id":"sciences","question":"شنيّة وحدة قياس الطاقة في النظام الدولي؟","answers":["الجول","النيوتن","الواط"],"fact":"الجول سمّي على اسم الفيزيائي جيمس جول.","accepted":["Joule"]},
{"n":70,"topic_id":"sciences","question":"شنيّة الظاهرة اللي تخلّي الضو يتفرّق بألوان قوس قزح؟","answers":["الإنكسار","الإنعكاس","الإمتصاص"],"fact":"قوس قزح من إنكسار الضو في قطرات الماء.","accepted":["Réfraction"]},
{"n":71,"topic_id":"sciences","question":"شنيّة الحيوان اللي يفرز الحرير؟","answers":["دودة القز","النحلة","الفراشة"],"fact":"دودة القز تنسج شرنقة من خيط الحرير.","accepted":["Ver à soie"]},
{"n":72,"topic_id":"sciences","question":"شنيّة الحيوان اللي عندو 3 قلوب؟","answers":["الأخطبوط","القرش","الدلفين"],"fact":"الأخطبوط عندو 3 قلوب و دم أزرق.","accepted":["Pieuvre","Poulpe"]},
{"n":73,"topic_id":"sciences","question":"شنيّة الطير اللي ما يطيرش و يعيش في القطب الجنوبي؟","answers":["البطريق","النعامة","الحمامة"],"fact":null,"accepted":["Pingouin","Manchot"]},
{"n":74,"topic_id":"sciences","question":"شنيّة الغاز اللي يحتاجو الإنسان باش يتنفّس؟","answers":["الأوكسيجين","الهيدروجين","ثاني أكسيد الكربون"],"fact":null,"accepted":["Oxygène","Oxygen"]},
{"n":75,"topic_id":"sciences","question":"شنيّة أصغر وحدة بنائية للكائنات الحيّة؟","answers":["الخليّة","الذرّة","الجزيئة"],"fact":"الخليّة تعيش لوحدها في الكائنات البسيطة.","accepted":["Cellule"]},
{"n":76,"topic_id":"sciences","question":"شنيّة الحيوان اللي تحمل أنثاه صغيرها في كيس على بطنها؟","answers":["الكنغر","الفيل","الزرافة"],"fact":"الكنغر من الحيوانات الكيسية.","accepted":["Kangourou"]},
{"n":77,"topic_id":"sciences","question":"شنيّة الحيوان اللي عنده أطول فترة حمل بين الثدييات البرّية؟","answers":["الفيل","الزرافة","الدب"],"fact":"فترة حمل الفيل حوالي 22 شهر.","accepted":["Éléphant","Elephant"]},
{"n":78,"topic_id":"sciences","question":"شنيّة الجزء من النبتة اللي يمتصّ الماء من الأرض؟","answers":["الجذور","الأوراق","الزهرة"],"fact":null,"accepted":["Racines"]},
{"n":79,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت كأس العالم 2010؟","answers":["جنوب إفريقيا","البرازيل","روسيا"],"fact":"أوّل مرّة كأس العالم تتعمل في إفريقيا.","accepted":["Afrique du Sud"]},
{"n":80,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت كأس العالم 2014؟","answers":["البرازيل","الأرجنتين","ألمانيا"],"fact":null,"accepted":["Brésil","Brazil"]},
{"n":81,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت كأس العالم 2018؟","answers":["روسيا","قطر","فرنسا"],"fact":null,"accepted":["Russie","Russia"]},
{"n":82,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت كأس العالم 2022؟","answers":["قطر","المغرب","السعودية"],"fact":"قطر أوّل دولة عربية تستضيف كأس العالم.","accepted":["Qatar"]},
{"n":83,"topic_id":"sport","question":"شكون ربح كأس العالم 2010؟","answers":["إسبانيا","هولندا","ألمانيا"],"fact":null,"accepted":["Espagne","Spain"]},
{"n":84,"topic_id":"sport","question":"شكون ربح كأس العالم 2014؟","answers":["ألمانيا","الأرجنتين","البرازيل"],"fact":null,"accepted":["Allemagne","Germany"]},
{"n":85,"topic_id":"sport","question":"شكون صاحب الرقم القياسي في عدد أهداف كأس العالم؟","answers":["ميروسلاف كلوزة","رونالدو البرازيلي","ليونيل ميسي"],"fact":"كلوزة سجّل 16 هدف في كأس العالم.","accepted":["Klose","Miroslav Klose"]},
{"n":86,"topic_id":"sport","question":"شكون لاعب ربح الكرة الذهبية 2018؟","answers":["لوكا مودريتش","كريستيانو رونالدو","نيمار"],"fact":null,"accepted":["Modric","Luka Modric"]},
{"n":87,"topic_id":"sport","question":"شنيّة الرياضة اللي تتلعب على الجليد بحجر حديدي و مكنسة؟","answers":["الكيرلينغ","البولينغ","الغولف"],"fact":"الكيرلينغ تتلعب على الجليد، و المكنسة تستعمل باش توجّه الحجر.","accepted":["Curling"]},
{"n":88,"topic_id":"sport","question":"شنيّة الفريق اللي يلقّبوه «الشياطين الحمر»؟","answers":["مانشستر يونايتد","ليفربول","تشيلسي"],"fact":null,"accepted":["Manchester United","Man United"]},
{"n":89,"topic_id":"sport","question":"شنيّة الفريق اللي يلقّبوه «البلوغرانا»؟","answers":["برشلونة","إشبيلية","ريال مدريد"],"fact":"«البلوغرانا» تعني الأحمر و الأزرق.","accepted":["Barcelone","Barça","Barcelona"]},
{"n":90,"topic_id":"sport","question":"شنيّة الدولة اللي فيها نادي يوفنتوس؟","answers":["إيطاليا","فرنسا","ألمانيا"],"fact":null,"accepted":["Italie","Italy"]},
{"n":91,"topic_id":"sport","question":"شنيّة مدة الشوط في كرة القدم؟","answers":["45 دقيقة","40 دقيقة","50 دقيقة"],"fact":null,"accepted":["45 minutes"]},
{"n":92,"topic_id":"sport","question":"قدّاش من لاعب في الفريق في كرة القدم، في الملعب (مع الحارس)؟","answers":["11","10","12"],"fact":null,"accepted":["onze"]},
{"n":93,"topic_id":"sport","question":"شنيّة الدولة اللي تعقدت فيها أوّل دورة أولمبية حديثة سنة 1896؟","answers":["اليونان","فرنسا","إيطاليا"],"fact":"الأولمبياد الحديث رجع لأثينا.","accepted":["Grèce","Greece"]},
{"n":94,"topic_id":"sport","question":"شكون مؤسّس الأولمبياد الحديث؟","answers":["بيار دي كوبرتان","ألفريد نوبل","جيسي أوين"],"fact":null,"accepted":["Pierre de Coubertin","Coubertin"]},
{"n":95,"topic_id":"sport","question":"شنيّة الرياضة اللي تتلعب بالريشة على شبكة مرتفعة؟","answers":["الباديمنتون","تنس الطاولة","التنس"],"fact":null,"accepted":["Badminton"]},
{"n":96,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت أولمبياد 2008؟","answers":["الصين","اليابان","اليونان"],"fact":"بكين استضافت أولمبياد 2008.","accepted":["Chine","China"]},
{"n":97,"topic_id":"sport","question":"شنيّة الدولة اللي استضافت أولمبياد 2016؟","answers":["البرازيل","الأرجنتين","المكسيك"],"fact":"الدورة تعقدت في ريو دي جانيرو.","accepted":["Brésil","Brazil"]},
{"n":98,"topic_id":"tunisie","question":"وقتاش صار إنقلاب 7 نوفمبر 1987 اللي وصّل بن علي للحكم؟","answers":["1987","1978","1992"],"fact":"بن علي تسلّم الحكم نهار 7 نوفمبر 1987 بعد ما أعلن عجز بورقيبة الصحّي.","accepted":[]},
{"n":99,"topic_id":"tunisie","question":"شنيّة الحلوى المقليّة اللي تتشرب في الشيرة و تتاكل في رمضان؟","answers":["الزلابية","الكسكسي","الشكشوكة"],"fact":null,"accepted":["Zlabia","Zlabiya"]},
{"n":100,"topic_id":"tunisie","question":"شنيّة النوع الموسيقي التقليدي التونسي اللي جاي من الأندلس؟","answers":["المالوف","الراي","السّامبا"],"fact":"المالوف من أقدم التراث الموسيقي الأندلسي اللي باقي حيّ في تونس.","accepted":["Malouf"]},
{"n":101,"topic_id":"tunisie","question":"شنيّة الولاية اللي تحتوي على سيدي بوسعيد؟","answers":["أريانة","منوبة","بن عروس"],"fact":"سيدي بوسعيد تابعة لولاية أريانة.","accepted":["Ariana"]},
{"n":102,"topic_id":"tunisie","question":"شنيّة الولاية اللي عاصمتها الكاف؟","answers":["الكاف","باجة","جندوبة"],"fact":null,"accepted":["Le Kef"]},
{"n":103,"topic_id":"tunisie","question":"شنيّة أكبر مدينة في تونس من حيث عدد السكّان؟","answers":["تونس العاصمة","صفاقس","سوسة"],"fact":null,"accepted":["Tunis"]},
{"n":104,"topic_id":"tunisie","question":"شنيّة الإسم الروماني متاع قابس؟","answers":["تاكابي","هادروميتوم","سوفيتولا"],"fact":"قابس كانت تسمّى «تاكابي» عند الرومان.","accepted":["Tacapae","Tacape"]},
{"n":105,"topic_id":"tunisie","question":"شنيّة الباب اللي يطلّ على المينا في المدينة العتيقة متاع تونس؟","answers":["باب البحر","باب سويقة","باب عليوة"],"fact":null,"accepted":["Bab el Bhar","Bab El Bahr"]},
{"n":106,"topic_id":"tunisie","question":"شنيّة الجار الغربي لتونس؟","answers":["الجزائر","ليبيا","مصر"],"fact":null,"accepted":["Algérie"]},
{"n":107,"topic_id":"tunisie","question":"شكون اللي تسمّى «المجاهد الأكبر»؟","answers":["الحبيب بورقيبة","صالح بن يوسف","زين العابدين بن علي"],"fact":"«المجاهد الأكبر» لقب بورقيبة في النضال من أجل الإستقلال.","accepted":["Bourguiba","Habib Bourguiba"]}
]
$lot$::jsonb) as x(n integer, topic_id text, question text, answers jsonb, fact text, accepted jsonb)
where exists (select 1 from public.topics t where t.id = x.topic_id)
  and not exists (
    select 1 from public.questions q
    where q.topic_id = x.topic_id and lower(btrim(q.question)) = lower(btrim(x.question))
  )
order by x.n;

-- Vérification : nombre de questions par thème après l'ajout
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id and q.status = 'published'
group by t.id, t.name, t.sort
order by t.sort;
