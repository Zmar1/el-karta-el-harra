-- =====================================================================
--  Mise à jour n°43 — Questions trop faciles à deviner (réponse trahie par l'énoncé ou par la forme)
--  Mêmes corrections que dans js/topics/*.js (jeu hors ligne).
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable (ne touche que l'ancien texte exact).
-- =====================================================================
begin;

-- « السينمائي » dans la question donnait la réponse → les 3 propositions sont des « أيّام قرطاج »
update public.questions
set question = 'شنوّة أقدم مهرجان من مهرجانات «أيّام قرطاج»، تأسّس في 1966؟',
    answers  = array['أيّام قرطاج السينمائية', 'أيّام قرطاج المسرحية', 'أيّام قرطاج الموسيقية'],
    correct  = 0,
    fact     = 'أيّام قرطاج السينمائية (1966) من أقدم مهرجانات السينما في إفريقيا و العالم العربي؛ المسرحية جات في 1983 و الموسيقية في 2010.',
    accepted = array['JCC', 'Journées cinématographiques de Carthage', 'السينمائية'],
    updated_at = now()
where topic_id = 'cinema-musique' and btrim(question) = 'شنوّة المهرجان السينمائي اللي يتنظّم في تونس من 1966؟';

-- « ورق الملوخية » : la réponse était dans la question
update public.questions
set question = 'الملوخية التونسية علاش لونها أكحل؟',
    answers  = array['ورقها مرحي و تطيب سوايع على النار', 'فيها حبر السبيعة', 'فيها برشا فلفل أكحل'],
    correct  = 0,
    fact     = 'التوانسة يطيّبوها في راس العام الهجري باش يكون العام «أخضر».',
    updated_at = now()
where topic_id = 'tunisie' and btrim(question) = 'الملوخية التونسية تتطيّب بـ…';

-- « عرفة » dans la question et la seule réponse longue
update public.questions
set question = 'صيام يوم عرفة سنّة لشكون؟',
    answers  = array['لغير الحاجّ', 'للحاجّ برك', 'للنساء برك'],
    correct  = 0,
    fact     = 'يوم عرفة هو 9 ذو الحجّة: الحجّاج يوقفو في عرفات، و اللي موش في الحجّ يصوموه.',
    updated_at = now()
where topic_id = 'din' and btrim(question) = 'شنوّة يوم عرفة؟';

-- « عاصمة … » → « الجزائر العاصمة » se devinait
update public.questions
set answers = array['وهران', 'الجزائر', 'قسنطينة'], updated_at = now()
where topic_id = 'geographie' and btrim(question) = 'شنيّة عاصمة البلاد اللي جارة تونس من الغرب؟'
  and answers = array['وهران', 'الجزائر العاصمة', 'قسنطينة'];

-- 3 « برج … » de même forme
update public.questions
set answers = array['برج خليفة', 'برج إيفل', 'برج شنغهاي'], updated_at = now()
where topic_id = 'culture' and btrim(question) = 'شنوّة أطول برج في الدنيا؟'
  and answers = array['برج خليفة', 'برج إيفل', 'شنغهاي تاور'];

commit;

