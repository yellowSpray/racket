-- ===========================================================================
-- 43 - ON S'INSCRIT A L'EVENEMENT, PAS A UNE SERIE
-- ===========================================================================
--
-- Regle dite par Tim le 25 decembre 2026. Un evenement continue de serie en
-- serie. Un joueur s'y inscrit une fois, et le quitte une fois. S'il part en
-- pleine serie, il joue ses matchs jusqu'au bout et n'est plus dans la liste
-- de la serie suivante.
--
-- DEUX LIGNES, DEUX SENS, dans `event_players` :
--
--   round_id NULL     le joueur est inscrit a l'evenement
--   round_id = serie  le joueur joue cette serie-la
--
-- La premiere existait depuis la migration 19, mais n'etait lue que pour la
-- premiere serie. Les suivantes reprenaient les joueurs des tableaux de la
-- precedente : un inscrit n'arrivait jamais chez l'organisateur, et un joueur
-- parti revenait. L'application preremplit desormais une nouvelle serie avec
-- les inscrits de l'evenement.
--
-- LANCER D'ABORD `audit_inscriptions_avant_43.sql`, qui ne modifie rien et
-- montre qui sera inscrit a quoi.
--
-- Verifie sur PostgreSQL 16, migrations 01 a 42 jouees avant. Scenarios en fin
-- de fichier.
--
-- Ce fichier est rejouable : la remise a plat de la partie A ne tourne qu'une
-- fois. La rejouer reinscrirait un joueur parti entre-temps.
-- ===========================================================================

BEGIN;

-- ===========================================================================
-- A. Remettre la liste des inscrits d'aplomb, une seule fois
-- ===========================================================================
-- Est inscrit a l'evenement celui qui joue sa derniere serie composee. Les
-- lignes sans serie plus anciennes que cette serie sont retirees : elles
-- datent d'avant le cloisonnement et melangent deux evenements. Une ligne plus
-- recente est gardee, c'est quelqu'un qui s'est inscrit depuis.
--
-- Aucune ligne rattachee a une serie n'est supprimee : la supprimer effacerait
-- aussi le paiement visiteur encore impaye, voir la migration 21.

DO $reprise$
DECLARE
    v_retirees int;
    v_ajoutees int;
BEGIN
    IF to_regprocedure('public.trg_inscription_a_l_evenement()') IS NOT NULL THEN
        RAISE NOTICE 'remise a plat deja faite, rien a reprendre';
        RETURN;
    END IF;

    CREATE TEMP TABLE derniere_serie ON COMMIT DROP AS
    SELECT DISTINCT ON (r.event_id) r.event_id, r.id AS round_id, r.created_at
      FROM public.event_rounds r
     WHERE EXISTS (SELECT 1 FROM public.event_players ep WHERE ep.round_id = r.id)
        OR EXISTS (SELECT 1 FROM public.groups g
                     JOIN public.group_players gp ON gp.group_id = g.id
                    WHERE g.round_id = r.id)
     ORDER BY r.event_id, r.round_number DESC;

    -- Une serie composee avant la migration 19 n'a que ses tableaux.
    INSERT INTO public.event_players (event_id, profile_id, round_id)
    SELECT DISTINCT d.event_id, gp.profile_id, d.round_id
      FROM derniere_serie d
      JOIN public.groups g         ON g.round_id = d.round_id
      JOIN public.group_players gp ON gp.group_id = g.id
     WHERE NOT EXISTS (SELECT 1 FROM public.event_players ep WHERE ep.round_id = d.round_id)
    ON CONFLICT DO NOTHING;

    DELETE FROM public.event_players ep
     USING derniere_serie d
     WHERE ep.event_id = d.event_id
       AND ep.round_id IS NULL
       AND coalesce(ep.registered_at, '-infinity') <= coalesce(d.created_at, 'infinity')
       AND NOT EXISTS (SELECT 1 FROM public.event_players j
                        WHERE j.round_id = d.round_id AND j.profile_id = ep.profile_id);
    GET DIAGNOSTICS v_retirees = ROW_COUNT;

    INSERT INTO public.event_players (event_id, profile_id)
    SELECT d.event_id, j.profile_id
      FROM derniere_serie d
      JOIN public.event_players j ON j.round_id = d.round_id
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS v_ajoutees = ROW_COUNT;

    RAISE NOTICE 'inscriptions a l''evenement : % retirees, % ajoutees', v_retirees, v_ajoutees;
END;
$reprise$;


-- ===========================================================================
-- B. Une serie en preparation suit les inscriptions
-- ===========================================================================
-- Une serie sans tableau n'est qu'une liste. Qui s'inscrit y entre, qui part en
-- sort. Des que ses tableaux existent elle ne bouge plus : c'est ce qui laisse
-- un joueur parti finir ses matchs.
--
-- Une liste encore vide reste vide : elle se remplira avec tous les inscrits a
-- l'ouverture de la serie. Y ecrire un seul joueur la ferait passer pour deja
-- composee, avec lui pour seul inscrit.

CREATE OR REPLACE FUNCTION public.trg_inscription_a_l_evenement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.event_players (event_id, profile_id, round_id)
        SELECT NEW.event_id, NEW.profile_id, r.id
          FROM public.event_rounds r
         WHERE r.event_id = NEW.event_id
           AND r.status <> 'completed'
           AND NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.round_id = r.id)
           AND EXISTS (SELECT 1 FROM public.event_players ep WHERE ep.round_id = r.id)
        ON CONFLICT DO NOTHING;
    ELSE
        DELETE FROM public.event_players ep
         USING public.event_rounds r
         WHERE ep.round_id   = r.id
           AND ep.profile_id = OLD.profile_id
           AND r.event_id    = OLD.event_id
           AND r.status <> 'completed'
           AND NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.round_id = r.id);
    END IF;
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_inscription_a_l_evenement() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_inscription_ajoutee ON public.event_players;
CREATE TRIGGER trg_inscription_ajoutee
AFTER INSERT ON public.event_players
FOR EACH ROW WHEN (NEW.round_id IS NULL)
EXECUTE FUNCTION public.trg_inscription_a_l_evenement();

DROP TRIGGER IF EXISTS trg_inscription_retiree ON public.event_players;
CREATE TRIGGER trg_inscription_retiree
AFTER DELETE ON public.event_players
FOR EACH ROW WHEN (OLD.round_id IS NULL)
EXECUTE FUNCTION public.trg_inscription_a_l_evenement();

COMMENT ON COLUMN public.event_players.round_id IS
    'NULL : inscrit a l''evenement, donc repris a chaque nouvelle serie. Sinon : joue cette serie.';

COMMIT;

-- ===========================================================================
-- Scenarios joues
-- ===========================================================================
--   1. reprise : les joueurs de la derniere serie deviennent inscrits
--   2. reprise : une vieille ligne etrangere part, une recente reste
--   3. reprise : un evenement sans serie composee garde ses inscrits
--   4. reprise : une serie qui n'a que ses tableaux est completee
--   5. depart en pleine serie : la serie et les matchs ne bougent pas
--   6. depart : les series passees et leurs paiements restent
--   7. depart quand la suivante est en preparation : il en sort
--   8. inscription quand la suivante est en preparation : il y entre
--   9. inscription quand la suivante est vide : elle reste vide
--  10. un joueur ne desinscrit pas quelqu'un d'autre
--  11. rejouer le fichier ne reinscrit pas un joueur parti
--  12. supprimer une serie ou un evenement passe toujours
