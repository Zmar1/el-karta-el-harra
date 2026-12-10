-- =====================================================================
--  Mise à jour n°34 — Nouveau thème « شوفلي حل » (choufli) : 12 questions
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
{"id":"choufli","name":"شوفلي حل","emoji":"📺","description":"السيتكوم اللي ضحّكت تونس الكل: تفكّر سليمان و السبوعي؟","color1":"#3949AB","color2":"#1A237E","type":"quiz","image":null,"featured":false,"ribbon":"جديد ✨","sort":110,"next_pos":12}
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
{"id":"choufli-0","topic_id":"choufli","pos":0,"question":"في أنهي شهر كانو يتعدّاو حلقات «شوفلي حل» لأوّل مرّة؟","answers":["رمضان","شعبان","شوّال"],"correct":0,"fact":"كانت سيتكوم رمضانية، و حلقاتها مازالت تتعاود برشا على التلفزة.","img":null,"credit":null,"accepted":[],"typable":true},
{"id":"choufli-1","topic_id":"choufli","pos":1,"question":"على أنهي قناة تعدّى «شوفلي حل» أوّل مرّة؟","answers":["تونس 7","حنبعل","نسمة"],"correct":0,"fact":"قناة تونس 7 ولّى إسمها «الوطنية 1» بعد 2011.","img":null,"credit":null,"accepted":["تونس سبعة","Tunisie 7","TV7","Canal 7","الوطنية 1"],"typable":true},
{"id":"choufli-2","topic_id":"choufli","pos":2,"question":"في أنهي عام بدا «شوفلي حل» على التلفزة؟","answers":["2005","2002","2008"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":true},
{"id":"choufli-3","topic_id":"choufli","pos":3,"question":"في أنهي عام تعدّى آخر موسم من «شوفلي حل»؟","answers":["2009","2007","2012"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":[],"typable":true},
{"id":"choufli-4","topic_id":"choufli","pos":4,"question":"قدّاش من موسم فيه «شوفلي حل»؟","answers":["3","5","7"],"correct":1,"fact":"خمسة مواسم، موسم في كل رمضان من 2005 حتّى 2009.","img":null,"credit":null,"accepted":[],"typable":true},
{"id":"choufli-5","topic_id":"choufli","pos":5,"question":"شنوّة نوع «شوفلي حل»؟","answers":["سيتكوم كوميدي","مسلسل بوليسي","مسلسل تاريخي"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["سيتكوم","sitcom","كوميديا","comédie"],"typable":true},
{"id":"choufli-6","topic_id":"choufli","pos":6,"question":"شكون كتب سيناريو «شوفلي حل»؟","answers":["حاتم بلحاج","علي اللواتي","محمد إدريس"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["بلحاج","Hatem Bel Hadj","Hatem Belhaj"],"typable":true},
{"id":"choufli-7","topic_id":"choufli","pos":7,"question":"شكون أخرج «شوفلي حل»؟","answers":["صلاح الدين الصيد","شوقي الماجري","سامي الفهري"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["الصيد","Slaheddine Essid","Slah Essid"],"typable":true},
{"id":"choufli-8","topic_id":"choufli","pos":8,"question":"شكون الممثّل اللي لعب دور «سليمان الأبيض»؟","answers":["كمال التواتي","الأمين النهدي","رؤوف بن عمر"],"correct":0,"fact":null,"img":null,"credit":null,"accepted":["التواتي","Kamel Touati"],"typable":true},
{"id":"choufli-9","topic_id":"choufli","pos":9,"question":"شنيّة خدمة «سليمان الأبيض» في المسلسل؟","answers":["طبيب نفساني","محامي","معلّم"],"correct":0,"fact":"العيادة و العايلة و المرضى: من هوني تجي برشا مواقف مضحكة.","img":null,"credit":null,"accepted":["نفساني","طبيب نفسي","psychiatre","psy"],"typable":true},
{"id":"choufli-10","topic_id":"choufli","pos":10,"question":"شكون الممثّل اللي لعب دور «السبوعي»؟","answers":["سفيان الشعري","لطفي العبدلي","جعفر القاسمي"],"correct":0,"fact":"السبوعي ولّى من أشهر الشخصيات الكوميدية في تاريخ التلفزة التونسية.","img":null,"credit":null,"accepted":["الشعري","Sofiene Chaari","Sofien Chaari","Soufiene Chaari"],"typable":true},
{"id":"choufli-11","topic_id":"choufli","pos":11,"question":"في أنهي عام توفّى الممثّل سفيان الشعري؟","answers":["2011","2008","2015"],"correct":0,"fact":"خلّى فراغ كبير، و التوانسة مازالو يتفكّروه بدور السبوعي.","img":null,"credit":null,"accepted":[],"typable":true}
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
