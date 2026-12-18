-- =====================================================================
--  Mise à jour n°45 — Lot « lot-17 » : 7 nouvelles questions
--  (choufli 7)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-17 » depuis contenu/lot-17/ : ne pas modifier à la main.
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
{"n":0,"topic_id":"choufli","question":"في الموسم الأوّل، السبوعي يحبّ عزّة و ما يجرّاش يقلّها. وقتاش نجّم يصارحها؟","answers":["في آخر حلقة","في أوّل حلقة","في نصّ الموسم"],"fact":"قعد الموسم الكل يحاول، و ما نجّم يقلّها اللي يحبّها كان في آخر حلقة!","accepted":["آخر حلقة","الحلقة الأخيرة"]},
{"n":1,"topic_id":"choufli","question":"علاش سليمان ديما متقلّق من بنتو الكبيرة؟","answers":["تخرج مع الشبّان","ما تحبّش تقرا","تصرف برشا فلوس"],"fact":"أماني قبيحة و راسها صحيح، و بوها ما يحبّهاش تخرج مع الشبّان.","accepted":[]},
{"n":2,"topic_id":"choufli","question":"في الموسم الثاني، سليمان رجّع السبوعي يخدم معاه. شنيّة الخدمة اللي ولّى يعملها؟","answers":["يقضي المشاوير","يجاوب على التليفون","يحرس الباب"],"fact":"ولّى «كورسي» يقضي المشاوير، و دلندة قعدت في بلاصتو في السكريتاريا.","accepted":["كورسي","المشاوير","coursier"]},
{"n":3,"topic_id":"choufli","question":"كي السبوعي ولّى مشهور بالإشهار، شكون غار منّو؟","answers":["سليمان","فوشيكة","الباجي"],"fact":"خوه الكبير سليمان ما هضمش اللي السبوعي ولّى مشهور أكثر منّو!","accepted":["Slimane"]},
{"n":4,"topic_id":"choufli","question":"كي زينب لقات بالصدفة صاحبتها متاع الصغر، شكون ما عجبوش الحال؟","answers":["راجلها","أمّها","حماتها"],"fact":"سليمان ما عجبوش اللي مرتو رجعت تتلاقى مع صاحبتها القديمة.","accepted":["سليمان","راجلها سليمان","زوجها"]},
{"n":5,"topic_id":"choufli","question":"في الموسم السادس، علاش فوفة ما عادش تظهر؟","answers":["سافرت لبرّا","تخاصمت مع زينب","رجعت تقرا"],"fact":"في الحكاية، فوفة سافرت لبرّا، و هكّا ما كانتش في الموسم السادس.","accepted":["سافرت","لبرّا"]},
{"n":6,"topic_id":"choufli","question":"سليمان كيفاش خذا خبر خطوبة بنتو أماني؟","answers":["ما يحبّهاش تعرّس","فرح و عمل عرس كبير","ما اهتمّش بالحكاية"],"fact":"في الموسم السادس، سليمان ما حبّش بنتو الكبيرة تعرّس!","accepted":[]}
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
