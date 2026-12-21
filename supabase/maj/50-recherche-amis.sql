-- =====================================================================
--  Mise à jour n°50 — 🔎 Recherche d'amis par morceau de pseudo
--
--  Avant : il fallait taper le pseudo EXACT de son ami. Maintenant le jeu propose une liste dès 2 lettres
--  (« sam » → Sami, Samir, Hassam…) et on choisit son ami dedans.
--  - Insensible aux majuscules et aux variantes d'écriture arabe : أ إ آ ٱ = ا, ى = ي, ة = ه, ـ ignoré
--    (« احمد » trouve « أحمد ») ;
--  - ordre : pseudo identique, puis commençant par la saisie, puis la contenant ; 8 résultats au plus ;
--  - jamais soi-même ni les joueurs bannis ; montre seulement pseudo, avatar et ولاية (déjà publics
--    dans les classements) + où on en est avec ce joueur (ami, demande envoyée / reçue).
--
--  Prérequis : 49-amis-invitations.sql. SQL Editor → New query → coller tout le fichier → Run. Ré-exécutable.
-- =====================================================================
begin;

-- Clé de comparaison d'un pseudo (minuscules + lettres arabes unifiées)
create or replace function public.pseudo_key(p text)
returns text
language sql
immutable
set search_path = public
as $$
  select translate(lower(btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g'))), 'أإآٱىةـ', 'اااايه');
$$;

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
        and public.pseudo_key(p.pseudo) like '%' || pat || '%'
      order by ord, char_length(p.pseudo), lower(p.pseudo)
      limit 8
    ) r
  ), '[]'::jsonb);
end $$;

revoke all on function public.friends_search(text) from public, anon;
grant execute on function public.friends_search(text) to authenticated;

commit;


