-- =====================================================================
--  Mise à jour n°36 — Lot « lot-16 » : 50 nouvelles questions
--  (choufli 50)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-16 » depuis contenu/lot-16/ : ne pas modifier à la main.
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
{"n":0,"topic_id":"choufli","question":"الدكتور سليمان، شنوّة لقب العايلة متاعو؟","answers":["لبيض","لحمر","لخضر"],"fact":"عايلة لبيض: سليمان، مرتو زينب، بناتو أماني و فاطمة، و أمّو فضيلة.","accepted":["Labiedh","الأبيض","لابيض"]},
{"n":1,"topic_id":"choufli","question":"شكون في العمارة اللي ديما يلعب بعقل السبوعي و يتمسخر عليه باش يتسلّى؟","answers":["الباجي","الصادق","حوسي"],"fact":null,"accepted":["الباجي ماتريكس","باجي","Béji","Beji"]},
{"n":2,"topic_id":"choufli","question":"جنّات عمرها ما عرّست. خطيبها القديم وين يعيش؟","answers":["فرنسا","إيطاليا","ألمانيا"],"fact":null,"accepted":["France"]},
{"n":3,"topic_id":"choufli","question":"ميدو اللي يخدم مع زينب، شنوّة اسمو الحقيقي؟","answers":["محمد علي","مهدي","مروان"],"fact":null,"accepted":["Mohamed Ali","محمد على"]},
{"n":4,"topic_id":"choufli","question":"في مركز التجميل متاع زينب تخدم طفلة يعيّطولها «ميمي». شنوّة اسمها الحقيقي؟","answers":["مريم","منية","مبروكة"],"fact":null,"accepted":["Meriem","Mariem","Myriam"]},
{"n":5,"topic_id":"choufli","question":"كي سليمان و عايلتو رحلو للنصر، شكون قعدو في الدار القديمة مع السبوعي و عزّة؟","answers":["جنّات و فضيلة","دوجة و كلثوم","فوفة و دلندة"],"fact":"هذا صار في الموسم الخامس، كي كمّلت الدار الجديدة.","accepted":["فضيلة و جنّات","جنات و فضيلة","فضيلة و جنات"]},
{"n":6,"topic_id":"choufli","question":"في حي النصر، شنوّة اسم الجارة الجديدة متاع عايلة سليمان؟","answers":["خولة","سلوى","نجلاء"],"fact":null,"accepted":["Khaoula","Khawla"]},
{"n":7,"topic_id":"choufli","question":"سنية و صوفية اللي يسكنو في العمارة، شنوّة يعملو في حياتهم؟","answers":["يقراو في الجامعة","يخدمو في العيادة","يبيعو في حانوت"],"fact":null,"accepted":["طالبات","يقراو","الجامعة","étudiantes"]},
{"n":8,"topic_id":"choufli","question":"شكون «شبروش» في «شوفلي حل»؟","answers":["واحد يدور في الحومة بلا خدمة","مولى القهوة متاع الحومة","بوليس الحومة"],"fact":null,"accepted":["بطّال","صايع"]},
{"n":9,"topic_id":"choufli","question":"«سي الزاهي» و «حنان»، شكونهم في «شوفلي حل»؟","answers":["مرضى عند سليمان","جيران الباجي","صحاب دوجة"],"fact":null,"accepted":["مرضى","مريض","patients"]},
{"n":10,"topic_id":"choufli","question":"الطيّب، راجل فوفة، شنوّة يجي لسليمان؟","answers":["صاحبو","ولد عمّو","خو مرتو"],"fact":null,"accepted":["صديقو","صاحب","ami"]},
{"n":11,"topic_id":"choufli","question":"كي جاء فوشيكة يسكن في تونس، عند شكون سكن؟","answers":["عند السبوعي","عند الباجي","عند الصادق"],"fact":"هذا صار في الموسم الثالث، و خدم صانع في حانوت التصليح.","accepted":["السبوعي","سبوعي","Sboui"]},
{"n":12,"topic_id":"choufli","question":"في الموسم الخامس، زينب حلّت مركز التجميل مع زوز. شكونهم؟","answers":["فوفة و جنّات","دوجة و فضيلة","عزّة و دلندة"],"fact":null,"accepted":["جنات و فوفة","فوفة و جنات","جنّات و فوفة"]},
{"n":13,"topic_id":"choufli","question":"في الموسم الخامس، وسيم رجع من الشرق و أفكارو تبدّلت برشا. شنوّة عملت دلندة؟","answers":["قطعت معاه","عرّست بيه","سافرت معاه"],"fact":"من بعد رجعت لخطيبها الأوّل، و قطعت معاه زادة على خاطر خانها.","accepted":["فسخت","فرقت عليه","قطعت"]},
{"n":14,"topic_id":"choufli","question":"في الموسم السادس، شكون اكتشف السبوعي و خلّاه يمثّل في إشهار؟","answers":["مخرج","صحفي","مغنّي"],"fact":"و ولّى مشهور في البلاد، و سليمان غار منّو برشا!","accepted":["réalisateur","مخرج سينمائي"]},
{"n":15,"topic_id":"choufli","question":"فوشيكة كي ولّى حارس العمارة، في شنوّة يشبه للباجي؟","answers":["يحبّ يعرف أخبار الناس","يحبّ يتسلّف الفلوس","يخاف من جنّات"],"fact":"أما الزوز ديما ما يتفاهموش!","accepted":["فضولي","يحب يعرف أخبار الناس"]},
{"n":16,"topic_id":"choufli","question":"وسيم، اللي خطب دلندة، عندو قرابة مع الباجي. شنوّة يجيه؟","answers":["ولد أختو","ولد خوه","ولدو"],"fact":null,"accepted":["ابن أختو","neveu"]},
{"n":17,"topic_id":"choufli","question":"ولد السبوعي يعيّطولو عمران. شنوّة اسمو الكامل؟","answers":["عمرو عمران","حطّاب عمران","سليمان عمران"],"fact":null,"accepted":["عمرو","Amr Omrane"]},
{"n":18,"topic_id":"choufli","question":"زينب ديما تغير من زوز. شكونهم؟","answers":["عزّة و ددّو","جنّات و كلثوم","فوفة و دوجة"],"fact":"ددّو هي دلندة، السكريتيرة متاع سليمان.","accepted":["عزة و دلندة","دلندة و عزة","ددو و عزة","عزة و ددو"]},
{"n":19,"topic_id":"choufli","question":"فضيلة دخلت تقرا في مدرسة الكبار. في أناهو موسم؟","answers":["الرابع","الثاني","السادس"],"fact":"فضيلة قرّرت تتعلّم و هي كبيرة: برافو عليها!","accepted":["رابع","الموسم الرابع","4"]},
{"n":20,"topic_id":"choufli","question":"خطوبة السبوعي و عزّة صارت في أناهو موسم؟","answers":["الثالث","الأوّل","الخامس"],"fact":"في الموسم الثاني عرفنا اللي السبوعي طلب يد عزّة، و في الثالث عملو الخطوبة.","accepted":["ثالث","الموسم الثالث","3"]},
{"n":21,"topic_id":"choufli","question":"التوام متاع السبوعي و عزّة تزادو في أناهو موسم؟","answers":["الخامس","الرابع","السادس"],"fact":null,"accepted":["خامس","الموسم الخامس","5"]},
{"n":22,"topic_id":"choufli","question":"دلندة بدات تخدم سكريتيرة عند سليمان في أناهو موسم؟","answers":["الثاني","الأوّل","الثالث"],"fact":"خذات بلاصة السبوعي من الحلقة الثالثة متاع الموسم الثاني.","accepted":["ثاني","الموسم الثاني","2"]},
{"n":23,"topic_id":"choufli","question":"سليمان، الطبيب النفساني اللي ديما متقلّق من خوه: شكون الممثّل اللي لعب الدور؟","answers":["كمال التواتي","لطفي الدزيري","علي الخميري"],"fact":null,"accepted":["Kamel Touati","التواتي","كمال تواتي"]},
{"n":24,"topic_id":"choufli","question":"السبوعي، اللي ضحّك تونس الكل بغلطاتو: شكون لعب الدور؟","answers":["سفيان الشعري","لطفي العبدلي","فيصل بالزين"],"fact":"ربّي يرحمو: مات في 2011، و بقات ضحكتو في كل دار تونسية.","accepted":["Sofiene Chaari","الشعري","سفيان شعري"]},
{"n":25,"topic_id":"choufli","question":"فضيلة، الأمّ اللي ديما تدافع على السبوعي: شكون الممثّلة اللي لعبت الدور؟","answers":["منى نور الدين","خديجة السويسي","جميلة الشيحي"],"fact":null,"accepted":["Mouna Noureddine","منى نورالدين","نور الدين"]},
{"n":26,"topic_id":"choufli","question":"زينب، مرت سليمان اللي ديما تتنقّر مع حماتها: شكون لعبت الدور؟","answers":["جميلة الشيحي","آمال البكوش","كوثر بلحاج"],"fact":null,"accepted":["Jamila Chihi","جميلة شيحي","الشيحي"]},
{"n":27,"topic_id":"choufli","question":"جنّات، الجارة الشحيحة اللي ما تحبّش تسلّف: شكون الممثّلة اللي لعبت الدور؟","answers":["آمال البكوش","نعيمة الجاني","خديجة السويسي"],"fact":null,"accepted":["Amel Bakkouche","Amel Bakouche","آمال بكوش"]},
{"n":28,"topic_id":"choufli","question":"عزّة، اللي عرّست بالسبوعي: شكون الممثّلة اللي لعبت الدور؟","answers":["كوثر بلحاج","أسماء بن عثمان","يسرى المناعي"],"fact":null,"accepted":["Kaouther Belhaj","Kaouther Bel Hadj","كوثر بالحاج"]},
{"n":29,"topic_id":"choufli","question":"أماني، البنت الكبيرة متاع سليمان: شكون الممثّلة اللي لعبت الدور؟","answers":["يسرى المناعي","أميمة بن حفصية","ريم الزريبي"],"fact":null,"accepted":["Yosra Mannai","Yousra Mannai","يسرى مناعي"]},
{"n":30,"topic_id":"choufli","question":"فاطمة، البنت الصغيرة متاع سليمان و زينب: شكون لعبت الدور؟","answers":["أميمة بن حفصية","يسرى المناعي","سوسن معالج"],"fact":"و لعبت قبل في حلقة من سلسلة فرنسية.","accepted":["Oumayma Ben Hafsia","بن حفصية"]},
{"n":31,"topic_id":"choufli","question":"دوجة، أمّ زينب اللي تحبّ تبان صغيرة: شكون لعبت الدور؟","answers":["خديجة السويسي","منى نور الدين","آمال البكوش"],"fact":null,"accepted":["Khadija Souissi","خديجة سويسي"]},
{"n":32,"topic_id":"choufli","question":"الباجي ماتريكس، مولى حانوت التصليح في العمارة: شكون لعب الدور؟","answers":["توفيق البحري","فيصل بالزين","الشاذلي العرفاوي"],"fact":null,"accepted":["Taoufik Bahri","Toufik Bahri","توفيق بحري"]},
{"n":33,"topic_id":"choufli","question":"دلندة، السكريتيرة اللي يعيّطلها السبوعي «ددّو»: شكون لعبت الدور؟","answers":["أسماء بن عثمان","كوثر بلحاج","رباب الماجري"],"fact":null,"accepted":["Asma Ben Othman","اسماء بن عثمان"]},
{"n":34,"topic_id":"choufli","question":"فوشيكة، صاحب السبوعي اللي ولّى حارس العمارة: شكون لعب الدور؟","answers":["فيصل بالزين","لطفي العبدلي","محمد كمون"],"fact":null,"accepted":["Faycel Bezzine","Fayçal Bezzine","فيصل بلزين"]},
{"n":35,"topic_id":"choufli","question":"كلثوم، المعينة اللي ما تسكتش على «سيدي داود»: شكون لعبت الدور؟","answers":["نعيمة الجاني","خديجة السويسي","سنية بن بلقاسم"],"fact":"و بنتها في الحقيقة لعبت دور فاطمة في نفس السلسلة!","accepted":["Naima El Jeni","Naïma El Jeni","نعيمة جاني"]},
{"n":36,"topic_id":"choufli","question":"فوفة، صاحبة زينب من الصغر: شكون لعبت الدور؟","answers":["ريم الزريبي","سوسن معالج","بشرى السلطاني"],"fact":"ما كانتش في الموسم السادس: في الحكاية، فوفة سافرت لبرّا.","accepted":["Rim Zribi","Rym Zribi","ريم زريبي"]},
{"n":37,"topic_id":"choufli","question":"الطيّب، راجل فوفة الغني: شكون لعب الدور؟","answers":["علي بنور","علي الخميري","سليم محفوظ"],"fact":null,"accepted":["Ali Bennour","علي بن نور"]},
{"n":38,"topic_id":"choufli","question":"حوسي، الراجل الكبير اللي خرج مع دوجة: شكون لعب الدور؟","answers":["سليم محفوظ","علي بنور","فرحات هنانة"],"fact":null,"accepted":["Slim Mahfoudh","سليم محفوض"]},
{"n":39,"topic_id":"choufli","question":"الدكتور بن عمر، أستاذ سليمان في الجامعة: شكون لعب الدور؟","answers":["لطفي الدزيري","منصف لوكيل","علي الخميري"],"fact":null,"accepted":["Lotfi Dziri","لطفي دزيري"]},
{"n":40,"topic_id":"choufli","question":"ميدو، المريض اللي ولّى يخدم في مركز التجميل: شكون لعب الدور؟","answers":["لطفي العبدلي","محمد علي بن جمعة","محمد كمون"],"fact":null,"accepted":["Lotfi Abdelli","لطفي عبدلي","العبدلي"]},
{"n":41,"topic_id":"choufli","question":"وسيم، اللي عرّس بدلندة في الموسم السادس: شكون لعب الدور؟","answers":["محمد علي بن جمعة","محمد حشاد","زهير الرايس"],"fact":null,"accepted":["Mohamed Ali Ben Jemaa","بن جمعة"]},
{"n":42,"topic_id":"choufli","question":"شكيب، الخطيب الأوّل متاع دلندة: شكون لعب الدور؟","answers":["محمد حشاد","محمد علي بن جمعة","محمد كمون"],"fact":null,"accepted":["Mohamed Hachad","محمد حشّاد"]},
{"n":43,"topic_id":"choufli","question":"جغالي، السارق اللي كان صاحب الباجي: شكون لعب الدور؟","answers":["الشاذلي العرفاوي","فتحي ميلاد","المنجي بن حفصية"],"fact":null,"accepted":["Chedly Arfaoui","Chadli Arfaoui","الشاذلي عرفاوي"]},
{"n":44,"topic_id":"choufli","question":"داود، راجل كلثوم البطّال: شكون لعب الدور؟","answers":["المنجي بن حفصية","فتحي ميلاد","بلحسن خذر"],"fact":null,"accepted":["Mongi Ben Hafsia","منجي بن حفصية"]},
{"n":45,"topic_id":"choufli","question":"الصادق، المتقاعد اللي يسكن في العمارة: شكون لعب الدور؟","answers":["بلحسن خذر","فرحات هنانة","منصف لوكيل"],"fact":null,"accepted":["Belhassen Khedher","بلحسن خضر"]},
{"n":46,"topic_id":"choufli","question":"فاكر، ولد خالة زينب و خطيبها القديم: شكون لعب الدور؟","answers":["زهير الرايس","محمد كمون","محمد حشاد"],"fact":null,"accepted":["Zouhair Rais","Zouheir Rais","زهير رايس"]},
{"n":47,"topic_id":"choufli","question":"حمزة، الأوّل في قسم أماني: شكون لعب الدور؟","answers":["محمد كمون","زهير الرايس","فيصل بالزين"],"fact":null,"accepted":["Mohamed Kammoun","محمد كمّون"]},
{"n":48,"topic_id":"choufli","question":"شبروش، واحد من وجوه الحومة: شكون لعب الدور؟","answers":["فتحي ميلاد","بلحسن خذر","فرحات هنانة"],"fact":null,"accepted":["Fethi Miled","فتحي ميلاد"]},
{"n":49,"topic_id":"choufli","question":"ميمي، اللي تخدم في مركز التجميل: شكون لعبت الدور؟","answers":["سوسن معالج","رباب الماجري","بشرى السلطاني"],"fact":null,"accepted":["Saoussen Maalej","سوسن معالّج"]}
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
