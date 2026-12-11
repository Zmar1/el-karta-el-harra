-- =====================================================================
--  Mise à jour n°13 — Lot « lot-7 » : 128 nouvelles questions
--  (alghaz 5, amthal 11, cinema-musique 14, culture 20, din 12, geographie 15, sciences 12, sport 24, tunisie 15)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-7 » depuis contenu/lot-7/ : ne pas modifier à la main.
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
{"n":0,"topic_id":"alghaz","question":"تعيش من غيرو و ما تشوفوش. شنوّة هو؟","answers":["الهوا","الشمس","الماء"],"fact":null,"accepted":["air","hawa"]},
{"n":1,"topic_id":"alghaz","question":"عندو قلب و ما يحسّش. شنوّة هو؟","answers":["الخسّة","الكرسي","الفرّان"],"fact":null,"accepted":["lettuce","laitue"]},
{"n":2,"topic_id":"alghaz","question":"يبكّيك و ما تحزنش. شنوّة هو؟","answers":["البصل","الفلفل","الطماطم"],"fact":null,"accepted":["onion","oignon"]},
{"n":3,"topic_id":"alghaz","question":"يكبر كي تنفخ فيه و ينقص كي تفتح فمو. شنوّة هو؟","answers":["البالون","الخبز","الكرة"],"fact":null,"accepted":["balloon"]},
{"n":4,"topic_id":"alghaz","question":"كل ما تقرب منو يبعد، و عمرك ما تلحقو. شنوّة هو؟","answers":["الأفق","الجبل","البحر"],"fact":null,"accepted":["horizon"]},
{"n":5,"topic_id":"amthal","question":"كمّل المثل: «الحبل على…»","answers":["الجرّار","الراس","النهار"],"fact":"معناه: الأمر يتطوّل و يجرّ لبعضو و ما يتسدّش.","accepted":[]},
{"n":6,"topic_id":"amthal","question":"كمّل المثل: «دوام الحال…»","answers":["من المحال","من الخيال","من الكمال"],"fact":"معناه: الأحوال تتبدّل، و لا شي يبقى على حاله.","accepted":[]},
{"n":7,"topic_id":"amthal","question":"كمّل المثل: «من جدّ…»","answers":["وجد","قعد","سكت"],"fact":"معناه: اللي يجتهد و يتعب بجدّ، يوصل للي يحب.","accepted":[]},
{"n":8,"topic_id":"amthal","question":"كمّل المثل: «رأس الحكمة…»","answers":["مخافة الله","حبّ الناس","الصمت"],"fact":"معناه: أصل الحكمة و الحكمة الكبيرة هي الخوف من ربّي.","accepted":[]},
{"n":9,"topic_id":"amthal","question":"كمّل المثل: «الجوع…»","answers":["كافر","ماكر","شاطر"],"fact":"معناه: الجوع يخلّي الإنسان يعمل حاجات ما يحبّهاش.","accepted":[]},
{"n":10,"topic_id":"amthal","question":"كمّل المثل: «الوقت كالسيف إن لم…»","answers":["تقطعه قطعك","تشغله يشغلك","تحرسه يحرسك"],"fact":"معناه: الوقت لو ما تستعملوش يضيّعك.","accepted":[]},
{"n":11,"topic_id":"amthal","question":"كمّل المثل: «إذا عرف السبب…»","answers":["بطل العجب","زاد الحزن","ضاع الأمل"],"fact":"معناه: لمّا تعرف علّة الشي، ما يبقاش غريب.","accepted":[]},
{"n":12,"topic_id":"amthal","question":"كمّل المثل: «من أمن العقوبة…»","answers":["أساء الأدب","ما فهم الدرس","ضيّع الوقت"],"fact":"معناه: اللي يتصوّر ما يتعاقبش يولّي يتجرّأ على الغلط.","accepted":[]},
{"n":13,"topic_id":"amthal","question":"كمّل المثل: «خير الأمور…»","answers":["أوسطها","أوّلها","آخرها"],"fact":"معناه: الاعتدال أحسن من التطرّف في كل شي.","accepted":[]},
{"n":14,"topic_id":"amthal","question":"كمّل المثل: «ما حكّ جلدك مثل…»","answers":["ظفرك","عصاك","حبلك"],"fact":"معناه: ما حدّ يحسّ بالحاجة كيف صاحبها.","accepted":[]},
{"n":15,"topic_id":"amthal","question":"كمّل المثل: «الصاحب…»","answers":["ساحب","غالب","طالب"],"fact":"معناه: الصاحب يجرّك لطريقو، فاختار صحابك مليح.","accepted":[]},
{"n":16,"topic_id":"cinema-musique","question":"شكون لعب دور «جاك سبارو» في سلسلة «قراصنة الكاريبي»؟","answers":["جوني ديب","بيرس بروسنان","أورلاندو بلوم"],"fact":null,"accepted":["Johnny Depp","Pirates of the Caribbean"]},
{"n":17,"topic_id":"cinema-musique","question":"شكون أخرج فيلم «الموت في البندقية»؟","answers":["لوكينو فيسكونتي","فيديريكو فليني","مايكل أنجلو أنطونيوني"],"fact":null,"accepted":["Luchino Visconti"]},
{"n":18,"topic_id":"cinema-musique","question":"شكون أخرج الجزء الأوّل من «هاري بوتر»؟","answers":["كريس كولومبس","ديفيد ييتس","بيتر جاكسون"],"fact":null,"accepted":["Chris Columbus","Harry Potter"]},
{"n":19,"topic_id":"cinema-musique","question":"شكون أخرج فيلم الرعب المأخوذ من رواية ستيفن كينغ سنة 1980؟","answers":["ستانلي كوبريك","ديفيد لينش","ريدلي سكوت"],"fact":null,"accepted":["Stanley Kubrick","The Shining"]},
{"n":20,"topic_id":"cinema-musique","question":"شكون مغنّي أغنية «Billie Jean»؟","answers":["مايكل جاكسون","برينس","إلفيس بريسلي"],"fact":null,"accepted":["Michael Jackson"]},
{"n":21,"topic_id":"cinema-musique","question":"شكون مغنّي أغنية «Imagine»؟","answers":["جون لينون","بول مكارتني","جورج هاريسون"],"fact":null,"accepted":["John Lennon"]},
{"n":22,"topic_id":"cinema-musique","question":"شكون لُقّبت بـ«كوكب الشرق»؟","answers":["أم كلثوم","فيروز","نجاة الصغيرة"],"fact":null,"accepted":["Oum Kalthoum"]},
{"n":23,"topic_id":"cinema-musique","question":"شكون كتب قصيدة «قارئة الفنجان»؟","answers":["نزار قباني","أحمد شوقي","محمود درويش"],"fact":null,"accepted":["Nizar Qabbani"]},
{"n":24,"topic_id":"cinema-musique","question":"شكون غنّى «عيش الفقراء» مع كلمات أحمد فؤاد نجم؟","answers":["الشيخ إمام","سيّد درويش","عبد الحليم حافظ"],"fact":null,"accepted":["Cheikh Imam","Ahmed Fouad Negm"]},
{"n":25,"topic_id":"cinema-musique","question":"شكون مثّل دور «المُدمّر» في سلسلة أفلام الخيال العلمي؟","answers":["آرنولد شوارزنيغر","سيلفستر ستالون","براد بيت"],"fact":null,"accepted":["Arnold Schwarzenegger","Terminator"]},
{"n":26,"topic_id":"cinema-musique","question":"شكون أخرج فيلم «ذهب مع الريح»؟","answers":["فيكتور فليمينغ","جورج كيوكر","وليام وايلر"],"fact":null,"accepted":["Victor Fleming","Gone with the Wind"]},
{"n":27,"topic_id":"cinema-musique","question":"شكون أخرج فيلم «الفك المفترس»؟","answers":["ستيفن سبيلبرغ","جورج لوكاس","جون كاربنتر"],"fact":null,"accepted":["Steven Spielberg","Jaws"]},
{"n":28,"topic_id":"cinema-musique","question":"شكون أخرج فيلم «الأرض» سنة 1969؟","answers":["يوسف شاهين","صلاح أبو سيف","كمال الشيخ"],"fact":null,"accepted":["Youssef Chahine"]},
{"n":29,"topic_id":"cinema-musique","question":"شكون أخرج فيلم «المومياء»؟","answers":["شادي عبد السلام","يوسف شاهين","توفيق صالح"],"fact":null,"accepted":["Shadi Abdel Salam"]},
{"n":30,"topic_id":"culture","question":"شكون كتب «مدام بوفاري»؟","answers":["غوستاف فلوبير","بلزاك","ستاندال"],"fact":null,"accepted":["Flaubert","Madame Bovary"]},
{"n":31,"topic_id":"culture","question":"شكون ألّف كتاب «إحياء علوم الدين»؟","answers":["الغزالي","ابن تيمية","النووي"],"fact":null,"accepted":["Al-Ghazali"]},
{"n":32,"topic_id":"culture","question":"شكون لُقّب بـ«أمير الشعراء»؟","answers":["أحمد شوقي","المتنبي","حافظ إبراهيم"],"fact":null,"accepted":["Ahmed Chawqi"]},
{"n":33,"topic_id":"culture","question":"شكون كتب مسرحية «هاملت»؟","answers":["شكسبير","موليير","تشيخوف"],"fact":null,"accepted":["Shakespeare"]},
{"n":34,"topic_id":"culture","question":"شكون كتب «قصة مدينتين»؟","answers":["تشارلز ديكنز","جين أوستن","برونتي"],"fact":null,"accepted":["Charles Dickens"]},
{"n":35,"topic_id":"culture","question":"شكون صمّم تمثال الحرية في نيويورك؟","answers":["فريدريك أوغست بارتولدي","ألكسندر إيفل","إيميل بيكار"],"fact":null,"accepted":["Bartholdi"]},
{"n":36,"topic_id":"culture","question":"شكون بنا معبد أبو سمبل؟","answers":["رمسيس الثاني","توت عنخ آمون","خوفو"],"fact":null,"accepted":["Ramses II"]},
{"n":37,"topic_id":"culture","question":"شكون بنا قصر فرساي؟","answers":["لويس الرابع عشر","نابليون بونابرت","لويس السادس عشر"],"fact":null,"accepted":["Louis XIV","Versailles"]},
{"n":38,"topic_id":"culture","question":"شنوّة القصر اللي بناه بنو نصر في غرناطة؟","answers":["الحمراء","الزهراء","الكازار"],"fact":null,"accepted":["Alhambra"]},
{"n":39,"topic_id":"culture","question":"شنوّة الجايزة الأدبية العالمية اللي تعطى في السويد؟","answers":["جايزة نوبل","جايزة بوكر","جايزة غونكور"],"fact":null,"accepted":["Prix Nobel"]},
{"n":40,"topic_id":"culture","question":"شكون صاحب سمفونية «القدر» الشهيرة؟","answers":["بيتهوفن","موزارت","شوبان"],"fact":null,"accepted":["Beethoven"]},
{"n":41,"topic_id":"culture","question":"شكون أمر بترجمة «الكتاب المقدّس» الإنجليزي المعروف بالنسخة الملكية؟","answers":["الملك جيمس الأوّل","لوثر","فولتير"],"fact":null,"accepted":["King James"]},
{"n":42,"topic_id":"culture","question":"شنوّة الآلة الموسيقية الشرقية اللي تتحسب أمّ العود؟","answers":["البربط","القانون","الناي"],"fact":"البربط سلف العود في الموسيقى العربية.","accepted":["Barbat"]},
{"n":43,"topic_id":"culture","question":"شكون كتب «الشيخ و البحر»؟","answers":["إرنست همنغواي","ويليام فوكنر","سكوت فيتزجيرالد"],"fact":null,"accepted":["Hemingway"]},
{"n":44,"topic_id":"culture","question":"شكون رسم لوحة «انطباع، شروق الشمس»؟","answers":["كلود مونيه","رينوار","سيزان"],"fact":null,"accepted":["Monet"]},
{"n":45,"topic_id":"culture","question":"شكون كتب «الخبز الحافي»؟","answers":["محمد شكري","الطاهر بن جلون","الطيب صالح"],"fact":null,"accepted":["Mohamed Choukri"]},
{"n":46,"topic_id":"culture","question":"شكون كتب «الزيني بركات»؟","answers":["جمال الغيطاني","نجيب محفوظ","إبراهيم الكوني"],"fact":null,"accepted":["Gamal al-Ghitani"]},
{"n":47,"topic_id":"culture","question":"شكون كتب «عصفور من الشرق»؟","answers":["توفيق الحكيم","يحيى حقي","عبد الرحمن منيف"],"fact":null,"accepted":["Tawfiq al-Hakim"]},
{"n":48,"topic_id":"culture","question":"شكون كتب «ثلاثية غرناطة»؟","answers":["رضوى عاشور","أحلام مستغانمي","سحر خليفة"],"fact":null,"accepted":["Radwa Ashour"]},
{"n":49,"topic_id":"culture","question":"شنوّة الكنيسة اللي صمّمها غاودي في برشلونة؟","answers":["كنيسة العايلة المقدّسة","كاتدرائية ميلانو","كنيسة سانت بول"],"fact":null,"accepted":["Sagrada Familia"]},
{"n":50,"topic_id":"din","question":"شكون الصحابي اللي لُقّب بـ«أسد الله»؟","answers":["حمزة بن عبد المطلب","علي بن أبي طالب","خالد بن الوليد"],"fact":null,"accepted":["Hamza ibn Abdel Muttalib"]},
{"n":51,"topic_id":"din","question":"شكون اللي كان كاتب الوحي للنبي؟","answers":["زيد بن ثابت","بلال بن رباح","أبو عبيدة بن الجرّاح"],"fact":null,"accepted":["Zayd ibn Thabit"]},
{"n":52,"topic_id":"din","question":"شنوّة السنة اللي صارت فيها الهجرة النبوية؟","answers":["622 ميلادية","610 ميلادية","630 ميلادية"],"fact":null,"accepted":["Hijra"]},
{"n":53,"topic_id":"din","question":"شنوّة الغزوة اللي انتصر فيها المسلمين أوّل مرّة سنة 2 للهجرة؟","answers":["بدر","أحد","حنين"],"fact":null,"accepted":["Badr"]},
{"n":54,"topic_id":"din","question":"شنوّة المسجد اللي فيه الكعبة؟","answers":["المسجد الحرام","المسجد النبوي","المسجد الأقصى"],"fact":null,"accepted":["Masjid al-Haram"]},
{"n":55,"topic_id":"din","question":"شنوّة المسجد اللي فيه قبر النبي صلّى الله عليه و سلّم؟","answers":["المسجد النبوي","المسجد الحرام","مسجد قباء"],"fact":null,"accepted":["Masjid an-Nabawi"]},
{"n":56,"topic_id":"din","question":"شنوّة المسجد اللي كان القبلة الأولى للمسلمين قبل الكعبة؟","answers":["المسجد الأقصى","المسجد الحرام","مسجد قباء"],"fact":null,"accepted":["Al-Aqsa"]},
{"n":57,"topic_id":"din","question":"شكون النبي اللي تولد بلا بو؟","answers":["عيسى","يحيى","يوسف"],"fact":null,"accepted":["Isa","Jesus"]},
{"n":58,"topic_id":"din","question":"شنوّة أكبر ذنب عند المسلمين؟","answers":["الشرك بالله","الكذب","الغيبة"],"fact":null,"accepted":["Shirk"]},
{"n":59,"topic_id":"din","question":"شنوّة الكتاب اللي يتحسب أصحّ كتاب حديث بعد القرآن عند أغلب العلماء؟","answers":["صحيح البخاري","سنن أبي داود","موطّأ مالك"],"fact":null,"accepted":["Sahih al-Bukhari"]},
{"n":60,"topic_id":"din","question":"شنوّة الأيام اللي تكون فيها ليلة القدر من رمضان؟","answers":["العشر الأواخر","العشر الأوائل","الأيام الأولى"],"fact":null,"accepted":[]},
{"n":61,"topic_id":"din","question":"شنوّة الجبل اللي نزل فيه الوحي أوّل مرّة؟","answers":["جبل النور","جبل أحد","جبل عرفات"],"fact":null,"accepted":["Hira"]},
{"n":62,"topic_id":"geographie","question":"شنوّة أطول نهر في إفريقيا؟","answers":["النيل","الكونغو","النيجر"],"fact":null,"accepted":["Nile"]},
{"n":63,"topic_id":"geographie","question":"شنوّة الدولة اللي عاصمتها أوسلو؟","answers":["النرويج","السويد","فنلندا"],"fact":null,"accepted":["Norvege","Oslo"]},
{"n":64,"topic_id":"geographie","question":"شنوّة الدولة اللي عاصمتها كمبالا؟","answers":["أوغندا","كينيا","تنزانيا"],"fact":null,"accepted":["Uganda","Kampala"]},
{"n":65,"topic_id":"geographie","question":"شنوّة الصحراء اللي في آسيا و تمتدّ في منغوليا و الصين؟","answers":["صحراء غوبي","صحراء الربع الخالي","صحراء تكلامكان"],"fact":null,"accepted":["Gobi"]},
{"n":66,"topic_id":"geographie","question":"شنوّة البحر اللي بين الجزيرة العربية و إفريقيا؟","answers":["البحر الأحمر","بحر العرب","بحر المرمرة"],"fact":null,"accepted":["Mer Rouge"]},
{"n":67,"topic_id":"geographie","question":"شنوّة القارّة اللي فيها أكبر عدد من الدول؟","answers":["إفريقيا","آسيا","أوروبا"],"fact":null,"accepted":["Afrique"]},
{"n":68,"topic_id":"geographie","question":"شنوّة المدينة اللي تسمّى «مدينة الضباب» في إنجلترا؟","answers":["لندن","مانشستر","ليفربول"],"fact":null,"accepted":["London"]},
{"n":69,"topic_id":"geographie","question":"شنوّة المدينة اللي فيها قبّة الصخرة؟","answers":["القدس","دمشق","عمّان"],"fact":null,"accepted":["Jerusalem"]},
{"n":70,"topic_id":"geographie","question":"شنوّة الدولة اللي عاصمتها براغ؟","answers":["التشيك","سلوفاكيا","النمسا"],"fact":null,"accepted":["Tchequie","Prague"]},
{"n":71,"topic_id":"geographie","question":"شنوّة النهر اللي تمرّ منّو بغداد؟","answers":["دجلة","الفرات","الكارون"],"fact":null,"accepted":["Tigre"]},
{"n":72,"topic_id":"geographie","question":"شنوّة الشلالات الأكبر في الجنوب الإفريقي بين زامبيا و زيمبابوي؟","answers":["شلالات فيكتوريا","نياغارا","إغواسو"],"fact":null,"accepted":["Victoria Falls"]},
{"n":73,"topic_id":"geographie","question":"شنوّة الشلالات اللي بين كندا و الولايات المتحدة؟","answers":["شلالات نياغارا","شلالات فيكتوريا","شلالات إغواسو"],"fact":null,"accepted":["Niagara"]},
{"n":74,"topic_id":"geographie","question":"شنوّة المحيط اللي بين أمريكا و أوروبا؟","answers":["المحيط الأطلسي","المحيط الهندي","المحيط المتجمّد الشمالي"],"fact":null,"accepted":["Atlantic"]},
{"n":75,"topic_id":"geographie","question":"شنوّة البلاد اللي فيها مدينة البتراء الأثرية؟","answers":["الأردن","سوريا","لبنان"],"fact":null,"accepted":["Jordan"]},
{"n":76,"topic_id":"geographie","question":"شنوّة الدولة اللي فيها برج خليفة؟","answers":["الإمارات","السعودية","قطر"],"fact":null,"accepted":["UAE"]},
{"n":77,"topic_id":"sciences","question":"شنوّة الكوكب اللي يسمّى «التوأم» للأرض في الحجم؟","answers":["الزهرة","المرّيخ","عطارد"],"fact":"الزهرة تقريبا بنفس حجم الأرض.","accepted":["Venus"]},
{"n":78,"topic_id":"sciences","question":"شنوّة وحدة قياس القوّة في النظام الدولي؟","answers":["نيوتن","جول","واط"],"fact":null,"accepted":["Newton"]},
{"n":79,"topic_id":"sciences","question":"شنوّة وحدة قياس الكهرباء (التيار)؟","answers":["أمبير","فولت","أوم"],"fact":null,"accepted":["Ampere"]},
{"n":80,"topic_id":"sciences","question":"شنوّة وحدة قياس الجهد الكهربائي؟","answers":["فولت","أمبير","أوم"],"fact":null,"accepted":["Volt"]},
{"n":81,"topic_id":"sciences","question":"شنوّة الجهاز اللي يقيس درجة الحرارة؟","answers":["الترمومتر","البارومتر","الهيغروميتر"],"fact":null,"accepted":["Thermometre"]},
{"n":82,"topic_id":"sciences","question":"شنوّة الجهاز اللي يقيس الضغط الجوّي؟","answers":["البارومتر","الترمومتر","الهيغروميتر"],"fact":null,"accepted":["Barometre"]},
{"n":83,"topic_id":"sciences","question":"شنوّة الجهاز اللي يقيس الرطوبة؟","answers":["الهيغروميتر","الترمومتر","البارومتر"],"fact":null,"accepted":["Hygrometre"]},
{"n":84,"topic_id":"sciences","question":"شنوّة العملية اللي تنتج بيها النباتات غذاءها بمساعدة الضوء؟","answers":["البناء الضوئي","التنفّس الخلوي","التبخّر"],"fact":null,"accepted":["Photosynthese"]},
{"n":85,"topic_id":"sciences","question":"شنوّة الجزء من الخلية اللي فيه الحمض النووي؟","answers":["النواة","الغشاء","الميتوكوندريا"],"fact":null,"accepted":["Noyau"]},
{"n":86,"topic_id":"sciences","question":"شنوّة الحمض اللي موجود في الخلّ؟","answers":["حمض الخليك","حمض الكبريتيك","حمض الكلوريدريك"],"fact":null,"accepted":["Acide acetique"]},
{"n":87,"topic_id":"sciences","question":"شنوّة الحيوان اللي يستعمل الصدى باش يتجه في الظلام؟","answers":["الخفاش","الحمامة","النسر"],"fact":null,"accepted":["Bat"]},
{"n":88,"topic_id":"sciences","question":"شنوّة الحمض اللي في الليمون؟","answers":["حمض الستريك","حمض الخليك","حمض الكبريتيك"],"fact":null,"accepted":["Citric acid"]},
{"n":89,"topic_id":"sport","question":"شنوّة المدينة اللي تحتضن ملعب «سان سيرو»؟","answers":["ميلانو","تورينو","روما"],"fact":null,"accepted":["Milan","San Siro"]},
{"n":90,"topic_id":"sport","question":"شنوّة ملعب فريق برشلونة الرسمي؟","answers":["كامب نو","سانتياغو برنابيو","ميستايا"],"fact":null,"accepted":["Camp Nou"]},
{"n":91,"topic_id":"sport","question":"شنوّة ملعب فريق ريال مدريد الرسمي؟","answers":["سانتياغو برنابيو","كامب نو","ميستايا"],"fact":null,"accepted":["Bernabeu","Santiago Bernabeu"]},
{"n":92,"topic_id":"sport","question":"شنوّة الملعب الوطني لإنجلترا في لندن؟","answers":["ويمبلي","أولد ترافورد","أنفيلد"],"fact":null,"accepted":["Wembley"]},
{"n":93,"topic_id":"sport","question":"شنوّة النادي الإنجليزي اللي يلعب في «أولد ترافورد»؟","answers":["مانشستر يونايتد","مانشستر سيتي","ليفربول"],"fact":null,"accepted":["Manchester United"]},
{"n":94,"topic_id":"sport","question":"شنوّة النادي اللي يلعب في «أنفيلد»؟","answers":["ليفربول","إيفرتون","تشيلسي"],"fact":null,"accepted":["Liverpool","Anfield"]},
{"n":95,"topic_id":"sport","question":"شنوّة الدولة اللي تنظّم دوري «السيري أ»؟","answers":["إيطاليا","إسبانيا","ألمانيا"],"fact":null,"accepted":["Italy","Serie A"]},
{"n":96,"topic_id":"sport","question":"شنوّة الدوري اللي فيه «البوندسليغا»؟","answers":["ألمانيا","إسبانيا","فرنسا"],"fact":null,"accepted":["Bundesliga"]},
{"n":97,"topic_id":"sport","question":"شنوّة الرياضة اللي تلعب بالمضرب و الكرة الصفرا؟","answers":["التنس","الكرة الطائرة","كرة اليد"],"fact":null,"accepted":["Tennis"]},
{"n":98,"topic_id":"sport","question":"شنوّة اللون اللي يشهّره الحكم باش يطرد لاعب من الملعب؟","answers":["الأحمر","الأصفر","الأخضر"],"fact":null,"accepted":["Carton rouge"]},
{"n":99,"topic_id":"sport","question":"شنوّة اللون اللي يشهّره الحكم كإنذار للاعب؟","answers":["الأصفر","الأحمر","الأزرق"],"fact":null,"accepted":["Carton jaune"]},
{"n":100,"topic_id":"sport","question":"شنوّة الحدث الرياضي الكبير اللي يتعمل كل 4 سنين و يجمع رياضيين من كل الدنيا؟","answers":["الألعاب الأولمبية","كأس إفريقيا","بطولة أوروبا"],"fact":null,"accepted":["Jeux olympiques"]},
{"n":101,"topic_id":"sport","question":"شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2000؟","answers":["سيدني","أتلانتا","بكين"],"fact":null,"accepted":["Sydney 2000"]},
{"n":102,"topic_id":"sport","question":"شنوّة الرياضة الأمريكية اللي تلعب بالمضرب و الكرة و فيها «الدايموند»؟","answers":["البيسبول","الكريكيت","الهوكي"],"fact":null,"accepted":["Baseball"]},
{"n":103,"topic_id":"sport","question":"شنوّة الرياضة اللي تلعب بالعصا و الكرة الصغيرة في الجليد؟","answers":["الهوكي على الجليد","الكريكيت","البولو"],"fact":null,"accepted":["Hockey"]},
{"n":104,"topic_id":"sport","question":"شنوّة الرياضة اللي معروفة بيها الهند و باكستان و إنجلترا و فيها «الويكيت» و «الأوفر»؟","answers":["الكريكيت","البيسبول","الرجبي"],"fact":null,"accepted":["Cricket"]},
{"n":105,"topic_id":"sport","question":"شنوّة المنتخب اللي ربح كأس إفريقيا للأمم سنة 2019 في مصر؟","answers":["الجزائر","السنغال","نيجيريا"],"fact":null,"accepted":["Algeria 2019"]},
{"n":106,"topic_id":"sport","question":"شنوّة البلاد اللي ربحت كأس العالم سنة 1998؟","answers":["فرنسا","البرازيل","إيطاليا"],"fact":null,"accepted":["France"]},
{"n":107,"topic_id":"sport","question":"شنوّة الملعب الأشهر في البرازيل و اللي احتضن نهائي 1950؟","answers":["ماراكانا","كامب نو","سان سيرو"],"fact":null,"accepted":["Maracana"]},
{"n":108,"topic_id":"sport","question":"شنوّة الدولة اللي احتضنت أولمبياد 1992؟","answers":["إسبانيا","فرنسا","إيطاليا"],"fact":null,"accepted":["Spain"]},
{"n":109,"topic_id":"sport","question":"شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 2004؟","answers":["أثينا","روما","باريس"],"fact":null,"accepted":["Athens"]},
{"n":110,"topic_id":"sport","question":"شنوّة المدينة اللي احتضنت ألعاب الأولمبياد الصيفية سنة 1996؟","answers":["أتلانتا","لوس أنجلوس","سيدني"],"fact":null,"accepted":["Atlanta"]},
{"n":111,"topic_id":"sport","question":"قدّاش ربع في ماتش كرة السلّة الرسمية؟","answers":["4","2","6"],"fact":null,"accepted":["Quatre"]},
{"n":112,"topic_id":"sport","question":"قدّاش شوط في ماتش كرة اليد الرسمية؟","answers":["2","3","4"],"fact":null,"accepted":["Two halves"]},
{"n":113,"topic_id":"tunisie","question":"شنوّة التاريخ اللي تنحّى فيه بن علي و سقط النظام؟","answers":["14 جانفي 2011","14 جويلية 2011","7 نوفمبر 2011"],"fact":null,"accepted":[]},
{"n":114,"topic_id":"tunisie","question":"شنوّة الأسرة اللي حكمت تونس من 1229 لين 1574؟","answers":["الحفصيين","الأغالبة","الزيريين"],"fact":null,"accepted":["Hafsides"]},
{"n":115,"topic_id":"tunisie","question":"شنوّة المدينة اللي كانت عاصمة الأغالبة؟","answers":["القيروان","المهدية","باجة"],"fact":null,"accepted":["Kairouan"]},
{"n":116,"topic_id":"tunisie","question":"شكون مؤسّس الأسرة الحسينية في تونس سنة 1705؟","answers":["حسين بن علي","أحمد باي","محمد الصادق باي"],"fact":null,"accepted":["Hussein ibn Ali"]},
{"n":117,"topic_id":"tunisie","question":"شنوّة المدينة اللي أسّسها الفاطميون سنة 916 على الساحل؟","answers":["المهدية","سوسة","المنستير"],"fact":null,"accepted":["Mahdia"]},
{"n":118,"topic_id":"tunisie","question":"شنوّة المدينة الساحلية اللي فيها واحة مشهورة قريبة من البحر؟","answers":["قابس","صفاقس","المهدية"],"fact":null,"accepted":["Gabes"]},
{"n":119,"topic_id":"tunisie","question":"شنوّة المدينة اللي معروفة بزيت الزيتون في الجنوب؟","answers":["صفاقس","الكاف","سليانة"],"fact":null,"accepted":["Sfax"]},
{"n":120,"topic_id":"tunisie","question":"شنوّة المدينة السياحية الشهيرة في الساحل الشمالي للوطن القبلي؟","answers":["الحمامات","نابل","المنستير"],"fact":null,"accepted":["Hammamet"]},
{"n":121,"topic_id":"tunisie","question":"شنوّة البلاد اللي تحدّ تونس من الجنوب الشرقي؟","answers":["ليبيا","الجزائر","مصر"],"fact":null,"accepted":["Libye"]},
{"n":122,"topic_id":"tunisie","question":"شنوّة الاتفاقية اللي فرضت الحماية الفرنسية على تونس سنة 1881؟","answers":["معاهدة باردو","معاهدة لندن","اتفاقية الجزائر"],"fact":null,"accepted":["Traite du Bardo"]},
{"n":123,"topic_id":"tunisie","question":"شنوّة الجزيرة اللي معروفة بالصيد و تضم جزيرتين مأهولين؟","answers":["قرقنة","جربة","زمبرة"],"fact":null,"accepted":["Kerkennah"]},
{"n":124,"topic_id":"tunisie","question":"شنوّة المنتوج اليدوي اللي معروفة بيه القيروان و ينسج بالصوف و الخيط؟","answers":["الزرابي","الحدادة","صناعة الجلد"],"fact":null,"accepted":["Zarbia"]},
{"n":125,"topic_id":"tunisie","question":"شنوّة اللغة اللي تتكلّم بيها أغلبية التونسيين في الحياة اليومية؟","answers":["الدارجة التونسية","الفرنسية","الأمازيغية"],"fact":null,"accepted":["Derja"]},
{"n":126,"topic_id":"tunisie","question":"شنوّة البحيرة المالحة اللي تطلّ عليها العاصمة تونس؟","answers":["بحيرة تونس","بحيرة إشكل","سبخة سيدي الهاني"],"fact":null,"accepted":["Lac de Tunis"]},
{"n":127,"topic_id":"tunisie","question":"شنوّة الجبل القريب من العاصمة تونس اللي فيه صخور و غابات؟","answers":["جبل بوقرنين","جبل الشعانبي","جبل ورغة"],"fact":null,"accepted":["Boukornine"]}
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
