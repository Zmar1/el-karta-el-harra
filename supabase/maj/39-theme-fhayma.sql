-- =====================================================================
--  Mise à jour n°39 — Nouveau thème « للفهايمية » (fhayma) : 32 questions
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/theme-to-sql.js fhayma » depuis js/topics/fhayma.js : ne pas modifier à la main.
--  SQL Editor → New query → coller tout le fichier → Run.
--  Ré-exécutable : le thème et les questions déjà présents dans la base ne sont pas modifiés.
-- =====================================================================
begin;

insert into public.topics (id, name, emoji, description, color1, color2, type, image, featured, ribbon,
                           sort, next_pos, created_at)
select x.id, x.name, x.emoji, x.description, x.color1, x.color2, x.type, x.image, x.featured, x.ribbon,
       x.sort, x.next_pos, now()
from jsonb_to_recordset($theme$
[
{"id":"fhayma","name":"للفهايمية","emoji":"🦉","description":"تصويرة فيها لغز: خمّم مليح قبل ما تجاوب، و بعد الجواب نفسّرولك الحلّ. ما يلقاها كان الفهّام!","color1":"#6A1B9A","color2":"#311B92","type":"quiz","image":null,"featured":false,"ribbon":"جديد ✨","sort":110,"next_pos":32}
]
$theme$::jsonb) as x(id text, name text, emoji text, description text, color1 text, color2 text, type text,
                    image text, featured boolean, ribbon text, sort integer, next_pos integer)
on conflict (id) do nothing;

insert into public.questions (id, topic_id, pos, question, answers, correct, fact, img, credit, accepted, typable,
                              status, published_at, created_at, updated_at)
select x.id, x.topic_id, x.pos, x.question,
       array(select e.v from jsonb_array_elements_text(x.answers) with ordinality as e(v, n) order by e.n),
       x.correct, x.fact, x.img, x.credit,
       array(select e.v from jsonb_array_elements_text(coalesce(x.accepted, '[]'::jsonb)) with ordinality as e(v, n)
             order by e.n),
       coalesce(x.typable, true), 'published', now(), now(), now()
from jsonb_to_recordset($theme$
[
{"id":"fhayma-0","topic_id":"fhayma","pos":0,"question":"كل شكل عندو قيمة. ركّز مليح في التصويرة: قدّاش يعطي السطر الأخير؟","answers":["13","16","15"],"correct":0,"fact":"البرتقالة = 10 (⁦10 + 10 + 10 = 30⁩). زوز فلفلات = 4، يعني الفلفلة = 2 (⁦10 + 4 + 4 = 18⁩). زوز تمرات = 2، يعني التمرة = 1 (⁦4 − 2 = 2⁩). أمّا في السطر الأخير فمّا تمرة وحدة و فلفلة وحدة: ⁦1 + 10 + 2 = 13⁩. اللي ما ردّش بالو يلقى 16!","img":"img/puzzles/fruits.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-1","topic_id":"fhayma","pos":1,"question":"تصويرة باركينغ من الفوق. الكرهبة واقفة على رقم مخبّي: شنوّة هو؟","answers":["87","78","90"],"correct":0,"fact":"قلّب التصويرة بالمقلوب، كيما يشوفها اللي داخل بالكرهبة: الأرقام تولّي ⁦86, ?, 88, 89, 90, 91⁩. يعني الرقم المخبّي هو 87 (و من الجيهة هاذي يتقرا ⁦L8⁩).","img":"img/puzzles/parking.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-2","topic_id":"fhayma","pos":2,"question":"العملية هاذي غالطة. كيفاش تولّي صحيحة كان تحرّك عود وقيد واحد برك؟","answers":["⁦9 − 7 = 2⁩","⁦5 + 1 = 6⁩","⁦3 + 7 = 10⁩"],"correct":0,"fact":"هزّ العود الواقف متاع «+» فتولّي «−»، و حطّو في الـ5 على اليمين من فوق فتولّي 9: ⁦9 − 7 = 2⁩ ✔️","img":"img/puzzles/matches.svg","credit":null,"accepted":[],"typable":false},
{"id":"fhayma-3","topic_id":"fhayma","pos":3,"question":"التروس الثلاثة مشبوكين في بعضهم. الأزرق يدور مع عقارب الساعة: الأحمر كيفاش يدور؟","answers":["ما يدورش: الكل يتبلوكاو","مع عقارب الساعة","عكس عقارب الساعة"],"correct":0,"fact":"زوز تروس مشبوكين ديما يدورو عكس بعضهم. الأزرق مع العقارب ← الأصفر عكسها ← الأحمر لازم يدور معاها… أمّا الأحمر مشبوك زادة في الأزرق، يعني لازم يدور عكسو! ما ينجّمش يدور في زوز اتّجاهات: التروس الكل يتبلوكاو. (3 تروس في دورة ما يدوروش، أمّا 4 يدورو عادي)","img":"img/puzzles/gears-3.svg","credit":null,"accepted":[],"typable":false},
{"id":"fhayma-4","topic_id":"fhayma","pos":4,"question":"الترس رقم 1 يدور مع عقارب الساعة. الترس رقم 6 كيفاش يدور؟","answers":["عكس عقارب الساعة","مع عقارب الساعة","ما يدورش"],"correct":0,"fact":"كل ترس يدوّر اللي حذاه بالعكس: 1 مع العقارب، 2 عكسها، 3 معاها، 4 عكسها، 5 معاها، 6 عكسها. القاعدة: الفردي يدور كيف الأوّل، و الزوجي بالعكس.","img":"img/puzzles/gears-6.svg","credit":null,"accepted":[],"typable":false},
{"id":"fhayma-5","topic_id":"fhayma","pos":5,"question":"الماء يطيح في الكاس 1، و الجعبة اللي عليها ✖ مسدودة. أناهو الكاس اللي يتعبّى للآخر قبل الكل؟","answers":["الكاس 2","الكاس 4","الكاس 5"],"correct":0,"fact":"الماء يخرج من الكاس 1 من الجعبة اللوطانية (اللي على اليسار) و يمشي للكاس 2. و الكاس 2 الجعبة متاعو مسدودة، يعني ما يفرغش في الـ4: يتعبّى للآخر قبل الكل. الجعبة العالية (للـ3 و الـ5) ما يوصلها الماء كان من بعد.","img":"img/puzzles/glasses.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-6","topic_id":"fhayma","pos":6,"question":"قدّاش من مثلّث تنجّم تلقى في التصويرة؟","answers":["12","9","6"],"correct":0,"fact":"من الفوق لين للخطّ الأفقي فمّا 6 مثلّثات: 3 صغار، و 2 كل واحد من زوز، و واحد من الثلاثة. و مع الخطّ اللوطاني تتعاود نفس الحكاية: 6 مثلّثات كبار. المجموع ⁦6 + 6 = 12⁩.","img":"img/puzzles/triangles.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-7","topic_id":"fhayma","pos":7,"question":"قدّاش من مربّع تشوف في التصويرة؟","answers":["14","9","10"],"correct":0,"fact":"9 مربّعات صغار، و 4 مربّعات متاع ⁦2 × 2⁩، و مربّع كبير متاع ⁦3 × 3⁩: ⁦9 + 4 + 1 = 14⁩.","img":"img/puzzles/squares.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-8","topic_id":"fhayma","pos":8,"question":"الساعة 3 و ربع. قدّاش الزاوية بين العقرب الكبير و العقرب الصغير؟","answers":["7.5 درجة","0 درجة","15 درجة"],"correct":0,"fact":"العقرب الكبير على 3 بالضبط، أمّا الصغير ما يقعدش على 3: في ربع ساعة يمشي ربع الطريق بين 3 و 4. بين كل رقمين 30 درجة (⁦360 ÷ 12⁩)، و ربعها 7.5 درجة.","img":"img/puzzles/clock.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-9","topic_id":"fhayma","pos":9,"question":"في الزهر، كل زوز وجوه متقابلين مجموعهم 7. قدّاش مجموع الوجوه المخبّية: اللي بين الزهرات و اللي تحت؟","answers":["16","21","14"],"correct":0,"fact":"كل زهرة فيها وجه فوق و وجه تحت مجموعهم 7، يعني 3 زهرات = 21. من الـ6 وجوه هاذوما ما تشوف كان واحد: الـ5 اللي فوق. المخبّي: ⁦21 − 5 = 16⁩.","img":"img/puzzles/dice.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-10","topic_id":"fhayma","pos":10,"question":"كي كان عمري 6 سنين، أختي كان عمرها نصّ عمري. توّا عمري 70 سنة: قدّاش عمر أختي؟","answers":["67","35","64"],"correct":0,"fact":"كي كان عمري 6، أختي كان عمرها 3: يعني أصغر منّي بـ3 سنين، و الفرق هذا ما يتبدّل عمرو. توّا عندي 70 ← هي عندها 67. اللي يقسم 70 على زوز يطيح في الفخّ!","img":"img/puzzles/ages.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-11","topic_id":"fhayma","pos":11,"question":"كسكروت و قازوزة بـ5.500 د. الكسكروت أغلى من القازوزة بـ5 دينارات بالضبط. قدّاش سوم القازوزة؟","answers":["250 مليم","500 مليم","1 دينار"],"correct":0,"fact":"الجواب اللي يجي في البال هو 500 مليم… أمّا ساعتها الكسكروت يكون بـ5.500 د و المجموع 6 دينارات! الصحيح: القازوزة بـ250 مليم و الكسكروت بـ5.250 د: الفرق 5 د بالضبط، و المجموع 5.500 د.","img":"img/puzzles/sandwich.svg","credit":null,"accepted":["0.250 د","250 millimes"],"typable":true},
{"id":"fhayma-12","topic_id":"fhayma","pos":12,"question":"ببّوش طاح في بير عمقو 10 متر. كل نهار يطلع 3 متر، و كل ليل يهبط 2 متر. في قدّاش من نهار يخرج من البير؟","answers":["8 أيّام","10 أيّام","7 أيّام"],"correct":0,"fact":"كل نهار و ليلة يربح متر واحد: بعد 7 أيّام و 7 ليالي يكون في 7 متر. في النهار الثامن يطلع 3 متر ← يوصل لـ10 و يخرج قبل ما يجي الليل و يهبط. ما يستحقّش 10 أيّام!","img":"img/puzzles/snail.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-13","topic_id":"fhayma","pos":13,"question":"راعي عندو 17 علّوش. ماتو الكل كان 9. قدّاش بقالو من علّوش؟","answers":["9","8","17"],"correct":0,"fact":"«ماتو الكل كان 9» معناها ماتو الكل إلا 9: يعني بقالو 9 علالش. اللي يحسب ⁦17 − 9 = 8⁩ طاح في الفخّ!","img":"img/puzzles/sheep.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-14","topic_id":"fhayma","pos":14,"question":"في سباق جري، فتّ اللي في البلاصة الثانية. توّا إنتي في أناهي بلاصة؟","answers":["الثاني","الأوّل","الثالث"],"correct":0,"fact":"كي تفوت الثاني تاخو بلاصتو: تولّي إنتي الثاني، و هو يرجع الثالث. باش تولّي الأوّل لازمك تفوت الأوّل!","img":"img/puzzles/race.svg","credit":null,"accepted":["2","ثاني","الثانية","deuxième","2ème","second"],"typable":true},
{"id":"fhayma-15","topic_id":"fhayma","pos":15,"question":"باش تقصّ خشبة لـ3 طراف تستحقّ 6 دقايق. قدّاش تستحقّ باش تقصّها لـ6 طراف؟","answers":["15 دقيقة","12 دقيقة","18 دقيقة"],"correct":0,"fact":"باش تعمل 3 طراف تقصّ زوز مرّات برك ← كل قصّة 3 دقايق. باش تعمل 6 طراف تستحقّ 5 قصّات: ⁦5 × 3 = 15⁩ دقيقة.","img":"img/puzzles/log.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-16","topic_id":"fhayma","pos":16,"question":"سياج طولو 20 متر. تحبّ تحطّ عمود كل 2 متر، من الأوّل للآخر. قدّاش من عمود يلزمك؟","answers":["11","10","9"],"correct":0,"fact":"⁦20 ÷ 2 = 10⁩ مسافات بين العمدان. أمّا العمدان ديما زايدين بواحد على المسافات (عمود في البداية و عمود في الآخر): ⁦10 + 1 = 11⁩.","img":"img/puzzles/fence.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-17","topic_id":"fhayma","pos":17,"question":"5 خبّازة يطيّبو 5 خبزات طابونة في 5 دقايق. 100 خبّاز، قدّاش يستحقّو باش يطيّبو 100 خبزة؟","answers":["5 دقايق","100 دقيقة","20 دقيقة"],"correct":0,"fact":"كل خبّاز يطيّب خبزة وحدة في 5 دقايق. 100 خبّاز يخدمو الكل في نفس الوقت، كل واحد خبزتو: 100 خبزة في 5 دقايق برك.","img":"img/puzzles/bakers.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-18","topic_id":"fhayma","pos":18,"question":"في جابية، الطحالب كل نهار تولّي الضعف. في 30 يوم غطّات الجابية الكل. في أناهو نهار كانت مغطّية نصّها؟","answers":["النهار 29","النهار 15","النهار 28"],"correct":0,"fact":"خاطرها تولّي الضعف كل نهار: نهار قبل ما تغطّي الجابية الكل، كانت مغطّية النصّ. يعني النهار 29، موش 15!","img":"img/puzzles/algae.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-19","topic_id":"fhayma","pos":19,"question":"في الظلمة، عندك في التيروار 10 كلاسط كحل و 10 بيض مخلّطين. قدّاش أقلّ عدد لازمك تهزّ باش تكون متأكّد اللي عندك زوز من نفس اللون؟","answers":["3","2","11"],"correct":0,"fact":"كان تهزّ 2، ينجّمو يطلعو واحد كحل و واحد أبيض. أمّا الثالث، مهما كان لونو، يعمل زوز مع واحد منهم. يعني 3 تكفي.","img":"img/puzzles/socks.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-20","topic_id":"fhayma","pos":20,"question":"سامي عندو 3 خوات بنات، و كل أخت عندها خو واحد برك. قدّاش من صغير في العايلة؟","answers":["4","7","6"],"correct":0,"fact":"الخو الوحيد متاع كل أخت… هو سامي بيدو! يعني في العايلة سامي و 3 بنات: 4 صغار، موش ⁦3 + 3 + 1⁩.","img":"img/puzzles/family.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-21","topic_id":"fhayma","pos":21,"question":"فلوكة في المرسى، و سلّم معلّق على جنبها: 5 درجات فوق الماء، و بين درجة و درجة 20 صنتي. البحر يطلع 20 صنتي كل ساعة. بعد 3 سوايع، قدّاش من درجة تبقى فوق الماء؟","answers":["5 درجات","زوز درجات","ولا درجة"],"correct":0,"fact":"الفلوكة تعوم فوق الماء: كي يطلع البحر، تطلع هي و السلّم معاها. يعني ديما 5 درجات فوق الماء!","img":"img/puzzles/boat.svg","credit":null,"accepted":["5","خمسة","نفس العدد","نفس الشي"],"typable":true},
{"id":"fhayma-22","topic_id":"fhayma","pos":22,"question":"الميزانين الأوّلين متوازنين. قدّاش من مربّع يلزم في بلاصة «?» باش الميزان الثالث يتوازن زادة؟","answers":["9","6","7"],"correct":0,"fact":"في الميزان 1: زوز دايرات = 4 مثلّثات، يعني الدايرة = 2 مثلّثات. في الميزان 2: المثلّث = 3 مربّعات. في الميزان 3: دايرة + مثلّث = 3 مثلّثات = ⁦3 × 3 = 9⁩ مربّعات.","img":"img/puzzles/scales.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-23","topic_id":"fhayma","pos":23,"question":"المثلّثات الثلاثة ماشين بنفس القاعدة. شنوّة الرقم اللي في بلاصة «?»؟","answers":["23","33","25"],"correct":0,"fact":"في كل مثلّث: نضربو الزوز اللي لوطة و ننقّصو اللي فوق: ⁦4 × 5 − 3 = 17⁩، ⁦6 × 3 − 2 = 16⁩، يعني ⁦7 × 4 − 5 = 23⁩.","img":"img/puzzles/number-triangles.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-24","topic_id":"fhayma","pos":24,"question":"في الهرم هذا، كل حجرة فيها مجموع الزوز حجرات اللي تحتها. شنوّة الرقم المخبّي في «?»؟","answers":["5","6","4"],"correct":0,"fact":"جرّب بـ5: ⁦3 + 5 = 8⁩، ⁦5 + 4 = 9⁩، ⁦4 + 1 = 5⁩. من بعد ⁦8 + 9 = 17⁩ و ⁦9 + 5 = 14⁩، و الفوق ⁦17 + 14 = 31⁩ ✔️. بـ4 ولا بـ6 ما تلقاش 31.","img":"img/puzzles/pyramid.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-25","topic_id":"fhayma","pos":25,"question":"في المربّع هذا، كل سطر و كل عمود و كل قطر مجموعو 15. شنوّة الرقم في بلاصة «?»؟","answers":["6","8","4"],"correct":0,"fact":"العمود اللي في الوسط: ⁦15 − 5 − 3 = 7⁩ (الخانة اللي فوق). من بعد السطر الفوقاني: ⁦15 − 2 − 7 = 6⁩. و هاو المربّع كامل: ⁦2 7 6 / 9 5 1 / 4 3 8⁩.","img":"img/puzzles/magic-square.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-26","topic_id":"fhayma","pos":26,"question":"شنوّة الرقم اللي يكمّل السلسلة؟","answers":["42","40","36"],"correct":0,"fact":"الفرق بين كل رقم و اللي بعدو يكبر بـ2: ⁦+4, +6, +8, +10⁩… و الجاي ⁦+12⁩: ⁦30 + 12 = 42⁩. (و زادة: ⁦1×2, 2×3, 3×4, 4×5, 5×6, 6×7⁩)","img":"img/puzzles/sequence.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-27","topic_id":"fhayma","pos":27,"question":"الأرقام في العجلة ماشية بقاعدة. شنوّة الرقم اللي في بلاصة «?»؟","answers":["9","8","12"],"correct":0,"fact":"كل رقم يقابلو رقم قدّو 3 مرّات: قدّام الـ2 فمّا 6، و قدّام الـ5 فمّا 15، يعني قدّام الـ3 لازم 9.","img":"img/puzzles/wheel.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-28","topic_id":"fhayma","pos":28,"question":"في كل سطر، الزوز أرقام اللوّلين يعطيو الثالث بنفس القاعدة. شنوّة الرقم الناقص؟","answers":["40","48","36"],"correct":0,"fact":"كل رقم نضربوه في روحو و نجمعو: ⁦1 + 9 = 10⁩، ⁦16 + 1 = 17⁩، ⁦9 + 25 = 34⁩، يعني ⁦4 + 36 = 40⁩.","img":"img/puzzles/number-grid.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-29","topic_id":"fhayma","pos":29,"question":"كل خيط يربط طفل بحاجة. شكون فيهم يوصل للكادو؟","answers":["مريم","سامي","يوسف"],"correct":0,"fact":"تبّع الخيط اللي يبدا من مريم (في الوسط): يمشي لليمين، يدور، و يرجع لليسار حتّى يوصل للكادو. سامي اللي فوقو بالضبط، خيطو يمشي لليمين. الخيوط تتقاطع باش تلخبطك، أمّا كل خيط يكمّل ديما في نفس الاتّجاه.","img":"img/puzzles/strings.svg","credit":null,"accepted":["Meriem","Mariem","Maryam","Mariam"],"typable":true},
{"id":"fhayma-30","topic_id":"fhayma","pos":30,"question":"سوم صبّاط 100 د. زادو فيه 50%، و من بعد نقّصو 50% من السوم الجديد. قدّاش ولّى سومو؟","answers":["75 د","100 د","50 د"],"correct":0,"fact":"⁦100 + 50% = 150⁩ د. أمّا الـ50% اللي نقّصوها تتحسب على 150 موش على 100: نصّ 150 هو 75. يعني ⁦150 − 75 = 75⁩ د: أرخص من الأوّل!","img":"img/puzzles/price.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-31","topic_id":"fhayma","pos":31,"question":"قدّاش من شهر في العام فيه 28 يوم؟","answers":["12","1","6"],"correct":0,"fact":"الشهور الكل فيهم 28 يوم على الأقلّ! فيفري هو الوحيد اللي ما فيهش أكثر، أمّا جانفي (31) و أفريل (30) و البقيّة… الكل فيهم 28 يوم و زيد.","img":"img/puzzles/months.svg","credit":null,"accepted":[],"typable":true}
]
$theme$::jsonb) as x(id text, topic_id text, pos integer, question text, answers jsonb, correct smallint,
                    fact text, img text, credit text, accepted jsonb, typable boolean)
on conflict (id) do nothing;

-- La prochaine question ajoutée (page admin ou lot) prend la position suivante
update public.topics t
set next_pos = greatest(t.next_pos, (select coalesce(max(q.pos), -1) + 1 from public.questions q where q.topic_id = t.id))
where t.id = 'fhayma';

commit;

-- Vérification
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id
where t.id = 'fhayma'
group by t.id, t.name;
