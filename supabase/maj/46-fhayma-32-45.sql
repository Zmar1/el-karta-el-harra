-- =====================================================================
--  Mise à jour n°46 — Thème « إختبر ذكاءك » (fhayma) : 14 nouvelles questions (fhayma-32 à fhayma-45)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/theme-to-sql.js fhayma --depuis 32 » depuis js/topics/fhayma.js : ne pas modifier à la main.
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
{"id":"fhayma","name":"إختبر ذكاءك","emoji":"🦉","description":"تصويرة فيها لغز: خمّم مليح قبل ما تجاوب، و بعد الجواب نفسّرولك الحلّ. ما يلقاها كان الفهّام!","color1":"#6A1B9A","color2":"#311B92","type":"quiz","image":null,"featured":false,"ribbon":"جديد ✨","active":true,"sort":110,"next_pos":46}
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
{"id":"fhayma-32","topic_id":"fhayma","pos":32,"question":"في السطر هذا، كل كارطة عندها علاقة بالزوز اللي قبلها. شنوّة الرقم اللي لازم يكون في بلاصة «?»؟","answers":["13","11","16"],"correct":0,"fact":"كل رقم هو مجموع الزوز اللي قبلو: ⁦1 + 1 = 2⁩، ⁦1 + 2 = 3⁩، ⁦2 + 3 = 5⁩، ⁦3 + 5 = 8⁩، يعني ⁦5 + 8 = 13⁩. السلسلة هاذي معروفة باسم «سلسلة فيبوناتشي».","img":"img/puzzles/fibonacci.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-33","topic_id":"fhayma","pos":33,"question":"5 صحاب تلاقاو، و كل واحد سلّم على كل واحد من البقيّة مرّة وحدة برك. قدّاش من سلام صار في الجملة؟","answers":["10","20","25"],"correct":0,"fact":"كل واحد يسلّم على 4: ⁦5 × 4 = 20⁩… أمّا كل سلام فيه زوز، يعني كل سلام تحسب مرّتين! ⁦20 ÷ 2 = 10⁩ سلامات.","img":"img/puzzles/handshakes.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-34","topic_id":"fhayma","pos":34,"question":"ساعة الحيط دقّت 6 دقّات في 5 ثواني (من أوّل دقّة لآخر دقّة). باش تدقّ 12 دقّة، قدّاش تستحقّ؟","answers":["11 ثانية","10 ثواني","12 ثانية"],"correct":0,"fact":"بين 6 دقّات فمّا 5 فراغات برك: كل فراغ ثانية. و 12 دقّة فيهم 11 فراغ، يعني 11 ثانية، موش 10!","img":"img/puzzles/bell.svg","credit":null,"accepted":["11","11 ثواني","11 s"],"typable":true},
{"id":"fhayma-35","topic_id":"fhayma","pos":35,"question":"الأمّ عمرها 40 عام و بنتها عمرها 10. بعد قدّاش من عام يولّي عمر الأمّ قدّ عمر بنتها زوز مرّات؟","answers":["20 عام","10 سنين","15 عام"],"correct":0,"fact":"الفرق بيناتهم ديما 30 عام. بعد 20 عام: البنت يولّي عندها ⁦10 + 20 = 30⁩ و الأمّ ⁦40 + 20 = 60⁩، و ⁦60 = 2 × 30⁩ ✔️","img":"img/puzzles/mother.svg","credit":null,"accepted":["20","20 سنة","20 سنين","20 ans"],"typable":true},
{"id":"fhayma-36","topic_id":"fhayma","pos":36,"question":"ترينو طولو 100 متر يمشي بـ10 متر في الثانية. تونال طولو 200 متر: قدّاش يستحقّ من وقت يدخل راسو حتّى يخرج آخرو؟","answers":["30 ثانية","20 ثانية","10 ثواني"],"correct":0,"fact":"باش يخرج آخر الترينو، لازم راسو يقطع التونال الكل (200 متر) و زيد طول الترينو (100 متر): ⁦200 + 100 = 300⁩ متر، يعني ⁦300 ÷ 10 = 30⁩ ثانية.","img":"img/puzzles/tunnel.svg","credit":null,"accepted":["30","30 ثواني","30 s"],"typable":true},
{"id":"fhayma-37","topic_id":"fhayma","pos":37,"question":"في عمارة، الدروج الكل كيف كيف. من الطابق الأوّل للطابق الثالث تطلع 40 درجة. قدّاش من درجة تطلع من الطابق الأوّل للطابق السادس؟","answers":["100","120","80"],"correct":0,"fact":"من الأوّل للثالث موش 3 طلعات، هوما زوز برك: ⁦40 ÷ 2 = 20⁩ درجة في كل طلعة. من الأوّل للسادس 5 طلعات: ⁦5 × 20 = 100⁩. اللي يقول 80 حسب «6 ضعف 3»، أمّا الطلعات 5 موش 4!","img":"img/puzzles/stairs.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-38","topic_id":"fhayma","pos":38,"question":"اليوم نهار الأحد. بعد 100 نهار، آش من نهار يكون؟","answers":["الثلاثاء","الاثنين","الأربعاء"],"correct":0,"fact":"كل 7 أيّام يرجع الأحد: ⁦14 × 7 = 98⁩، يعني بعد 98 نهار نرجعو للأحد. يقعدو زوز أيّام: الاثنين، من بعد الثلاثاء.","img":"img/puzzles/weekday.svg","credit":null,"accepted":["ثلاثاء","الثلاث","نهار الثلاثاء","mardi"],"typable":true},
{"id":"fhayma-39","topic_id":"fhayma","pos":39,"question":"6 كيسان: الثلاثة اللوّلين مليانين و الثلاثة اللخرين فارغين. باش يولّيو مليان، فارغ، مليان، فارغ…، قدّاش أقلّ عدد من الكيسان لازمك تمسّ؟","answers":["1","2","3"],"correct":0,"fact":"هزّ الكاس 2 و فرّغو في الكاس 5، و رجّعو بلاصتو: مليان، فارغ، مليان، فارغ، مليان، فارغ ✔️ كاس واحد يكفي! اللي يبدّل البلايص يمسّ زوز.","img":"img/puzzles/alternate.svg","credit":null,"accepted":["واحد","كاس واحد"],"typable":true},
{"id":"fhayma-40","topic_id":"fhayma","pos":40,"question":"عندك 9 دينارات حديد كيف كيف، واحد فيهم مزيّف و أخفّ شويّة. بميزان بزوز كفّات، قدّاش أقلّ عدد مرّات لازمك توزن باش تلقاه بالتأكيد؟","answers":["2","3","4"],"correct":0,"fact":"قسّمهم 3 و 3 و 3. الوزنة الأولى: 3 قدّام 3؛ كان تعادلو، المزيّف في الثلاثة اللي برّا، و إلّا في الكفّة الخفيفة. الوزنة الثانية: من الثلاثة هاذوما، واحد قدّام واحد: الخفيف هو المزيّف، و كان تعادلو هو الثالث.","img":"img/puzzles/coins.svg","credit":null,"accepted":["زوز","مرّتين","زوز مرّات"],"typable":true},
{"id":"fhayma-41","topic_id":"fhayma","pos":41,"question":"كل شكل قيمتو قدّ عدد الأضلاع متاعو. قدّاش تعطي العملية اللي في التصويرة؟","answers":["23","35","60"],"correct":0,"fact":"المثلّث 3، المربّع 4، الخماسي 5. الضرب قبل الجمع: ⁦4 × 5 = 20⁩، من بعد ⁦3 + 20 = 23⁩. اللي يحسب بالترتيب ⁦(3 + 4) × 5⁩ يلقى 35!","img":"img/puzzles/shape-sum.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-42","topic_id":"fhayma","pos":42,"question":"بـ3 قصّات مستقيمة بالسكّينة من الفوق (بلا ما تحرّك الطراف)، قدّاش أكثر عدد طراف تنجّم تقسم القاطو؟","answers":["7","6","8"],"correct":0,"fact":"كي تقصّ من الوسط ديما تلقى 6. أمّا القصّة الأولى تعطي 2، الثانية تقطعها ← 4، و الثالثة كان تقطع الزوز في بلايص مختلفة (موش في الوسط) تزيد 3 طراف: ⁦4 + 3 = 7⁩.","img":"img/puzzles/cake.svg","credit":null,"accepted":["سبعة"],"typable":true},
{"id":"fhayma-43","topic_id":"fhayma","pos":43,"question":"مشيت من تونس لسوسة بالكرهبة بـ40 كم/س، و رجعت في نفس الطريق بـ60 كم/س. قدّاش معدّل السرعة متاع المشوار الكل؟","answers":["48 كم/س","50 كم/س","45 كم/س"],"correct":0,"fact":"خذ مثال: الطريق 120 كم. المشية بـ40 تستحقّ 3 سوايع، و الرجعة بـ60 تستحقّ زوز سوايع: 240 كم في 5 سوايع ← ⁦240 ÷ 5 = 48⁩. موش 50، خاطر قعدت وقت أكثر و إنتي ماشي بالشويّة!","img":"img/puzzles/speed.svg","credit":null,"accepted":["48","48 كم","48 km/h"],"typable":true},
{"id":"fhayma-44","topic_id":"fhayma","pos":44,"question":"من 1 لـ100، قدّاش من عدد فيه الرقم 9 (مرّة ولا أكثر)؟","answers":["19","20","10"],"correct":0,"fact":"⁦9, 19, 29, 39, 49, 59, 69, 79, 89⁩: هاذوما 9. و من 90 لـ99: 10 أعداد. المجموع ⁦9 + 10 = 19⁩. اللي يلقى 20 حسب الـ99 مرّتين (فيها زوز 9).","img":"img/puzzles/nines.svg","credit":null,"accepted":[],"typable":true},
{"id":"fhayma-45","topic_id":"fhayma","pos":45,"question":"آجرة توزن كيلو و نصّ آجرة. قدّاش توزن الآجرة الكاملة؟","answers":["2 كيلو","1.5 كيلو","1 كيلو"],"correct":0,"fact":"الآجرة = كيلو + نصّ آجرة، يعني النصّ الآخر متاعها هو اللي يوزن كيلو. الآجرة الكاملة: ⁦1 + 1 = 2⁩ كيلو.","img":"img/puzzles/brick.svg","credit":null,"accepted":["2","2 كغ","2 kg","زوز كيلو"],"typable":true}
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
