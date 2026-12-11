-- =====================================================================
--  Mise à jour n°34 — Nouveau thème « شوفلي حل » (choufli) : 50 questions
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/theme-to-sql.js choufli » depuis js/topics/choufli.js : ne pas modifier à la main.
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
{"id":"choufli","name":"شوفلي حل","emoji":"📺","description":"السيتكوم اللي ضحّكت تونس الكل: تفكّر حكايات سليمان و السبوعي؟","color1":"#3949AB","color2":"#1A237E","type":"quiz","image":null,"featured":false,"ribbon":"جديد ✨","sort":110,"next_pos":50}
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
{"id":"choufli-0","topic_id":"choufli","pos":0,"question":"شنيّة خدمة سليمان في «شوفلي حل»؟","answers":["طبيب نفساني","محامي","طبيب أسنان"],"correct":0,"fact":"العيادة متاعو في نفس العمارة اللي يسكن فيها مع عايلتو.","img":null,"credit":null,"accepted":["نفساني","طبيب نفسي","psychiatre","psychothérapeute","psy"],"typable":true},
{"id":"choufli-1","topic_id":"choufli","pos":1,"question":"في الموسم الأوّل، شنيّة الحاجة اللي سليمان مجبور يقسمها مع الجارة متاعو؟","answers":["قاعة الانتظار","الكوجينة","الكرهبة"],"correct":0,"fact":"الجارة هي جنّات، و الحرفاء متاعها يستنّاو مع المرضى متاع سليمان!","img":null,"credit":null,"accepted":["قاعة الإنتظار","salle d'attente"],"typable":true},
{"id":"choufli-2","topic_id":"choufli","pos":2,"question":"شنيّة خدمة جنّات في المواسم الأولى؟","answers":["شوّافة","خيّاطة","حجّامة"],"correct":0,"fact":"تضحك على الحرفاء المساكن باش تلمّ الفلوس، و زيد شحيحة و ما تحبّش تسلّف.","img":null,"credit":null,"accepted":["عرّافة","عرافة","voyante"],"typable":true},
{"id":"choufli-3","topic_id":"choufli","pos":3,"question":"شكون مولات العمارة اللي يسكنو فيها سليمان و السبوعي؟","answers":["جنّات","فضيلة","كلثوم"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Janet","Jannet"],"typable":true},
{"id":"choufli-4","topic_id":"choufli","pos":4,"question":"شنوّة إسم أمّ سليمان اللي تسكن معاه في الدار؟","answers":["فضيلة","دوجة","كلثوم"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Fadhila"],"typable":true},
{"id":"choufli-5","topic_id":"choufli","pos":5,"question":"السبوعي شنوّة يجي لسليمان؟","answers":["خوه من أمّو","خوه من بوه","ولد عمّو"],"correct":0,"fact":"فضيلة عرّست مرّتين: بحطّاب بو سليمان، و من بعد بعمران بو السبوعي.","img":null,"credit":null,"accepted":["خوه","demi-frère","نصف شقيق"],"typable":true},
{"id":"choufli-6","topic_id":"choufli","pos":6,"question":"فضيلة عرّست مرّتين. شنوّة إسم راجلها الأوّل، بو سليمان؟","answers":["حطّاب","عمران","الصادق"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Hattab"],"typable":true},
{"id":"choufli-7","topic_id":"choufli","pos":7,"question":"شنوّة إسم بو السبوعي؟","answers":["عمران","حطّاب","داود"],"correct":0,"fact":"و هو زادة إسم ولد السبوعي: عمرو عمران.","img":null,"credit":null,"accepted":["Omrane","عمرو عمران"],"typable":true},
{"id":"choufli-8","topic_id":"choufli","pos":8,"question":"السبوعي و عزّة جابو توام: ولد و بنية. شنوّة إسم البنية؟","answers":["صابرة","سنية","خولة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Sabra"],"typable":true},
{"id":"choufli-9","topic_id":"choufli","pos":9,"question":"كي يغلط واحد من ولادها، فضيلة ديما تدافع عليه قدّام خوه. شكون؟","answers":["السبوعي","سليمان","فوشيكة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["سبوعي","Sboui"],"typable":true},
{"id":"choufli-10","topic_id":"choufli","pos":10,"question":"شنوّة إسم مرت سليمان؟","answers":["زينب","عزّة","فوفة"],"correct":0,"fact":"ديما تتنقّر مع حماتها فضيلة.","img":null,"credit":null,"accepted":["Zeineb","Zeyneb"],"typable":true},
{"id":"choufli-11","topic_id":"choufli","pos":11,"question":"قبل مركز التجميل و الحلويات، شنوّة كان أوّل محلّ عند زينب؟","answers":["حانوت تحف","مطعم","صالون حلاقة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["تحف","محل تحف"],"typable":true},
{"id":"choufli-12","topic_id":"choufli","pos":12,"question":"في الموسم السادس، زينب و فضيلة حلّو مشروع مع بعضهم. شنوّة هو؟","answers":["محلّ حلويات","مطعم","حانوت ملابس"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["حلويات","pâtisserie"],"typable":true},
{"id":"choufli-13","topic_id":"choufli","pos":13,"question":"شكون البنية اللي حبّها السبوعي و عرّس بيها؟","answers":["عزّة","ددّو","سنية"],"correct":0,"fact":"في الموسم الأوّل قعد يحاول يقلّها اللي يحبّها، و ما نجّمش كان في آخر حلقة!","img":null,"credit":null,"accepted":["Azza"],"typable":true},
{"id":"choufli-14","topic_id":"choufli","pos":14,"question":"عزّة شنوّة تجي لجنّات؟","answers":["بنتها اللي ربّاتها","أختها الصغيرة","بنت أختها"],"correct":0,"fact":"و فضيلة تحبّ برشا عزّة و تشوف روحها فيها.","img":null,"credit":null,"accepted":["بنتها","بنت بالتبني","بنتها بالتبنّي","ربّاتها","fille adoptive"],"typable":true},
{"id":"choufli-15","topic_id":"choufli","pos":15,"question":"شنوّة إسم البنت الكبيرة متاع سليمان و زينب؟","answers":["أماني","فاطمة","صوفية"],"correct":0,"fact":"قبيحة و راسها صحيح، و تخرج مع الشبّان و بوها ما يحبّش.","img":null,"credit":null,"accepted":["Amani"],"typable":true},
{"id":"choufli-16","topic_id":"choufli","pos":16,"question":"أماني عندها أخت صغيرة قبيحة كيفها. شنوّة إسمها؟","answers":["فاطمة","سنية","مريم"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Fatma"],"typable":true},
{"id":"choufli-17","topic_id":"choufli","pos":17,"question":"في الموسم الأوّل، فضيلة غصبت سليمان باش يخدّم السبوعي في العيادة. شنيّة الخدمة اللي عطاهالو؟","answers":["سكريتير","محاسب","طبّاخ"],"correct":0,"fact":"و ما حبسش من الغلطات: و منها بدات برشا حكايات تضحّك.","img":null,"credit":null,"accepted":["سكرتير","secrétaire"],"typable":true},
{"id":"choufli-18","topic_id":"choufli","pos":18,"question":"في الموسم الثاني السبوعي بطّل من العيادة. شكون خذات بلاصتو؟","answers":["دلندة","كلثوم","سنية"],"correct":0,"fact":"و من بعد سليمان رجّع السبوعي يخدم معاه «كورسي» يقضي المشاوير.","img":null,"credit":null,"accepted":["ددّو","Dalenda"],"typable":true},
{"id":"choufli-19","topic_id":"choufli","pos":19,"question":"السبوعي ما يعيّطش لدلندة بإسمها. شنوّة يعيّطلها؟","answers":["ددّو","دودي","لندة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Daddou","دادو"],"typable":true},
{"id":"choufli-20","topic_id":"choufli","pos":20,"question":"علاش سليمان جاب معينة للدار؟","answers":["فضيلة دخلت تقرا في مدرسة الكبار","زينب مرضت","فضيلة سافرت"],"correct":0,"fact":"المعينة هي كلثوم، و هي هدّارة برشا و ما تسكتش.","img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-21","topic_id":"choufli","pos":21,"question":"كلثوم ما تحبسش تحكي على راجلها و تعيّطلو «سيدي …». شنوّة إسمو؟","answers":["داود","الصادق","شبروش"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["سيدي داود","Daoued","Daoud"],"typable":true},
{"id":"choufli-22","topic_id":"choufli","pos":22,"question":"الراجل متاع كلثوم بطّال و يخدّمها هي. باش يخلّص في شنوّة؟","answers":["الشكبّة","كراء الدار","قراية الصغار"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["الشكبة","chkobba","الكارطة"],"typable":true},
{"id":"choufli-23","topic_id":"choufli","pos":23,"question":"شكون أمّ زينب، الغنيّة اللي ديما تحبّ تبان أصغر من عمرها؟","answers":["دوجة","جنّات","فوفة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Douja"],"typable":true},
{"id":"choufli-24","topic_id":"choufli","pos":24,"question":"دوجة خرجت مدّة مع راجل كبير في العمر. شنوّة يعيّطولو؟","answers":["حوسي","الطيّب","الباجي"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["حسين","Houssi"],"typable":true},
{"id":"choufli-25","topic_id":"choufli","pos":25,"question":"فايقة، صاحبة زينب من الصغر، شنوّة يعيّطولها؟","answers":["فوفة","ميمي","ددّو"],"correct":0,"fact":"زينب لقاتها بالصدفة، و هذا ما عجبش سليمان!","img":null,"credit":null,"accepted":["Foufa"],"typable":true},
{"id":"choufli-26","topic_id":"choufli","pos":26,"question":"فوفة معرّسة براجل أعمال غني. شنوّة إسمو؟","answers":["الطيّب","شكيب","فاكر"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Taieb","Tayeb"],"typable":true},
{"id":"choufli-27","topic_id":"choufli","pos":27,"question":"فاكر، الخطيب القديم متاع زينب، وين يعيش؟","answers":["كندا","فرنسا","إيطاليا"],"correct":0,"fact":"و هو زادة ولد خالتها.","img":null,"credit":null,"accepted":["Canada"],"typable":true},
{"id":"choufli-28","topic_id":"choufli","pos":28,"question":"الباجي ماتريكس، شنيّة خدمتو في العمارة؟","answers":["يصلّح الإلكترونيك","يبيع الخضرة","يحجّم في الحومة"],"correct":0,"fact":"يدخّل روحو في كل شي و يحبّ يعرف أخبار عايلة سليمان و السبوعي الكل.","img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-29","topic_id":"choufli","pos":29,"question":"علاش الجيران ما يحبّوش يسلّمو على الباجي؟","answers":["يحسبوه يجيب الشوم","ديما يطلب يتسلّف","ما يسكتش"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-30","topic_id":"choufli","pos":30,"question":"فريد، صاحب السبوعي من الصغر اللي يخدم عند الباجي، شنوّة يعيّطولو؟","answers":["فوشيكة","شبروش","جغالي"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Fouchika"],"typable":true},
{"id":"choufli-31","topic_id":"choufli","pos":31,"question":"كي طردو الباجي من الحانوت، شنيّة الخدمة اللي عطاتها جنّات لفوشيكة؟","answers":["حارس العمارة","سكريتير","شيفور"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["حارس","بوّاب","concierge"],"typable":true},
{"id":"choufli-32","topic_id":"choufli","pos":32,"question":"الصادق، المتقاعد اللي يسكن في العمارة، علاش ديما متنقّر مع جنّات؟","answers":["على تصليح العمارة","على الكراء","على بلاصة الكرهبة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-33","topic_id":"choufli","pos":33,"question":"شكون «جغالي» في «شوفلي حل»؟","answers":["سارق محترف","بوليس","عطّار"],"correct":0,"fact":"و كان صاحب الباجي قبل.","img":null,"credit":null,"accepted":["سارق","لص","voleur"],"typable":true},
{"id":"choufli-34","topic_id":"choufli","pos":34,"question":"الدكتور بن عمر، أستاذ سليمان القديم، هو رئيس جمعية. شنوّة إسمها؟","answers":["جمعية أحبّاء فرويد","جمعية أطبّاء تونس","نادي علم النفس"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["أحبّاء فرويد","فرويد"],"typable":true},
{"id":"choufli-35","topic_id":"choufli","pos":35,"question":"وين عمل السبوعي و عزّة شهر العسل؟","answers":["طبرقة","جربة","المنستير"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Tabarka"],"typable":true},
{"id":"choufli-36","topic_id":"choufli","pos":36,"question":"سليمان قرّر يبني دار جديدة. في أنهي حي؟","answers":["النصر","المنزه","المرسى"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["حي النصر","Ennasr","El Nasr"],"typable":true},
{"id":"choufli-37","topic_id":"choufli","pos":37,"question":"باش يبني الدار الجديدة، سليمان يستحقّ فلوس السبوعي. شنوّة باع السبوعي؟","answers":["أرض ورثها من بوه","كرهبتو","الذهب متاع عزّة"],"correct":0,"fact":"و شرط عليه باش يسكن معاهم!","img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-38","topic_id":"choufli","pos":38,"question":"في عام الباكالوريا، أماني حاولت تطيّح الأوّل في القسم في حبّها. شنوّة إسمو؟","answers":["حمزة","وسيم","شكيب"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Hamza"],"typable":true},
{"id":"choufli-39","topic_id":"choufli","pos":39,"question":"في الموسم الخامس، وين مشات أماني تكمّل قرايتها؟","answers":["صفاقس","سوسة","فرنسا"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Sfax"],"typable":true},
{"id":"choufli-40","topic_id":"choufli","pos":40,"question":"كي حلّت زينب مركز تجميل، جنّات بطّلت الشوافة و ولّات شنوّة؟","answers":["كاسيرة","مديرة","مزيّنة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["كاسييرة","caissière","قابضة"],"typable":true},
{"id":"choufli-41","topic_id":"choufli","pos":41,"question":"شكون المريض القديم متاع سليمان اللي ولّى يخدم في مركز التجميل متاع زينب؟","answers":["ميدو","حوسي","جغالي"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["محمد علي","Midou"],"typable":true},
{"id":"choufli-42","topic_id":"choufli","pos":42,"question":"وسيم، الخطيب الثاني متاع دلندة، شنيّة خدمتو؟","answers":["طبيب بيطري","محامي","مهندس"],"correct":0,"fact":"و هو زادة ولد أخت الباجي.","img":null,"credit":null,"accepted":["بيطري","vétérinaire"],"typable":true},
{"id":"choufli-43","topic_id":"choufli","pos":43,"question":"شنوّة إسم الخطيب الأوّل متاع دلندة اللي خانها؟","answers":["شكيب","وسيم","حمزة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["Chekib"],"typable":true},
{"id":"choufli-44","topic_id":"choufli","pos":44,"question":"في الموسم السادس، السبوعي ولّى مشهور على خاطر إشهار. شنوّة كان دورو فيه؟","answers":["طير","قطّوس","حوت"],"correct":0,"fact":"و هذا خلّى سليمان يغير من خوه!","img":null,"credit":null,"accepted":["عصفور","oiseau"],"typable":true},
{"id":"choufli-45","topic_id":"choufli","pos":45,"question":"في الموسم السادس، دلندة و وسيم قرّرو يعرّسو. وين قرّرو يعيشو؟","answers":["في الخليج","في فرنسا","في كندا"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["الخليج","الشرق الأوسط","Moyen-Orient"],"typable":true},
{"id":"choufli-46","topic_id":"choufli","pos":46,"question":"في الموسم السادس، أماني لقات خطيب. شكونو؟","answers":["واحد يخدم معاها","جارها في العمارة","ولد خالتها"],"correct":0,"fact":"و سليمان ما يحبّهاش تعرّس!","img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-47","topic_id":"choufli","pos":47,"question":"في آخر الموسم السادس، كيفاش نلقاو سليمان و السبوعي؟","answers":["كبرو و مازالو يتنقّرو","تصالحو و ما عادش يتنقّرو","كل واحد سافر لبلاد"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":false},
{"id":"choufli-48","topic_id":"choufli","pos":48,"question":"في الفيلم التلفزي، وين مشات العايلة تعدّي ليلة راس العام؟","answers":["ياسمين الحمّامات","طبرقة","جربة"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["الحمامات","Hammamet","Yasmine Hammamet"],"typable":true},
{"id":"choufli-49","topic_id":"choufli","pos":49,"question":"شكون «فاضل» في «شوفلي حل»؟","answers":["أستاذ فضيلة في قراية الكبار","خو الباجي","مريض عند سليمان"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":false}
]
$theme$::jsonb) as x(id text, topic_id text, pos integer, question text, answers jsonb, correct smallint,
                    fact text, img text, credit text, accepted jsonb, typable boolean)
on conflict (id) do nothing;

-- La prochaine question ajoutée (page admin ou lot) prend la position suivante
update public.topics t
set next_pos = greatest(t.next_pos, (select coalesce(max(q.pos), -1) + 1 from public.questions q where q.topic_id = t.id))
where t.id = 'choufli';

commit;

-- Vérification
select t.id, t.name, count(q.id) as questions
from public.topics t
left join public.questions q on q.topic_id = t.id
where t.id = 'choufli'
group by t.id, t.name;
