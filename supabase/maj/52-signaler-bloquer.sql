-- =====================================================================
--  Mise à jour n°52 — 🚩 Signaler et 🚫 bloquer un joueur (Apple 1.2 / Google « contenu des utilisateurs »)
--
--  Ce que les stores exigent dès que des joueurs se voient entre eux (pseudos, jeu en ligne, amis) :
--    ✅ filtre des pseudos grossiers          → déjà fait (maj/42)
--    ✅ signaler un joueur depuis l'appli      → report_player()  (classements, amis, salle en ligne)
--    ✅ bloquer un joueur                      → block_player()   (il disparaît de mes amis / recherches,
--                                                ne peut plus m'ajouter ni m'inviter ; masqué dans le jeu)
--    ✅ réaction rapide                         → page admin « 👥 Joueurs → 🚩 Signalements » (à traiter < 24 h)
--                                                + suspension automatique dès 3 joueurs différents en 7 jours
--
--  - Les joueurs ne lisent RIEN dans ces tables : tout passe par les fonctions ci-dessous.
--  - Signaler marche aussi sans compte (classements publics) : limité à 100 signalements anonymes / heure.
--  - Bloquer demande un compte (sans compte, le jeu garde la liste sur le téléphone).
--
--  Prérequis : 02, 42, 49 et 50. SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- Blocages : « blocker » ne veut plus rien voir de « blocked »
-- ---------------------------------------------------------------------
create table if not exists public.player_blocks (
  blocker    uuid not null references public.profiles (id) on delete cascade,
  blocked    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists player_blocks_blocked_idx on public.player_blocks (blocked);
alter table public.player_blocks enable row level security;
revoke all on public.player_blocks from anon, authenticated;

-- ---------------------------------------------------------------------
-- Signalements de joueurs (traités dans la page admin)
-- ---------------------------------------------------------------------
create table if not exists public.player_reports (
  id              bigint generated always as identity primary key,
  reporter        uuid references public.profiles (id) on delete set null, -- null = sans compte
  reported        uuid not null references public.profiles (id) on delete cascade,
  reported_pseudo text not null,                                          -- pseudo au moment du signalement
  reason          text not null check (reason in ('pseudo', 'insult', 'cheat', 'spam', 'other')),
  context         text not null default 'other'
                  check (context in ('ranking', 'friends', 'search', 'invite', 'online', 'other')),
  excerpt         text check (char_length(excerpt) <= 120),               -- ex. réponse écrite en ligne
  status          text not null default 'pending' check (status in ('pending', 'done', 'dismissed')),
  created_at      timestamptz not null default now(),
  handled_at      timestamptz
);
create index if not exists player_reports_status_idx on public.player_reports (status, created_at desc);
create index if not exists player_reports_reported_idx on public.player_reports (reported, created_at desc);
create index if not exists player_reports_reporter_idx on public.player_reports (reporter, created_at desc);
alter table public.player_reports enable row level security;
revoke all on public.player_reports from anon, authenticated;
grant select, update on public.player_reports to authenticated;

-- Lecture et traitement : admins seulement (page admin)
drop policy if exists player_reports_admin_select on public.player_reports;
create policy player_reports_admin_select on public.player_reports
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists player_reports_admin_update on public.player_reports;
create policy player_reports_admin_update on public.player_reports
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));


-- =====================================================================
--  Fonctions internes
-- =====================================================================

-- L'un des deux a-t-il bloqué l'autre ?
create or replace function public.blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.player_blocks
    where (blocker = p_a and blocked = p_b) or (blocker = p_b and blocked = p_a)
  );
$$;


-- =====================================================================
--  Fonctions appelées par le jeu (js/moderation.js)
-- =====================================================================

-- 🚩 Signaler un joueur (avec ou sans compte)
create or replace function public.report_player(
  p_user uuid, p_reason text, p_context text default 'other', p_excerpt text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  me public.profiles;
  t public.profiles;
  v_reporter uuid;
  v_context text := case when p_context in ('ranking', 'friends', 'search', 'invite', 'online') then p_context
                         else 'other' end;
  v_excerpt text := nullif(left(btrim(regexp_replace(coalesce(p_excerpt, ''), '\s+', ' ', 'g')), 120), '');
  v_auto boolean := false;
begin
  if coalesce(p_reason, '') not in ('pseudo', 'insult', 'cheat', 'spam', 'other') then
    raise exception 'report_invalid';
  end if;
  select * into t from public.profiles where id = p_user;
  if t.id is null then
    raise exception 'player_not_found';
  end if;
  if uid is not null then
    select * into me from public.profiles where id = uid;
    if me.banned then
      raise exception 'banned';
    end if;
    v_reporter := me.id; -- connecté sans profil : compté comme anonyme
  end if;
  if v_reporter = t.id then
    raise exception 'friend_self';
  end if;

  -- Anti-abus
  if v_reporter is not null then
    if exists (select 1 from public.player_reports
                where reporter = v_reporter and reported = t.id and status = 'pending') then
      return jsonb_build_object('status', 'already');
    end if;
    if (select count(*) from public.player_reports
         where reporter = v_reporter and created_at > now() - interval '1 day') >= 20 then
      raise exception 'report_rate';
    end if;
  else
    if (select count(*) from public.player_reports
         where reporter is null and created_at > now() - interval '1 hour') >= 100 then
      raise exception 'report_rate';
    end if;
    if (select count(*) from public.player_reports
         where reporter is null and reported = t.id and created_at > now() - interval '1 hour') >= 5 then
      return jsonb_build_object('status', 'already');
    end if;
  end if;

  insert into public.player_reports (reporter, reported, reported_pseudo, reason, context, excerpt)
  values (v_reporter, t.id, t.pseudo, p_reason, v_context, v_excerpt);

  -- Sécurité en attendant l'admin : 3 joueurs connectés différents en 7 jours → compte suspendu
  -- (il disparaît des classements, du jeu en ligne et des amis ; « ✅ Réactiver » dans la page admin)
  if v_reporter is not null and not t.banned
     and (select count(distinct reporter) from public.player_reports
           where reported = t.id and reporter is not null and status = 'pending'
             and created_at > now() - interval '7 days') >= 3 then
    update public.profiles set banned = true where id = t.id;
    v_auto := true;
  end if;

  return jsonb_build_object('status', 'sent', 'suspended', v_auto);
end $$;

-- 🚫 Bloquer : plus d'amitié, plus d'invitation, plus de recherche dans les deux sens
create or replace function public.block_player(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
  t public.profiles;
begin
  select * into t from public.profiles where id = p_user;
  if t.id is null then
    raise exception 'player_not_found';
  end if;
  if t.id = uid then
    raise exception 'friend_self';
  end if;
  if (select count(*) from public.player_blocks where blocker = uid) >= 500 then
    raise exception 'block_limit';
  end if;
  insert into public.player_blocks (blocker, blocked) values (uid, t.id) on conflict do nothing;
  delete from public.friendships
   where (requester = uid and addressee = t.id) or (requester = t.id and addressee = uid);
  delete from public.invites
   where (from_user = uid and to_user = t.id) or (from_user = t.id and to_user = uid);
  return jsonb_build_object('id', t.id, 'pseudo', t.pseudo, 'avatar', t.avatar);
end $$;

-- ✅ Débloquer
create or replace function public.unblock_player(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  delete from public.player_blocks where blocker = uid and blocked = p_user;
end $$;

-- Ma liste de joueurs bloqués
create or replace function public.my_blocks()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'avatar', p.avatar)
      order by b.created_at desc)
    from public.player_blocks b
    join public.profiles p on p.id = b.blocked
    where b.blocker = uid
  ), '[]'::jsonb);
end $$;


-- =====================================================================
--  Fonctions existantes mises à jour : les blocages sont respectés
-- =====================================================================

-- friends_list (maj/49) : sans les joueurs bloqués
create or replace function public.friends_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'pseudo', p.pseudo,
      'avatar', p.avatar,
      'status', case when f.status = 'accepted' then 'friend'
                     when f.requester = uid then 'outgoing'
                     else 'incoming' end
    ) order by lower(p.pseudo))
    from public.friendships f
    join public.profiles p on p.id = case when f.requester = uid then f.addressee else f.requester end
    where (f.requester = uid or f.addressee = uid) and not p.banned
      and not public.blocked_between(uid, p.id)
  ), '[]'::jsonb);
end $$;

-- friend_add (maj/49) : impossible d'ajouter (ou d'être ajouté par) un joueur bloqué
create or replace function public.friend_add(p_pseudo text default null, p_user uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
  me public.profiles;
  t public.profiles;
  f public.friendships;
begin
  select * into me from public.profiles where id = uid;
  if p_user is not null then
    select * into t from public.profiles where id = p_user;
  else
    select * into t from public.profiles
     where lower(pseudo) = lower(btrim(regexp_replace(coalesce(p_pseudo, ''), '\s+', ' ', 'g')));
  end if;
  if t.id is null or t.banned then
    raise exception 'friend_not_found';
  end if;
  if t.id = uid then
    raise exception 'friend_self';
  end if;
  if public.blocked_between(uid, t.id) then
    raise exception 'friend_not_found';
  end if;

  select * into f from public.friendships
   where (requester = uid and addressee = t.id) or (requester = t.id and addressee = uid);
  if found then
    if f.status = 'pending' and f.requester = t.id then
      update public.friendships set status = 'accepted', accepted_at = now()
       where requester = t.id and addressee = uid;
      perform public.friends_notify(t.id, 'friend',
        jsonb_build_object('kind', 'accepted', 'id', uid, 'pseudo', me.pseudo, 'avatar', me.avatar));
      return jsonb_build_object('status', 'friend', 'id', t.id, 'pseudo', t.pseudo, 'avatar', t.avatar);
    end if;
    return jsonb_build_object('status', case when f.status = 'accepted' then 'friend' else 'outgoing' end,
      'id', t.id, 'pseudo', t.pseudo, 'avatar', t.avatar);
  end if;

  if (select count(*) from public.friendships where requester = uid and status = 'pending') >= 50
     or (select count(*) from public.friendships
          where (requester = uid or addressee = uid) and status = 'accepted') >= 300 then
    raise exception 'friend_limit';
  end if;

  insert into public.friendships (requester, addressee) values (uid, t.id);
  perform public.friends_notify(t.id, 'friend',
    jsonb_build_object('kind', 'request', 'id', uid, 'pseudo', me.pseudo, 'avatar', me.avatar));
  return jsonb_build_object('status', 'outgoing', 'id', t.id, 'pseudo', t.pseudo, 'avatar', t.avatar);
exception
  when unique_violation then -- demande croisée au même instant
    return jsonb_build_object('status', 'outgoing', 'id', t.id, 'pseudo', t.pseudo, 'avatar', t.avatar);
end $$;

-- invite_friend (maj/49) : jamais vers / depuis un joueur bloqué
create or replace function public.invite_friend(p_user uuid, p_room text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
  me public.profiles;
  v_id bigint;
begin
  select * into me from public.profiles where id = uid;
  if coalesce(p_room, '') !~ '^[A-HJKMNP-Z2-9]{5}$' then
    raise exception 'room_invalid';
  end if;
  if not public.friends_are(uid, p_user)
     or public.blocked_between(uid, p_user)
     or exists (select 1 from public.profiles where id = p_user and banned) then
    raise exception 'not_friends';
  end if;
  if exists (select 1 from public.invites
              where from_user = uid and to_user = p_user and created_at > now() - interval '15 seconds')
     or (select count(*) from public.invites where from_user = uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'invite_rate';
  end if;

  delete from public.invites
   where (from_user = uid and to_user = p_user and created_at < now() - interval '15 seconds')
      or created_at < now() - interval '1 day';
  insert into public.invites (from_user, to_user, room) values (uid, p_user, p_room) returning id into v_id;
  perform public.friends_notify(p_user, 'invite', jsonb_build_object(
    'id', v_id, 'from', uid, 'pseudo', me.pseudo, 'avatar', me.avatar, 'room', p_room, 'at', now()));
  return jsonb_build_object('id', v_id);
end $$;

-- friends_search (maj/50) : jamais les joueurs bloqués (dans un sens ou dans l'autre)
create or replace function public.friends_search(p_query text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
  q text := left(public.pseudo_key(p_query), 16);
  pat text;
begin
  if char_length(q) < 2 then
    return '[]'::jsonb;
  end if;
  -- « % » et « _ » tapés par le joueur sont cherchés tels quels
  pat := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'pseudo', r.pseudo, 'avatar', r.avatar, 'governorate', r.governorate, 'status', r.status
    ) order by r.ord, char_length(r.pseudo), lower(r.pseudo))
    from (
      select p.id, p.pseudo, p.avatar, p.governorate,
             case when public.pseudo_key(p.pseudo) = q then 0
                  when public.pseudo_key(p.pseudo) like pat || '%' then 1
                  else 2 end as ord,
             case when f.status = 'accepted' then 'friend'
                  when f.requester = uid then 'outgoing'
                  when f.requester is not null then 'incoming'
                  else 'none' end as status
      from public.profiles p
      left join public.friendships f
        on (f.requester = uid and f.addressee = p.id) or (f.requester = p.id and f.addressee = uid)
      where p.id <> uid
        and not p.banned
        and not public.blocked_between(uid, p.id)
        and public.pseudo_key(p.pseudo) like '%' || pat || '%'
      order by ord, char_length(p.pseudo), lower(p.pseudo)
      limit 8
    ) r
  ), '[]'::jsonb);
end $$;

-- Classements (maj/02) : + identifiant du joueur, pour pouvoir le signaler ou le bloquer depuis le classement
create or replace function public.leaderboard_daily(p_day date)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with ranked as (
    select p.user_id, pr.pseudo, pr.avatar, pr.governorate, p.score, p.correct, p.total, p.grid,
      row_number() over (order by p.score desc, p.correct desc, p.created_at, p.id) as rank
    from public.plays p
    join public.profiles pr on pr.id = p.user_id
    where p.kind = 'daily' and p.day = p_day and not pr.banned
  )
  select jsonb_build_object(
    'players', (select count(*) from ranked),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', rank, 'id', user_id, 'pseudo', pseudo, 'avatar', avatar, 'governorate', governorate, 'score', score,
        'correct', correct, 'total', total, 'grid', grid, 'me', coalesce(user_id = auth.uid(), false)
      ) order by rank)
      from ranked where rank <= 50
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object('rank', rank, 'pseudo', pseudo, 'avatar', avatar, 'governorate', governorate,
        'score', score, 'correct', correct, 'total', total, 'grid', grid)
      from ranked where user_id = auth.uid()
    )
  );
$$;

create or replace function public.leaderboard_week()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with totals as (
    select p.user_id, sum(p.score)::integer as points, count(*)::integer as games
    from public.plays p
    where p.created_at >= public.week_start()
    group by p.user_id
  ),
  ranked as (
    select t.user_id, t.points, t.games, pr.pseudo, pr.avatar, pr.governorate, pr.xp,
      rank() over (order by t.points desc) as rank
    from totals t
    join public.profiles pr on pr.id = t.user_id
    where not pr.banned
  )
  select jsonb_build_object(
    'since', to_char(public.week_start() at time zone 'Africa/Tunis', 'YYYY-MM-DD'),
    'players', (select count(*) from ranked),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', rank, 'id', user_id, 'pseudo', pseudo, 'avatar', avatar, 'governorate', governorate, 'points', points,
        'games', games, 'xp', xp, 'me', coalesce(user_id = auth.uid(), false)
      ) order by rank, pseudo)
      from ranked where rank <= 50
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object('rank', rank, 'pseudo', pseudo, 'avatar', avatar, 'governorate', governorate,
        'points', points, 'games', games, 'xp', xp)
      from ranked where user_id = auth.uid()
    )
  );
$$;


-- =====================================================================
--  Droits
-- =====================================================================
revoke all on function public.blocked_between(uuid, uuid) from public, anon, authenticated;
revoke all on function public.report_player(uuid, text, text, text) from public;
revoke all on function public.block_player(uuid) from public, anon;
revoke all on function public.unblock_player(uuid) from public, anon;
revoke all on function public.my_blocks() from public, anon;
grant execute on function public.report_player(uuid, text, text, text) to anon, authenticated;
grant execute on function public.block_player(uuid) to authenticated;
grant execute on function public.unblock_player(uuid) to authenticated;
grant execute on function public.my_blocks() to authenticated;
grant execute on function public.leaderboard_daily(date) to anon, authenticated;
grant execute on function public.leaderboard_week() to anon, authenticated;

commit;

-- Contrôle : les 4 fonctions doivent apparaître
select proname from pg_proc
 where pronamespace = 'public'::regnamespace
   and proname in ('report_player', 'block_player', 'unblock_player', 'my_blocks')
 order by proname;



