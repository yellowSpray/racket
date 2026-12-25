-- ===========================================================================
-- 42 - LES EVENEMENTS OUVERTS DES AUTRES CLUBS
-- ===========================================================================
--
-- Cree `get_discoverable_events()`, lue par la vue « Autres événements » de
-- l'espace joueur. Aucune table ni aucune regle d'acces n'est modifiee.
--
-- LE DEFAUT. La page lisait `events` en direct et triait sur
-- `events.start_date`, colonne supprimee par la migration 14. La requete
-- echouait a chaque appel, et la liste etait toujours vide.
--
-- POURQUOI PAS SEULEMENT CORRIGER LA REQUETE. Les dates vivent dans
-- `event_rounds` et les inscrits dans `event_players`, et un joueur ne lit ni
-- l'une ni l'autre pour un club qui n'est pas le sien. La requete corrigee
-- rendait donc des evenements sans dates et avec zero inscrit.
--
-- POURQUOI UNE FONCTION ET PAS DES REGLES PLUS LARGES. Ouvrir ces deux tables
-- aux visiteurs montrerait qui joue ou, dans tous les clubs ouverts. La
-- fonction ne rend que ce que la page affiche : un nombre d'inscrits, jamais
-- leurs identifiants, et pas le jeton d'invitation non plus.
--
-- CE QU'ELLE REND. Une ligne par evenement d'un autre club, si ce club accepte
-- les visiteurs et si une serie est en cours ou a venir. La serie en cours
-- passe devant, sinon la prochaine. Un evenement dont tout est termine ne se
-- rejoint plus, il n'est pas propose.
--
-- Verifie sur PostgreSQL 16, migrations 01 a 41 jouees avant. Scenarios en fin
-- de fichier. Ce fichier est rejouable.
-- ===========================================================================

CREATE OR REPLACE FUNCTION public.get_discoverable_events()
RETURNS TABLE (
    id                uuid,
    event_name        text,
    club_name         text,
    visitor_fee       numeric,
    country           text,
    region            text,
    round_number      int,
    start_date        date,
    end_date          date,
    player_count      int,
    my_request_status text
)
LANGUAGE sql
SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
    SELECT e.id,
           e.event_name,
           c.club_name,
           coalesce(c.visitor_fee, 0),
           c.country,
           c.region,
           r.round_number,
           r.start_date,
           r.end_date,
           -- Les joueurs de la serie, sinon ceux de ses tableaux, sinon les
           -- inscrits de l'evenement quand la serie n'est pas encore composee.
           coalesce(
             nullif((SELECT count(DISTINCT ep.profile_id)
                       FROM public.event_players ep
                      WHERE ep.round_id = r.id), 0),
             nullif((SELECT count(DISTINCT gp.profile_id)
                       FROM public.group_players gp
                       JOIN public.groups g ON g.id = gp.group_id
                      WHERE g.round_id = r.id), 0),
             (SELECT count(*)
                FROM public.event_players ep
               WHERE ep.event_id = e.id AND ep.round_id IS NULL)
           )::int,
           (SELECT vr.status::text
              FROM public.visitor_requests vr
             WHERE vr.event_id = e.id
               AND vr.profile_id = (SELECT auth.uid()))
      FROM public.events e
      JOIN public.clubs  c ON c.id = e.club_id
      JOIN LATERAL (
             SELECT er.id, er.round_number, er.start_date, er.end_date
               FROM public.event_rounds er
              WHERE er.event_id = e.id
                AND er.status IN ('active', 'upcoming')
              ORDER BY (er.status = 'active') DESC, er.start_date, er.round_number
              LIMIT 1
           ) r ON true
     WHERE (SELECT auth.uid()) IS NOT NULL
       AND c.open_to_visitors
       AND e.club_id IS DISTINCT FROM public.get_user_club_id()
     ORDER BY r.start_date, e.event_name;
$$;

-- Meme regle que la migration 30 : rien pour un visiteur non connecte.
REVOKE ALL ON FUNCTION public.get_discoverable_events() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_discoverable_events() TO authenticated;

-- PostgREST garde le schema en memoire : sans ce signal, la fonction peut
-- rester introuvable quelques minutes apres sa creation.
NOTIFY pgrst, 'reload schema';

-- ===========================================================================
-- Scenarios joues
-- ===========================================================================
--   1. serie en cours et serie a venir       la serie en cours est rendue
--   2. seulement des series a venir          la plus proche est rendue
--   3. toutes les series terminees           evenement absent
--   4. evenement sans serie                  evenement absent
--   5. club ferme aux visiteurs              evenement absent
--   6. evenement de son propre club          absent, meme si le club est ouvert
--   7. joueur sans club                      voit tous les clubs ouverts
--   8. demande d'un autre joueur             son statut n'apparait pas
--   9. serie sans inscription mais en boxes  compte les joueurs des boxes
--  10. visiteur non connecte                 execution refusee
--  11. les tables restent fermees            toujours aucune serie ni aucun
--                                            inscrit d'un autre club en direct
