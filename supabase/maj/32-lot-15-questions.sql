-- =====================================================================
--  Mise à jour n°32 — Lot « lot-15 » : 6 nouvelles questions
--  (sport 6)
--
--  ⚠️ Fichier GÉNÉRÉ par « node tools/lot-to-sql.js lot-15 » depuis contenu/lot-15/ : ne pas modifier à la main.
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
{"n":0,"topic_id":"sport","question":"في كورة اليد، قدّاش من خطوة مسموح للاعب باش يمشاها بالكورة في يديه من غير ما يطبّطبها على القاعة؟","answers":["3 خطوات","2 خطوات","5 خطوات"],"fact":"القانون هذا يخلّي ريتم اللعبة سريعة برشة، و إذا فات اللاعب 3 خطوات من غير دريبل، الحكم يزمّر عليه مخالفة «مشي بالكرة».","accepted":["3 خطوات","ثلاثة خطوات","تلاتة خطوات","3","ثلاثة"]},
{"n":1,"topic_id":"sport","question":"في كورة القدم، إذا لاعب شات ضربة جزاء و رجعتلو من القائم من غير ما يمسّها حتّى حد آخر، هل ينجم يسجّلها هدف؟","answers":["لا، تتزمّر مخالفة","إي، هدف صحيح","تتعاود ضربة الجزاء"],"fact":"المنفّذ ما ينجمش يمسّ الكورة مرّتين ورا بعضهم قبل ما يمسّها لاعب آخر : الحكم يعطي ضربة حرّة غير مباشرة للمنافس.","accepted":[]},
{"n":2,"topic_id":"sport","question":"في رياضة الجودو، شنوّة يتسمّى الانتصار الكامل اللي ينهي المقابلة فوراً قبل ما يوفى الوقت الأصلي؟","answers":["إيبون","وازاري","يوكو"],"fact":"الإيبون يجي كي يرمي اللاعب خصمو على ظهرو بقوة و سرعة و سيطرة كاملة، و إلا كي يثبّتو على القاعة لمدة 20 ثانية.","accepted":["Ippon","إيبون"]},
{"n":3,"topic_id":"sport","question":"في قانون التسلل في الكورة، قدّاش من ملاعبي منافس لازم يكون قدّام المهاجم (بما فيهم الحارس) باش ما يتحسبش تسلل؟","answers":["زوز ملاعبية","ملاعبي واحد","ثلاثة ملاعبية"],"fact":"أغلب الناس تحساب الحارس ما يتحسبش، لكن القانون يقول لازم فمّة زوز ملاعبية بين المهاجم و خط المرمى لحظة خروج الكورة.","accepted":["2 ملاعبية","لاعبان","2"]},
{"n":4,"topic_id":"sport","question":"في سباقات التتابع في ألعاب القوى، شنوّة يصير إذا طاحت العصا («الشاهد») من يد العدّاء؟","answers":["ينجم يرجع يهزّو و يكمّل","الفريق يتقصى طول","يكمّل الجرية من غيرو"],"fact":"العدّاء اللي طيّحو هو اللي لازم يرجع يهزّو، بشرط ما يعطلش المنافسين و ما ينقّصش في مسافة السباق.","accepted":[]},
{"n":5,"topic_id":"sport","question":"في رياضة المبارزة بالسيف، شنوّة الكلمة اللي يقولها الحكم باش يطلب من المبارزين ياخذو بلايصهم قبل البداية؟","answers":["أون غارد","آلي","بري"],"fact":"لغة التحكيم في المبارزة بالسيف في العالم الكل هي الفرنسية، مهما كانت جنسية الحكم و إلا اللاعبين.","accepted":["En garde","ان غارد"]}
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
