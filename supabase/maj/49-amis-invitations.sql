-- =====================================================================
--  Mise à jour n°49 — 👥 Amis & invitations directes au jeu en ligne
--
--  - On devient amis avec le pseudo du joueur (ou d'un clic sur « ➕ » dans une salle) ; l'autre accepte.
--  - Un ami s'invite d'un clic dans une salle : il reçoit l'invitation sur son téléphone (bandeau dans le jeu,
--    notification si l'appli est en arrière-plan) et entre directement dans la salle, sans lien ni code.
--  - Temps réel : chaque joueur écoute son canal privé « user:<son id> » ; seul le serveur y écrit
--    (realtime.send, depuis les fonctions ci-dessous). Les invitations sont aussi gardées 10 min dans la
--    table invites : un joueur qui ouvre le jeu juste après les voit quand même.
--  - Les joueurs ne lisent / n'écrivent RIEN directement : tout passe par les fonctions ci-dessous.
--
--  Prérequis : 02-comptes-classements.sql et 48-multijoueur-en-ligne.sql.
--  SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- Amitiés : une ligne par paire (demande « pending » → « accepted »)
-- ---------------------------------------------------------------------
create table if not exists public.friendships (
  requester   uuid not null references public.profiles (id) on delete cascade,
  addressee   uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee_idx on public.friendships (addressee);
alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;

-- ---------------------------------------------------------------------
-- Invitations à une salle en ligne (valables 10 min, nettoyées automatiquement)
-- ---------------------------------------------------------------------
create table if not exists public.invites (
  id         bigint generated always as identity primary key,
  from_user  uuid not null references public.profiles (id) on delete cascade,
  to_user    uuid not null references public.profiles (id) on delete cascade,
  room       text not null check (room ~ '^[A-HJKMNP-Z2-9]{5}$'),
  created_at timestamptz not null default now()
);
create index if not exists invites_to_idx on public.invites (to_user, created_at desc);
create index if not exists invites_from_idx on public.invites (from_user, created_at desc);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;


-- =====================================================================
--  Fonctions internes
-- =====================================================================

-- Joueur connecté, avec un profil, pas banni → son id
create or replace function public.friends_check()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  b boolean;
begin
  if uid is null then
    raise exception 'not_signed_in';
  end if;
  select banned into b from public.profiles where id = uid;
  if b is null then
    raise exception 'no_profile';
  end if;
  if b then
    raise exception 'banned';
  end if;
  return uid;
end $$;

-- Message temps réel vers le canal privé d'un joueur (jamais bloquant : sans Realtime, il verra tout plus tard)
create or replace function public.friends_notify(p_to uuid, p_event text, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform realtime.send(p_payload, p_event, 'user:' || p_to::text, true);
exception
  when others then
    null;
end $$;

-- Sommes-nous amis ?
create or replace function public.friends_are(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and ((requester = p_a and addressee = p_b) or (requester = p_b and addressee = p_a))
  );
$$;


-- =====================================================================
--  Fonctions appelées par le jeu (js/friends.js)
-- =====================================================================

-- Ma liste : amis, demandes reçues (incoming) et envoyées (outgoing)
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
  ), '[]'::jsonb);
end $$;

-- Ajouter un ami par son pseudo (ou son id, depuis une salle). S'il m'avait déjà demandé → amis tout de suite.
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

-- Répondre à une demande reçue
create or replace function public.friend_respond(p_user uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
  me public.profiles;
begin
  select * into me from public.profiles where id = uid;
  if p_accept then
    update public.friendships set status = 'accepted', accepted_at = now()
     where requester = p_user and addressee = uid and status = 'pending';
    if not found then
      raise exception 'friend_not_found';
    end if;
    perform public.friends_notify(p_user, 'friend',
      jsonb_build_object('kind', 'accepted', 'id', uid, 'pseudo', me.pseudo, 'avatar', me.avatar));
    return jsonb_build_object('status', 'friend');
  end if;
  delete from public.friendships where requester = p_user and addressee = uid and status = 'pending';
  return jsonb_build_object('status', 'none');
end $$;

-- Retirer un ami / annuler une demande envoyée
create or replace function public.friend_remove(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  delete from public.friendships
   where (requester = uid and addressee = p_user) or (requester = p_user and addressee = uid);
  delete from public.invites
   where (from_user = uid and to_user = p_user) or (from_user = p_user and to_user = uid);
end $$;

-- Inviter un ami dans ma salle (anti-spam : 1 fois / 15 s par ami, 60 / heure)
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

-- Ma boîte : nombre de demandes d'amis reçues + invitations des 10 dernières minutes
create or replace function public.my_inbox()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  return jsonb_build_object(
    'requests', (
      select count(*) from public.friendships f
      join public.profiles p on p.id = f.requester
      where f.addressee = uid and f.status = 'pending' and not p.banned),
    'invites', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'from', i.from_user, 'pseudo', p.pseudo, 'avatar', p.avatar, 'room', i.room, 'at', i.created_at
      ) order by i.created_at desc)
      from (select * from public.invites
             where to_user = uid and created_at > now() - interval '10 minutes'
             order by created_at desc limit 5) i
      join public.profiles p on p.id = i.from_user
      where not p.banned and public.friends_are(uid, i.from_user)
    ), '[]'::jsonb)
  );
end $$;

-- Invitation vue (acceptée ou refusée)
create or replace function public.invite_dismiss(p_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.friends_check();
begin
  delete from public.invites where id = p_id and to_user = uid;
end $$;


-- =====================================================================
--  Droits : seulement les joueurs connectés ; les fonctions internes ne sont pas appelables
-- =====================================================================
revoke all on function public.friends_check() from public, anon;
revoke all on function public.friends_notify(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.friends_are(uuid, uuid) from public, anon, authenticated;
revoke all on function public.friends_list() from public, anon;
revoke all on function public.friend_add(text, uuid) from public, anon;
revoke all on function public.friend_respond(uuid, boolean) from public, anon;
revoke all on function public.friend_remove(uuid) from public, anon;
revoke all on function public.invite_friend(uuid, text) from public, anon;
revoke all on function public.my_inbox() from public, anon;
revoke all on function public.invite_dismiss(bigint) from public, anon;
grant execute on function public.friends_check() to authenticated;
grant execute on function public.friends_list() to authenticated;
grant execute on function public.friend_add(text, uuid) to authenticated;
grant execute on function public.friend_respond(uuid, boolean) to authenticated;
grant execute on function public.friend_remove(uuid) to authenticated;
grant execute on function public.invite_friend(uuid, text) to authenticated;
grant execute on function public.my_inbox() to authenticated;
grant execute on function public.invite_dismiss(bigint) to authenticated;


-- =====================================================================
--  Realtime : chacun ne peut ÉCOUTER que son propre canal « user:<id> » (aucune règle d'écriture :
--  seul le serveur y envoie, via friends_notify)
-- =====================================================================
drop policy if exists "user_inbox_receive" on realtime.messages;
create policy "user_inbox_receive" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and realtime.topic() = 'user:' || (select auth.uid())::text
  );

commit;


