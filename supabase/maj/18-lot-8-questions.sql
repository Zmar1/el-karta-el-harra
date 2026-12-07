-- =====================================================================
--  Mise à jour n°18 — Lot « lot-8 » : 71 nouvelles questions
--  (cinema-musique 11, culture 12, geographie 11, sciences 12, sport 13, tunisie 12)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-8 » depuis contenu/lot-8/ : ne pas modifier à la main.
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
{"n":0,"topic_id":"cinema-musique","question":"شكون اللي أخرج فيلم «صمت القصور» سنة 1994؟","answers":["مفيدة التلاتلي","رضا الباهي","ناصر خمير"],"fact":"الفيلم هذا يحكي عن خدّامات قصر البايات و حياتهم المقهورة.","accepted":["Moufida Tlatli","Tlatli"]},
{"n":1,"topic_id":"cinema-musique","question":"شكون اللي أخرج فيلم «ريح السد» سنة 1986؟","answers":["نوري بوزيد","فريد بوغدير","عبد اللطيف بن عمّار"],"fact":null,"accepted":["Nouri Bouzid"]},
{"n":2,"topic_id":"cinema-musique","question":"شكون المغنية اللي غنّت «الأطلال»؟","answers":["أم كلثوم","فيروز","نجاة الصغيرة"],"fact":"أغنية «الأطلال» كلماتها لإبراهيم ناجي و ألحانها لرياض السنباطي.","accepted":["Oum Kalthoum","Umm Kulthum","Om Kalthoum"]},
{"n":3,"topic_id":"cinema-musique","question":"شكون اللي أخرج فيلم «الأب الروحي» سنة 1972؟","answers":["فرانسيس فورد كوبولا","مارتن سكورسيزي","ستانلي كوبريك"],"fact":"الفيلم فاز بأوسكار أحسن فيلم سنة 1973.","accepted":["Francis Ford Coppola","Coppola"]},
{"n":4,"topic_id":"cinema-musique","question":"شنوّة الجائزة الكبرى لمهرجان كان السينمائي؟","answers":["السعفة الذهبية","الأسد الذهبي","الدبّ الذهبي"],"fact":"الأسد الذهبي جائزة مهرجان البندقية، و الدبّ الذهبي جائزة مهرجان برلين.","accepted":["Palme d'or","Palme d'Or"]},
{"n":5,"topic_id":"cinema-musique","question":"شكون المخرج المصري اللي أخرج فيلم «المصير» سنة 1997؟","answers":["يوسف شاهين","صلاح أبو سيف","توفيق صالح"],"fact":"الفيلم هذا يحكي عن الفيلسوف ابن رشد.","accepted":["Youssef Chahine","Yousef Chahine","Chahine"]},
{"n":6,"topic_id":"cinema-musique","question":"شكون المؤلّف اللي كتب السيمفونية التاسعة و فيها «نشيد الفرح»؟","answers":["بيتهوفن","موتسارت","شوبان"],"fact":"السيمفونية التاسعة لبيتهوفن قدّمت أوّل مرّة سنة 1824 و فيها أصوات الكورال.","accepted":["Beethoven","Ludwig van Beethoven"]},
{"n":7,"topic_id":"cinema-musique","question":"شكون المخرج الأمريكي اللي أخرج «قائمة شندلر» سنة 1993؟","answers":["ستيفن سبيلبرغ","أورسون ويلز","جورج لوكاس"],"fact":"الفيلم فاز بسبعة أوسكارات منها أحسن فيلم سنة 1994.","accepted":["Steven Spielberg","Spielberg"]},
{"n":8,"topic_id":"cinema-musique","question":"شنوّة أوّل فيلم متحرّك طويل من إنتاج ديزني؟","answers":["سنو وايت","بينوكيو","بامبي"],"fact":"صدر سنة 1937 و كان أوّل فيلم متحرّك طويل لديزني.","accepted":["Snow White"]},
{"n":9,"topic_id":"cinema-musique","question":"شكون الممثّلة اللي لعبت دور كليوباترا في فيلم سنة 1963؟","answers":["إليزابيث تايلور","صوفيا لورين","مارلين مونرو"],"fact":"الفيلم كان من أغلى الإنتاجات في تاريخ السينما وقتها.","accepted":["Elizabeth Taylor","Liz Taylor"]},
{"n":10,"topic_id":"cinema-musique","question":"شكون المخرج التونسي اللي أخرج فيلم «حلفاوين» سنة 1990؟","answers":["فريد بوغدير","رضا الباهي","عبد اللطيف بن عمّار"],"fact":"الفيلم يحكي طفولة في المدينة العتيقة بتونس.","accepted":["Férid Boughedir","Ferid Boughedir","Boughedir"]},
{"n":11,"topic_id":"culture","question":"شكون كاتب رواية «الغريب»؟","answers":["ألبير كامو","جان بول سارتر","أندريه جيد"],"fact":"الرواية صدرت سنة 1942 و تعتبر من أهمّ أعمال الأدب الوجودي.","accepted":["Albert Camus","Camus"]},
{"n":12,"topic_id":"culture","question":"شنوّة الرواية الملحمية اللي كتبها تولستوي و تدور أحداثها أيام نابليون؟","answers":["الحرب و السلم","الأخوة كارامازوف","مدام بوفاري"],"fact":"الرواية هذي طويلة برشا و تحكي عن عائلات روسية في زمن الغزو الفرنسي.","accepted":["War and Peace"]},
{"n":13,"topic_id":"culture","question":"شكون اللي اخترع المطبعة بالحروف المتحرّكة في أوروبا حوالي سنة 1440؟","answers":["يوهانس غوتنبرغ","ليوناردو دافنشي","غاليليو غاليلي"],"fact":"المطبعة هذي خلّت الكتب تولّي في متناول الناس و غيّرت التعليم.","accepted":["Johannes Gutenberg","Gutenberg"]},
{"n":14,"topic_id":"culture","question":"شنوّة العملة الرسمية في سويسرا؟","answers":["الفرنك السويسري","الكرون السويدي","اليورو"],"fact":"سويسرا ماشي في الاتحاد الأوروبي، و عملتها مستقلّة عن اليورو.","accepted":["Franc suisse","CHF"]},
{"n":15,"topic_id":"culture","question":"شكون الفيلسوف اللي قال «أنا نفكّر، إذن أنا موجود»؟","answers":["ديكارت","كانط","هيغل"],"fact":"ديكارت صاغ هذي الفكرة في كتابه «مقال عن المنهج» سنة 1637.","accepted":["Descartes"]},
{"n":16,"topic_id":"culture","question":"شكون الرسّام الإسباني اللي رسم لوحة «غيرنيكا» سنة 1937؟","answers":["بيكاسو","دالي","غويا"],"fact":"اللوحة هذي رسمها بيكاسو بعد قصف مدينة غيرنيكا في الحرب الأهلية الإسبانية.","accepted":["Picasso","Pablo Picasso"]},
{"n":17,"topic_id":"culture","question":"شنوّة السنة اللي سقط فيها جدار برلين؟","answers":["1989","1991","1987"],"fact":"سقوط الجدار كان بداية نهاية الحرب الباردة، و توحيد ألمانيا صار سنة 1990.","accepted":[]},
{"n":18,"topic_id":"culture","question":"شنوّة اللغة الرسمية في البرازيل؟","answers":["البرتغالية","الإسبانية","الإنجليزية"],"fact":"البرازيل هي الدولة الوحيدة في أمريكا الجنوبية اللي لغتها الرسمية البرتغالية.","accepted":["Portugais","Portuguese"]},
{"n":19,"topic_id":"culture","question":"شنوّة المنظّمة الأممية اللي مقرّها في جنيف و تشرف على الأوبئة في العالم؟","answers":["منظّمة الصحة العالمية","منظّمة الأغذية و الزراعة","اليونسكو"],"fact":"المنظّمة هذي تأسّست سنة 1948، و مقرّها في جنيف.","accepted":["WHO","OMS"]},
{"n":20,"topic_id":"culture","question":"شكون الكاتب المصري اللي كتب رواية «أولاد حارتنا»؟","answers":["نجيب محفوظ","طه حسين","توفيق الحكيم"],"fact":"الرواية نُشرت أوّل مرّة في جريدة الأهرام سنة 1959، و منعت من النشر في كتاب في مصر لمدّة طويلة.","accepted":["Naguib Mahfouz","Mahfouz"]},
{"n":21,"topic_id":"culture","question":"شكون شاعر «الإلياذة» و «الأوديسا»؟","answers":["هوميروس","هيسيود","فيرجيل"],"fact":"الإلياذة و الأوديسا ملحمتان يونانيتان قديمتان تنسبان لهوميروس.","accepted":["Homer","Homère"]},
{"n":22,"topic_id":"culture","question":"شكون المؤلّف اللي كتب «الفصول الأربعة» الشهيرة؟","answers":["فيفالدي","هايدن","موتسارت"],"fact":"الفصول الأربعة أربعة كونشيرتوات للكمان، كتبها فيفالدي في القرن 18.","accepted":["Vivaldi","Antonio Vivaldi"]},
{"n":23,"topic_id":"geographie","question":"شنوّة أكبر بحيرة في أفريقيا من حيث المساحة؟","answers":["بحيرة فيكتوريا","بحيرة تنجانيقا","بحيرة تشاد"],"fact":"البحيرة هذي مقسّمة بين أوغندا و كينيا و تنزانيا.","accepted":["Victoria","Lake Victoria"]},
{"n":24,"topic_id":"geographie","question":"شنوّة عاصمة بوركينا فاسو؟","answers":["واغادوغو","باماكو","نيامي"],"fact":"باماكو عاصمة مالي، و نيامي عاصمة النيجر.","accepted":["Ouagadougou"]},
{"n":25,"topic_id":"geographie","question":"شنوّة عاصمة موريتانيا؟","answers":["نواكشوط","نواذيبو","داكار"],"fact":"نواذيبو ثاني أكبر مدينة في موريتانيا، و داكار عاصمة السنغال.","accepted":["Nouakchott"]},
{"n":26,"topic_id":"geographie","question":"شنوّة الدولة اللي عاصمتها ليلونغوي؟","answers":["مالاوي","زامبيا","موزمبيق"],"fact":"زامبيا عاصمتها لوساكا، و موزمبيق عاصمتها مابوتو.","accepted":["Malawi"]},
{"n":27,"topic_id":"geographie","question":"شنوّة المضيق اللي يفصل تونس عن إيطاليا؟","answers":["مضيق صقلية","مضيق جبل طارق","مضيق البوسفور"],"fact":"المضيق هذا يقسم البحر الأبيض المتوسط لحوضين، غربي و شرقي.","accepted":["Strait of Sicily","Canal de Sicile"]},
{"n":28,"topic_id":"geographie","question":"شنوّة الدولة اللي فيها جبل أكونكاغوا، أعلى قمّة في أمريكا الجنوبية؟","answers":["الأرجنتين","تشيلي","البيرو"],"fact":"أكونكاغوا يقع في مقاطعة مندوزا الأرجنتينية، قرب الحدود مع تشيلي.","accepted":["Argentine","Argentina"]},
{"n":29,"topic_id":"geographie","question":"شنوّة عاصمة كندا؟","answers":["أوتاوا","تورونتو","مونتريال"],"fact":"تورونتو أكبر مدينة في كندا، لكنها ماشي العاصمة.","accepted":["Ottawa"]},
{"n":30,"topic_id":"geographie","question":"شنوّة عاصمة أستراليا؟","answers":["كانبيرا","سيدني","ملبورن"],"fact":"سيدني أكبر مدينة في أستراليا، و الناس تظنّها العاصمة بزاف.","accepted":["Canberra"]},
{"n":31,"topic_id":"geographie","question":"شنوّة الدولة اللي فيها مدينة ماتشو بيتشو الأثرية؟","answers":["البيرو","بوليفيا","الإكوادور"],"fact":"ماتشو بيتشو مدينة بناها الإنكا في القرن 15 فوق جبال الأنديز.","accepted":["Peru","Pérou"]},
{"n":32,"topic_id":"geographie","question":"شنوّة أكبر جزيرة في البحر الأبيض المتوسط؟","answers":["صقلية","سردينيا","قبرص"],"fact":"صقلية تقع جنوب إيطاليا، و هي أكبر من سردينيا بقليل.","accepted":["Sicile","Sicily"]},
{"n":33,"topic_id":"geographie","question":"شنوّة المضيق اللي يفصل إسبانيا عن المغرب؟","answers":["مضيق جبل طارق","مضيق المانش","مضيق هرمز"],"fact":"أضيق نقطة في المضيق حوالي 14 كم.","accepted":["Gibraltar","Strait of Gibraltar"]},
{"n":34,"topic_id":"sciences","question":"شكون العالم اللي كتب كتاب «الجبر و المقابلة»؟","answers":["الخوارزمي","البيروني","ابن الهيثم"],"fact":"اسمه تحوّل لكلمة «ألغوريتم»، و هو من أسس علم الجبر.","accepted":["Al-Khwarizmi","Khwarizmi","al-Khawarizmi"]},
{"n":35,"topic_id":"sciences","question":"شكون اللي اكتشف البنسيلين سنة 1928؟","answers":["ألكسندر فلمنغ","لويس باستور","روبرت كوخ"],"fact":"فلمنغ لاحظ عفن قتل البكتيريا في طبق مخبري، و منها بدات المضادات الحيوية.","accepted":["Alexander Fleming","Fleming"]},
{"n":36,"topic_id":"sciences","question":"شنوّة العنصر الكيميائي اللي رمزه «Fe»؟","answers":["الحديد","النحاس","الفوسفور"],"fact":"الرمز جاي من الاسم اللاتيني «Ferrum».","accepted":["Fer","Iron"]},
{"n":37,"topic_id":"sciences","question":"قدّاش عظمة في جسم الإنسان البالغ تقريبا؟","answers":["206","212","180"],"fact":"العدد يتبدّل من شخص لآخر، لأن بعض العظام تتلاحم مع الوقت.","accepted":["206"]},
{"n":38,"topic_id":"sciences","question":"شنوّة الغاز اللي يمثّل أكبر نسبة في الهواء الجوّي؟","answers":["النيتروجين","الأكسجين","ثاني أكسيد الكربون"],"fact":"النيتروجين يمثّل حوالي 78 % من الهواء، و الأكسجين حوالي 21 %.","accepted":["Azote","Nitrogen","Nitrogène"]},
{"n":39,"topic_id":"sciences","question":"شكون العالم اللي اكتشف قانون الجاذبية الكونية؟","answers":["نيوتن","غاليليو","كبلر"],"fact":"نيوتن نشر القانون في كتابه «المبادئ» سنة 1687.","accepted":["Newton","Isaac Newton"]},
{"n":40,"topic_id":"sciences","question":"شنوّة الوحدة اللي تقاس بيها شدّة التيّار الكهربائي؟","answers":["الأمبير","الفولت","الأوم"],"fact":"الفولت يقيس فرق الجهد، و الأوم يقيس المقاومة.","accepted":["Ampère","Ampere"]},
{"n":41,"topic_id":"sciences","question":"شكون العالم العربي اللي ألّف كتاب «المناظر» في البصريات؟","answers":["ابن الهيثم","الكندي","الفارابي"],"fact":"الكتاب هذا أثّر على علماء أوروبا لقرون.","accepted":["Alhazen","Ibn al-Haytham","Ibn Al-Haitham"]},
{"n":42,"topic_id":"sciences","question":"شنوّة الفيتامين اللي يتكوّن في الجلد تحت أشعة الشمس؟","answers":["فيتامين د","فيتامين ج","فيتامين ك"],"fact":"الشمس تحفّز الجلد باش ينتج فيتامين د، و هو مهمّ لصحّة العظام.","accepted":["Vitamine D","Vitamin D"]},
{"n":43,"topic_id":"sciences","question":"شنوّة الوحدة اللي تقاس بيها الطاقة؟","answers":["الجول","الواط","النيوتن"],"fact":"الواط وحدة القدرة، و النيوتن وحدة القوّة.","accepted":["Joule"]},
{"n":44,"topic_id":"sciences","question":"شنوّة الأداة اللي تقيس الضغط الجوّي؟","answers":["البارومتر","الترمومتر","الهيغروميتر"],"fact":"الترمومتر يقيس الحرارة، و الهيغروميتر يقيس الرطوبة.","accepted":["Baromètre","Barometer"]},
{"n":45,"topic_id":"sciences","question":"شكون مؤلّف كتاب «القانون في الطب»؟","answers":["ابن سينا","الرازي","ابن النفيس"],"fact":"الكتاب ظلّ مرجعا في الطب في أوروبا لقرون.","accepted":["Avicenne","Ibn Sina","Avicenna"]},
{"n":46,"topic_id":"sport","question":"شكون المدرب اللي قاد البرازيل للفوز بكأس العالم سنة 2002؟","answers":["لويس فيليبي سكولاري","كارلوس ألبيرتو باريرا","ماريو زاغالو"],"fact":"سكولاري قاد البرازيل للفوز بالكأس في اليابان و كوريا الجنوبية.","accepted":["Scolari","Felipe Scolari","Luiz Felipe Scolari"]},
{"n":47,"topic_id":"sport","question":"شكون ربح الكرة الذهبية سنة 2018؟","answers":["لوكا مودريتش","كريستيانو رونالدو","محمد صلاح"],"fact":"مودريتش قاد كرواتيا للوصول لنهائي كأس العالم 2018.","accepted":["Luka Modric","Modric"]},
{"n":48,"topic_id":"sport","question":"شنوّة البلاد اللي احتضنت أوّل كأس عالم سنة 1930؟","answers":["أوروغواي","البرازيل","الأرجنتين"],"fact":"أوروغواي ربحت النسخة الأولى بعد ما هزمت الأرجنتين 4-2 في النهائي.","accepted":["Uruguay"]},
{"n":49,"topic_id":"sport","question":"شنوّة البلاد اللي احتضنت كأس العالم سنة 2010؟","answers":["جنوب إفريقيا","البرازيل","ألمانيا"],"fact":"2010 كانت أوّل مرّة تحتضن فيها إفريقيا كأس العالم.","accepted":["South Africa","Afrique du Sud"]},
{"n":50,"topic_id":"sport","question":"شنوّة المدينة اللي احتضنت الألعاب الأولمبية الصيفية سنة 1988؟","answers":["سيول","بكين","برشلونة"],"fact":"بكين احتضنت أولمبياد 2008، و برشلونة أولمبياد 1992.","accepted":["Seoul"]},
{"n":51,"topic_id":"sport","question":"شكون السبّاح التونسي اللي ربح الذهب في سباق 400 متر حرّة في أولمبياد طوكيو؟","answers":["أحمد الحفناوي","أسامة الملّوي","محمد غمّودي"],"fact":"الأولمبياد هذا تأجّل لسنة 2021 بسبب الجائحة.","accepted":["Ahmed Hafnaoui","Hafnaoui"]},
{"n":52,"topic_id":"sport","question":"شنوّة مدّة الشوط الواحد في مباراة كرة القدم الرسمية؟","answers":["45 دقيقة","40 دقيقة","50 دقيقة"],"fact":"المباراة كاملة 90 دقيقة، و بين الشوطين استراحة.","accepted":["45"]},
{"n":53,"topic_id":"sport","question":"قدّاش لاعب في الميدان من كل فريق في كرة اليد؟","answers":["7","6","5"],"fact":"الحارس واحد من السبعة في الميدان.","accepted":["Sept"]},
{"n":54,"topic_id":"sport","question":"قدّاش يبعد الماراطون الرسمي؟","answers":["42.195 كم","40 كم","45 كم"],"fact":"المسافة هذي ثبّتها الاتحاد الدولي لألعاب القوى سنة 1921.","accepted":["42,195 km","42.195 km"]},
{"n":55,"topic_id":"sport","question":"شنوّة البطولة اللي تلعب على التراب الأحمر في باريس؟","answers":["رولان غاروس","ويمبلدون","فلاشينغ ميدوز"],"fact":"ويمبلدون تلعب على العشب، و فلاشينغ ميدوز على الأرض الصلبة.","accepted":["Roland-Garros","Roland Garros","French Open"]},
{"n":56,"topic_id":"sport","question":"شكون اللاعب اللي عنده أكبر عدد من الألقاب على التراب الأحمر؟","answers":["رافائيل نادال","روجيه فيدرير","نوفاك جوكوفيتش"],"fact":"نادال ربح بطولة رولان غاروس 14 مرّة.","accepted":["Rafael Nadal","Nadal","Rafa Nadal"]},
{"n":57,"topic_id":"sport","question":"شكون المدرب اللي قاد إسبانيا للفوز بكأس العالم سنة 2010؟","answers":["فيسنتي دل بوسكي","لويس أراغونيس","لويس فان خال"],"fact":"دل بوسكي قاد إسبانيا للكأس في جنوب إفريقيا.","accepted":["Vicente del Bosque","Del Bosque"]},
{"n":58,"topic_id":"sport","question":"شنوّة المدينة اللي يتمركز فيها نادي يوفنتوس؟","answers":["تورينو","ميلانو","روما"],"fact":"يوفنتوس تأسّس في تورينو سنة 1897.","accepted":["Turin","Torino"]},
{"n":59,"topic_id":"tunisie","question":"شنوّة المعركة اللي غلب فيها حنّبعل الرومان بكمين في الضباب سنة 217 قبل الميلاد؟","answers":["معركة تراسيمان","معركة كاناي","معركة تريبيا"],"fact":"حنّبعل حاصر الجيش الروماني بين الجبل و البحيرة، و الضباب غطّى الكمين.","accepted":["Trasimene","Trasimeno"]},
{"n":60,"topic_id":"tunisie","question":"شنوّة المدينة اللي توفّى فيها العلّامة ابن خلدون سنة 1406؟","answers":["القاهرة","دمشق","فاس"],"fact":"ابن خلدون كتب المقدّمة و هو في قلعة ابن سلامة قبل ما يسافر للمشرق.","accepted":["Le Caire","Cairo"]},
{"n":61,"topic_id":"tunisie","question":"شنوّة الولاية اللي فيها الموقع الأثري الروماني دقّة؟","answers":["باجة","الكاف","سليانة"],"fact":"دقّة (ثوقة القديمة) مسجّلة في قائمة اليونسكو للتراث العالمي منذ 1997.","accepted":["Beja","Béja"]},
{"n":62,"topic_id":"tunisie","question":"شكون اللي أسّس القيروان و جامعها الكبير سنة 50 للهجرة؟","answers":["عقبة بن نافع","حسّان بن النعمان","موسى بن نصير"],"fact":"عقبة بن نافع اختار موقع القيروان قاعدة عسكرية للفتح الإسلامي في إفريقيا.","accepted":["Okba ibn Nafi","Oqba ibn Nafi","Uqba ibn Nafi"]},
{"n":63,"topic_id":"tunisie","question":"شنوّة التاريخ اللي تحصّلت فيه تونس على استقلالها من فرنسا؟","answers":["20 مارس 1956","3 جوان 1955","25 جويلية 1957"],"fact":"يوم 25 جويلية 1957 تعلنت الجمهورية و ولّى الحبيب بورقيبة أوّل رئيس لها.","accepted":[]},
{"n":64,"topic_id":"tunisie","question":"شكون المفكّر التونسي اللي ألّف كتاب «امرأتنا في الشريعة و المجتمع» سنة 1930؟","answers":["الطاهر الحدّاد","عبد العزيز الثعالبي","بيرم التونسي"],"fact":"الكتاب هذا أثار جدل كبير في زمانه و هاجمه كثير من الشيوخ.","accepted":["Tahar Haddad","Haddad"]},
{"n":65,"topic_id":"tunisie","question":"شنوّة الحلوى اللي تتحشّى بالتمر و تتعمل بالسميد و تنقع في العسل؟","answers":["المقروض","البقلاوة","الزلابية"],"fact":"المقروض حلوى تونسية تتقدّم خصوصا في العيد و الأعراس.","accepted":["Maqroudh","Makroud","Maqrout"]},
{"n":66,"topic_id":"tunisie","question":"شنوّة المعركة اللي هزم فيها سيبيون حنّبعل سنة 202 قبل الميلاد؟","answers":["زاما","كاناي","أكتيوم"],"fact":"زاما كانت آخر معركة كبرى لحنّبعل ضد الرومان، و بعدها قبلت قرطاج شروط الصلح.","accepted":["Zama"]},
{"n":67,"topic_id":"tunisie","question":"قدّاش يوصل علوّ جبل الشعانبي تقريبا بالمتر؟","answers":["1544 متر","1370 متر","1235 متر"],"fact":"الشعانبي أعلى جبل في تونس و يقع في ولاية القصرين.","accepted":["1544"]},
{"n":68,"topic_id":"tunisie","question":"شنوّة كان اسم مدينة قربة في العهد الروماني؟","answers":["كوربيس","نيابوليس","كلوبيا"],"fact":"كوربيس كانت مستعمرة رومانية على ساحل الوطن القبلي.","accepted":["Curubis"]},
{"n":69,"topic_id":"tunisie","question":"شكون الملك النوميدي اللي وحّد نوميديا و تحالف مع روما ضد قرطاج؟","answers":["ماسينيسا","سيفاكس","يوغرطة"],"fact":"ماسينيسا حكم قرابة 50 سنة و جعل سيرتا (قسنطينة اليوم) عاصمة لمملكته.","accepted":["Massinissa","Masinissa"]},
{"n":70,"topic_id":"tunisie","question":"شكون الملكة اللي تقول الأسطورة إنها أسّست قرطاج؟","answers":["عليسة","حنّبعل","حانون"],"fact":"حسب الرواية التقليدية، عليسة (ديدون) أسّست قرطاج قبل الرومان بقرون.","accepted":["Elissa","Dido","Didon"]}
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
