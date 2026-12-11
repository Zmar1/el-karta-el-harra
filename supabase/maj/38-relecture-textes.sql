-- =====================================================================
--  Mise à jour n°38 — Relecture « derja tunisienne + orthographe » (complément de la n°37)
--  Questions « للمحبّين » (12) et sens de 4 proverbes intégrés au jeu.
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable (ne touche que l'ancien texte exact).
-- =====================================================================
begin;

update public.questions set question = 'اوصف أوّل لقاء متاعنا في 3 كلمات.'
where topic_id = 'amoureux' and btrim(question) = 'أوصف أوّل لقاء متاعنا في 3 كلمات.';
update public.questions set question = 'اوصفلي النهار المثالي متاعك معايا.'
where topic_id = 'amoureux' and btrim(question) = 'أوصفلي النهار المثالي متاعك معايا.';
update public.questions set question = 'شنوّة الاسم المدلّل اللي تحبّ نعيّطلك بيه؟'
where topic_id = 'amoureux' and btrim(question) = 'شنوّة الإسم المدلّل اللي تحبّ نعيّطلك بيه؟';
update public.questions set question = 'كان عملولنا مسلسل رمضاني، شنوّة يكون اسمو؟'
where topic_id = 'amoureux' and btrim(question) = 'كان عملولنا مسلسل رمضاني، شنوّة يكون إسمو؟';
update public.questions set question = 'شنيّة الحاجة اللي تحبّني عمري ما نتبدّل فيها؟'
where topic_id = 'amoureux' and btrim(question) = 'شنيّة الحاجة اللي تحبّني ما نتبدّلش فيها أبداً؟';
update public.questions set question = 'تحدّي: اوصفني بـ3 كلمات بالتونسي'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: أوصفني بـ3 كلمات بالتونسي';
update public.questions set question = 'تحدّي: عيّطلي باسم مدلّل جديد 😄'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: عيّطلي بإسم مدلّل جديد 😄';
update public.questions set question = 'تحدّي: احكيلي ذكرى حلوة معايا في دقيقة وحدة'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: إحكيلي ذكرى حلوة معايا في دقيقة وحدة';
update public.questions set question = 'تحدّي: اشكرني على حاجة صغيرة عملتها الجمعة هاذي'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: أشكرني على حاجة صغيرة عملتها الجمعة هذي';
update public.questions set question = 'تحدّي: اختار أغنية تولّي «أغنيتنا» من اليوم'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: إختار أغنية تولّي «أغنيتنا» من اليوم';
update public.questions set question = 'تحدّي: احكي قصّتنا في 3 جمل كيف اللي تحكيها لصغار'
where topic_id = 'amoureux' and btrim(question) = 'تحدّي: إحكي قصّتنا في 3 جمل كأنّك تحكيها لصغار';
update public.questions set question = 'كان تنجّم تحطّ نهار في الجمعة على اسمنا، شنوّة نعملو فيه؟'
where topic_id = 'amoureux' and btrim(question) = 'كان تنجّم تحطّ نهار في الجمعة على إسمنا، شنوّة نعملو فيه؟';

update public.questions set fact = 'معناه: قبل ما تشري ولا تكري دار، اسأل على الجيران.'
where topic_id = 'amthal' and btrim(fact) = 'معناه: قبل ما تشري ولا تكري دار، إسأل على الجيران.';
update public.questions set fact = 'معناه: ارضى باللي عندك، خاطر تنجّم تبدّلو بحاجة أخيب منّو.'
where topic_id = 'amthal' and btrim(fact) = 'معناه: إرضى باللي عندك، خاطر تنجّم تبدّلو بحاجة أخيب منّو.';
update public.questions set fact = 'معناه: اصرف على قدّ ما عندك و ما تكبّرش خطوتك.'
where topic_id = 'amthal' and btrim(fact) = 'معناه: إصرف على قدّ ما عندك و ما تكبّرش خطوتك.';
update public.questions set fact = 'معناه: استغلّ الفرصة في وقتها، قبل ما تفوت.'
where topic_id = 'amthal' and btrim(fact) = 'معناه: إستغلّ الفرصة في وقتها، قبل ما تفوت.';

update public.questions set answers = array_replace(answers, 'أمّ الإختراع', 'أمّ الاختراع')
where topic_id = 'amthal' and 'أمّ الإختراع' = any(answers);

commit;
