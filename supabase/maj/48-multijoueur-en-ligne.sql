-- =====================================================================
--  Mise à jour n°48 — 🌐 Multijoueur en ligne (salles privées Supabase Realtime)
--
--  Le jeu (js/modes/online.js, via supabase-js) ouvre un canal PRIVÉ « room:CODE » par salle :
--    - Broadcast : messages de la partie (questions, réponses, scores) ;
--    - Presence  : qui est dans la salle (pseudo + avatar).
--  Rien n'est stocké dans la base : les salles n'existent que tant que des joueurs sont connectés.
--
--  Règles ci-dessous (RLS de realtime.messages) : seuls les joueurs CONNECTÉS, avec un profil et non
--  bannis, peuvent écouter / envoyer, et seulement sur des canaux « room: » + code de 5 caractères.
--
--  1. SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
--  2. (Recommandé) Project Settings → Realtime → décocher « Allow public access » :
--     seuls les canaux privés (protégés par ces règles) sont alors acceptés.
--  Sans ce fichier, l'entrée dans une salle est refusée (message « اللعب أونلاين موش محلول توّا »).
-- =====================================================================
begin;

-- Joueur autorisé : connecté, avec un profil, pas banni (security definer : lit profiles sans dépendre de ses règles)
create or replace function public.can_play_online()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and not p.banned);
$$;
revoke all on function public.can_play_online() from public, anon;
grant execute on function public.can_play_online() to authenticated;

-- Code de salle : 5 caractères parmi ABCDEFGHJKMNPQRSTUVWXYZ23456789 (comme dans js/modes/online.js)
drop policy if exists "online_rooms_receive" on realtime.messages;
create policy "online_rooms_receive" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and realtime.topic() ~ '^room:[A-HJKMNP-Z2-9]{5}$'
    and public.can_play_online()
  );

drop policy if exists "online_rooms_send" on realtime.messages;
create policy "online_rooms_send" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and realtime.topic() ~ '^room:[A-HJKMNP-Z2-9]{5}$'
    and public.can_play_online()
  );

commit;

