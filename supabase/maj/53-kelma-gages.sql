-- =====================================================================
--  Mise à jour n°53 — 🎭 Gages des perdants de « 🔐 كلمة السرّ », gérés dans la page admin
--
--  À la fin d'une partie, l'équipe perdante choisit parmi 3 gages tirés au hasard : un 🎤 chant (sing),
--  un 💃 mouvement (move) et une 🎭 imitation / défi (act). Avec cette mise à jour, la liste est dans la base :
--  page admin → onglet « 🎭 Gages » pour ajouter, modifier, masquer ou supprimer, SANS redéployer le jeu
--  (les téléphones la reçoivent à l'ouverture de « كلمة السرّ », avec Internet ; sinon la dernière liste reçue,
--  ou la liste intégrée au jeu — L.kelma.gages dans js/lang.js).
--
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable : les gages de départ déjà présents
--  ne sont pas dupliqués (⚠️ un gage de départ SUPPRIMÉ dans l'admin reviendrait : masque-le plutôt).
-- =====================================================================
begin;

create table if not exists public.kelma_gages (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('sing', 'move', 'act')),
  text       text not null check (char_length(btrim(text)) between 3 and 160),
  active     boolean not null default true,
  sort       integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists kelma_gages_text_idx on public.kelma_gages (kind, btrim(text));

drop trigger if exists kelma_gages_touch on public.kelma_gages;
create trigger kelma_gages_touch
  before update on public.kelma_gages
  for each row execute function public.touch_updated_at();

alter table public.kelma_gages enable row level security;

-- Le jeu lit les gages actifs (sans compte) ; l'admin voit tout et modifie
drop policy if exists kelma_gages_select on public.kelma_gages;
create policy kelma_gages_select on public.kelma_gages
  for select using (active or (select public.is_admin()));
drop policy if exists kelma_gages_write on public.kelma_gages;
create policy kelma_gages_write on public.kelma_gages
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.kelma_gages to anon, authenticated;
grant insert, update, delete on public.kelma_gages to authenticated;

-- ---------------------------------------------------------------------
-- Gages de départ (mêmes que la liste intégrée au jeu)
-- ---------------------------------------------------------------------
insert into public.kelma_gages (kind, text, sort)
select x.kind, x.text, x.sort
from jsonb_to_recordset($g$
[
{"kind":"sing","sort":10,"text":"🎤 غنّي مقطع من أغنية تونسية قديمة (صليحة، الهادي الجويني، علية…)"},
{"kind":"sing","sort":20,"text":"🎤 غنّي جينيريك مسلسل رمضاني (شوفلي حل، نسيبتي العزيزة، الخطيفة…)"},
{"kind":"sing","sort":30,"text":"🎤 غنّي «عيد ميلاد سعيد» بصوت أوبرا"},
{"kind":"sing","sort":40,"text":"🎤 غنّي أغنية صغار و الناس الكل تصفّق معاك"},
{"kind":"sing","sort":50,"text":"🎤 غنّي نشيد فريقك المفضّل كأنك في الفيراج"},
{"kind":"sing","sort":60,"text":"🎤 غنّي مقطع من أغنية و بدّل كل كلمة بـ«بطاطا»"},
{"kind":"sing","sort":70,"text":"🎤 غنّي مقطع من أغنية فيروز بصوت رقيق برشا"},
{"kind":"sing","sort":80,"text":"🎤 اعمل موسيقى بفمّك (beatbox) 20 ثانية"},
{"kind":"sing","sort":90,"text":"🎤 غنّي مقطع مزود و الفريق الرابح يدربك على الطاولة"},
{"kind":"sing","sort":100,"text":"🎤 غنّي أغنية تحبّها: كل جملة بصوت (عالي، رقيق، خشين)"},
{"kind":"sing","sort":110,"text":"🎤 غنّي موّال طويل «آآآه يا ليل» قدّام الناس الكل"},
{"kind":"sing","sort":120,"text":"🎤 غنّي إشهار قديم من التلفزة التونسية"},
{"kind":"move","sort":10,"text":"💃 ارقص على إيقاع مزود 20 ثانية و الكل يدربك على الطاولة"},
{"kind":"move","sort":20,"text":"🤖 ارقص رقصة الروبو 20 ثانية"},
{"kind":"move","sort":30,"text":"💃 اعمل رقصة العرس التونسي و الفريق الرابح يزغرط"},
{"kind":"move","sort":40,"text":"🐔 امشي كيف الدجاجة و انت تقاقي دورة في البيت"},
{"kind":"move","sort":50,"text":"🕶️ امشي كيف عارض أزياء من آخر البيت لأوّلو"},
{"kind":"move","sort":60,"text":"🐸 نقّز كيف الجرانة 5 مرّات و قول «قرّ قرّ»"},
{"kind":"move","sort":70,"text":"🦩 اقعد على ساق وحدة 30 ثانية بلا ما تطيح"},
{"kind":"move","sort":80,"text":"🕺 قلّد خطوة رقص مشهورة (مايكل جاكسون، الماكارينا…)"},
{"kind":"move","sort":90,"text":"💪 قوم و اقعد 10 مرّات و انت تعدّ بالفرنسي"},
{"kind":"move","sort":100,"text":"🧊 تجمّد كيف التمثال 30 ثانية و الفريق الرابح يحاول يضحّكك"},
{"kind":"move","sort":110,"text":"🐒 امشي كيف القرد و قلّد صوتو"},
{"kind":"move","sort":120,"text":"🎾 اعمل روحك تلعب ماتش تنس بالـ ralenti"},
{"kind":"act","sort":10,"text":"🎭 قلّد شخصية من «شوفلي حل» حتّى يعرفوها (سليمان، السبوعي، فوشيكة…)"},
{"kind":"act","sort":20,"text":"🎭 قلّد واحد من الحاضرين و الباقين يحزرو شكون"},
{"kind":"act","sort":30,"text":"📺 قدّم نشرة الأخبار و أعلن نتيجة اللعبة بكل جدّية"},
{"kind":"act","sort":40,"text":"🌦️ قدّم النشرة الجوية متاع غدوة كأنك في التلفزة"},
{"kind":"act","sort":50,"text":"📢 برّح كيف بيّاع في السوق على حاجة موجودة في البيت"},
{"kind":"act","sort":60,"text":"⚽ علّق على اللي صاير في البيت 30 ثانية كيف معلّق ماتش"},
{"kind":"act","sort":70,"text":"🧓 احكي كيف جدّك ولا جدّتك و انت تعطي نصيحة للفريق الرابح"},
{"kind":"act","sort":80,"text":"👶 احكي كيف طفل صغير حتّى نهاية اللعبة الجاية"},
{"kind":"act","sort":90,"text":"🗣️ قول «خيط حرير على حيط خليل» 3 مرّات بالزربة"},
{"kind":"act","sort":100,"text":"🗺️ قول «خسرنا اليوم و نربحو غدوة» بلهجة صفاقس، الساحل و الجنوب"},
{"kind":"act","sort":110,"text":"🧑‍🍳 اشرح كيفاش تطيّب الكسكسي كأنك شاف في برنامج طبخ"},
{"kind":"act","sort":120,"text":"👑 نادي الفريق الرابح «سيدي» ولا «لالّة» حتّى اللعبة الجاية"},
{"kind":"act","sort":130,"text":"🙏 قول لكل واحد من الفريق الرابح حاجة باهية فيه"},
{"kind":"act","sort":140,"text":"😂 احكي نكتة… و لازم واحد على الأقل يضحك (كان لا، نكتة أخرى!)"},
{"kind":"act","sort":150,"text":"🐫 قلّد صوت 5 حيوانات ورا بعضهم"},
{"kind":"act","sort":160,"text":"😐 شوف في عينين واحد من الفريق الرابح 30 ثانية بلا ما تضحك"}
]
$g$::jsonb) as x(kind text, text text, sort integer)
on conflict do nothing;

commit;

-- Vérification : nombre de gages par type
select kind, count(*) filter (where active) as actifs, count(*) as total
from public.kelma_gages group by kind order by kind;

