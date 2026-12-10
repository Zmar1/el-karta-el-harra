-- =====================================================================
--  Mise à jour n°27 — 99 questions archivées sans motif : motif attribué, ou remise en jeu
--
--  Origine : nettoyage 07 (lots 2 à 4 générés par Gemini, archivés en bloc sans tri) et anciennes versions
--  remplacées lors des relectures 09 et 10. Chaque question a été relue et comparée au catalogue publié.
--   - 39 gardées archivées avec leur motif : 25 doublons, 12 réponses douteuses,
--     1 réponse dans la question, 1 autre (raison détaillée dans « why ») ;
--   - 60 remises en jeu (contenu exact, aucun doublon publié), dont quelques-unes corrigées au passage
--     (anecdote fausse, faute, mauvaise réponse ambiguë).
--  Ne touche que les questions encore archivées SANS motif (une décision prise entre-temps dans l'admin est
--  respectée). Rien n'est effacé. Ré-exécutable. Après 22-motif-retrait.sql.
--  SQL Editor → New query → coller tout le fichier → Run.
-- =====================================================================
begin;

create temporary table _decision on commit drop as
select * from jsonb_to_recordset($archivees$
[
{"id":"cinema-musique-108","action":"archive","reason":"doublon","why":"remplacée par cinema-musique-143 (titre corrigé)"},
{"id":"alghaz-103","action":"archive","reason":"doublon","why":"même énigme que alghaz-50, et logique inversée (le feu meurt par l'eau)"},
{"id":"culture-156","action":"archive","reason":"doublon","why":"geographie-0 (capitale de l'Australie)"},
{"id":"culture-154","action":"archive","reason":"doublon","why":"remplacée par culture-192 (la question donnait la réponse : « برج إيفل »)"},
{"id":"geographie-175","action":"archive","reason":"doublon","why":"remplacée par geographie-190 (question inversée : « عاصمة نيامي »)"},
{"id":"geographie-169","action":"archive","reason":"doublon","why":"geographie-189"},
{"id":"sport-67","action":"archive","reason":"doublon","why":"tunisie-26 (victoire 1978 contre le Mexique)"},
{"id":"sciences-167","action":"archive","reason":"doublon","why":"remplacée par sciences-180"},
{"id":"tunisie-128","action":"archive","reason":"doublon","why":"tunisie-185 (Hannon)"},
{"id":"tunisie-137","action":"archive","reason":"doublon","why":"cinema-musique-26 (JCC 1966)"},
{"id":"tunisie-143","action":"archive","reason":"doublon","why":"tunisie-274 (Hussein ben Ali 1705)"},
{"id":"tunisie-147","action":"archive","reason":"doublon","why":"tunisie-151 (Zembra)"},
{"id":"din-152","action":"archive","reason":"doublon","why":"din-245 (Tabouk)"},
{"id":"din-154","action":"archive","reason":"doublon","why":"tunisie-321 et tunisie-33 (Oqba)"},
{"id":"din-158","action":"archive","reason":"doublon","why":"culture-50 (Mouharram)"},
{"id":"din-160","action":"archive","reason":"doublon","why":"din-220 (Zayd ibn Thabit)"},
{"id":"din-161","action":"archive","reason":"doublon","why":"din-202 (grotte de Thawr)"},
{"id":"din-165","action":"archive","reason":"doublon","why":"din-148 (Soulayman et les oiseaux)"},
{"id":"din-179","action":"archive","reason":"doublon","why":"din-211 (Saad ibn Mouadh)"},
{"id":"din-180","action":"archive","reason":"doublon","why":"din-209 (Daoud et le fer)"},
{"id":"din-183","action":"archive","reason":"doublon","why":"din-213 (Moussab ibn Oumayr)"},
{"id":"din-191","action":"archive","reason":"doublon","why":"din-208 (Hanzala)"},
{"id":"din-192","action":"archive","reason":"doublon","why":"din-204 (« محمد » 4 fois)"},
{"id":"alghaz-102","action":"archive","reason":"doublon","why":"alghaz-190 (l'oignon qui fait pleurer)"},
{"id":"sport-81","action":"archive","reason":"doublon","why":"sport-152 (CSS 1928)"},
{"id":"alghaz-139","action":"archive","reason":"reponse-douteuse","why":"la grenouille ne respire pas « بالقرنفل » (clou de girofle) ; ce n'est pas une énigme"},
{"id":"amthal-131","action":"archive","reason":"reponse-douteuse","why":"proverbe introuvable sous cette forme (le connu : « جا يكحّلها عماها »)"},
{"id":"sport-73","action":"archive","reason":"reponse-douteuse","why":"meilleur buteur africain de l'EST : invérifiable"},
{"id":"din-155","action":"archive","reason":"reponse-douteuse","why":"nombre de sajdas discuté : 15, 14, ou 11 dans le rite malékite"},
{"id":"din-198","action":"archive","reason":"reponse-douteuse","why":"« seule sourate sans ميم » : affirmation non vérifiée"},
{"id":"sport-77","action":"archive","reason":"reponse-douteuse","why":"vainqueur de la coupe d'Afrique des clubs de basket 2011 : invérifiable"},
{"id":"sport-79","action":"archive","reason":"reponse-douteuse","why":"« seul club tunisien », doublé 1998-1999 en handball : invérifiable"},
{"id":"sport-80","action":"archive","reason":"reponse-douteuse","why":"la « كاس الكنفدرالية » de volley n'existe pas sous ce nom"},
{"id":"sport-82","action":"archive","reason":"reponse-douteuse","why":"année d'entrée dans le top 20 FIFA : invérifiable"},
{"id":"sport-83","action":"archive","reason":"reponse-douteuse","why":"faux : la première médaille olympique tunisienne date de 1964 (Gammoudi)"},
{"id":"sport-85","action":"archive","reason":"reponse-douteuse","why":"sportive introuvable"},
{"id":"sport-86","action":"archive","reason":"reponse-douteuse","why":"vainqueur 2013 de la coupe d'Afrique des clubs de volley : invérifiable"},
{"id":"din-200","action":"archive","reason":"reponse-dans-question","why":"la question cite « اسْمُهُ يَحْيَى »"},
{"id":"sport-84","action":"archive","reason":"autre","why":"question-piège mal posée (la Tunisie a perdu la finale 1996), inutilisable à l'écrit"},
{"id":"tunisie-129","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-131","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-132","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-133","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-134","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-135","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-136","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-138","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-139","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-140","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-141","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-142","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-144","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"tunisie-145","action":"publish","reason":null,"question":null,"answers":null,"fact":"","accepted":["Carotte","جزر"]},
{"id":"tunisie-146","action":"publish","reason":null,"question":null,"answers":["الصغير أولاد أحمد","منوّر صمادح","أبو القاسم الشابي"],"fact":null,"accepted":null},
{"id":"sport-68","action":"publish","reason":null,"question":null,"answers":["المرتبة الرابعة","المرتبة الثالثة","المرتبة الثانية"],"fact":null,"accepted":["4","رابعة","المركز الرابع","الرابعة"]},
{"id":"sport-69","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"sport-70","action":"publish","reason":null,"question":null,"answers":null,"fact":"القمّودي ربح الفضّة في 1964، و الذهب و البرونز في 1968، و الفضّة في 1972.","accepted":null},
{"id":"sport-71","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"sport-72","action":"publish","reason":null,"question":"شكون اللاعبة اللي غلبت أنس جابر في فينال ويمبلدون 2022؟","answers":null,"fact":null,"accepted":null},
{"id":"sport-74","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"sport-75","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"sport-76","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"sport-78","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-151","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-153","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-156","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-157","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-159","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-162","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-163","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-164","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-166","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-167","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-168","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-169","action":"publish","reason":null,"question":null,"answers":["القصواء","الشهباء","دلدل"],"fact":null,"accepted":null},
{"id":"din-170","action":"publish","reason":null,"question":null,"answers":null,"fact":"التسمية مشهورة من حديث «لكلّ شيء عروس، و عروس القرآن الرحمن»، و سندو ضعيف عند العلماء.","accepted":null},
{"id":"din-171","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-172","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-173","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-174","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-175","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-177","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-178","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-181","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-182","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-184","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-185","action":"publish","reason":null,"question":null,"answers":null,"fact":"عبد الله بن عبّاس ابن عمّ النبي ﷺ، و ولّى من أكبر مفسّري القرآن.","accepted":null},
{"id":"din-186","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-187","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-188","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-189","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-190","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-193","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-194","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-195","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":["نوح","Nuh","Noé"]},
{"id":"din-196","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-197","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"din-199","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null},
{"id":"alghaz-52","action":"publish","reason":null,"question":null,"answers":null,"fact":null,"accepted":null}
]
$archivees$::jsonb) as x(id text, action text, reason text, why text, question text, answers jsonb, fact text, accepted jsonb);

-- 1. Gardées archivées : motif renseigné
update public.questions q
set archive_reason = d.reason
from _decision d
where d.action = 'archive' and q.id = d.id and q.status = 'archived' and q.archive_reason is null;

-- 2. Remises en jeu (avec corrections éventuelles)
update public.questions q
set status         = 'published',
    archive_reason = null,
    question = coalesce(d.question, q.question),
    answers  = case when d.answers is null then q.answers else array(select e.v from jsonb_array_elements_text(d.answers) with ordinality as e(v, n) order by e.n) end,
    correct  = case when d.answers is null then q.correct else 0 end,
    fact     = case when d.fact is null then q.fact else nullif(d.fact, '') end,
    accepted = case when d.accepted is null then q.accepted else array(select e.v from jsonb_array_elements_text(d.accepted) with ordinality as e(v, n) order by e.n) end
from _decision d
where d.action = 'publish' and q.id = d.id and q.status = 'archived' and q.archive_reason is null;

-- Vérification : « ok » partout
select d.id, d.action, coalesce(d.reason, '') as motif, coalesce(d.why, '') as pourquoi, q.status,
       case
         when q.id is null then 'introuvable'
         when d.action = 'archive' and q.status = 'archived' and q.archive_reason = d.reason then 'ok'
         when d.action = 'publish' and q.status = 'published' then 'ok'
         else 'à revoir (modifiée depuis l''admin ?)'
       end as resultat
from _decision d
left join public.questions q on q.id = d.id
order by resultat desc, d.action, d.id;

commit;

-- Ce qui reste sans motif, par thème
select topic_id, count(*) as archivees_sans_motif
from public.questions
where status = 'archived' and archive_reason is null
group by topic_id
order by 2 desc;
