import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { logger } from "@/lib/logger"
import { resolveRegisteredIds, type RegistrationSource } from "@/lib/roundRegistrations"

/** Ligne de la jointure groups > group_players. */
interface GroupRow { group_players: { profile_id: string }[] | null }

const profileIdsOf = (rows: GroupRow[] | null) =>
    (rows ?? []).flatMap(g => (g.group_players ?? []).map(gp => gp.profile_id))

/**
 * Les joueurs d'une série, et les moyens de modifier cette liste.
 *
 * DEUX LIGNES, DEUX SENS dans `event_players`. Sans série, le joueur est inscrit
 * à l'événement ; avec une série, il joue celle-là. Une série neuve part des
 * inscrits de l'événement, voir `resolveRegisteredIds`.
 *
 * Quand la liste est héritée (tableaux de la série, inscrits de l'événement),
 * elle est immédiatement écrite comme inscriptions de la série. Sans cette
 * matérialisation, retirer un joueur hérité ne supprimerait aucune ligne et il
 * reviendrait au rechargement. Elle n'inscrit personne à l'événement : ouvrir
 * une série réinscrirait un joueur parti pendant qu'elle se joue.
 *
 * AJOUTER OU RETIRER QUELQU'UN VAUT POUR LA SUITE, sur la dernière série : le
 * joueur entre dans l'événement ou le quitte. Corriger une série passée ne dit
 * rien de la prochaine, et ne touche qu'à elle.
 *
 * @param eventId - événement de la série
 * @param roundId - série configurée
 * @param derniere - vrai si aucune série de l'événement ne la suit
 */
export function useRoundRegistrations(
    eventId: string | null,
    roundId: string | null,
    derniere: boolean,
) {
    const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set())
    const [source, setSource] = useState<RegistrationSource>("round")
    const [loading, setLoading] = useState(true)

    const materialize = useCallback(async (ids: string[]) => {
        if (!eventId || !roundId || ids.length === 0) return
        await supabase.from("event_players").upsert(
            ids.map(profile_id => ({ event_id: eventId, profile_id, round_id: roundId })),
            { onConflict: "event_id,profile_id,round_id", ignoreDuplicates: true },
        )
    }, [eventId, roundId])

    const load = useCallback(async () => {
        if (!eventId || !roundId) {
            setRegisteredIds(new Set())
            setLoading(false)
            return
        }

        setLoading(true)
        const endLog = logger.start("useRoundRegistrations.load")

        try {
            const [roundRegsRes, eventRegsRes, ownGroupsRes] = await Promise.all([
                supabase.from("event_players").select("profile_id").eq("event_id", eventId).eq("round_id", roundId),
                supabase.from("event_players").select("profile_id").eq("event_id", eventId).is("round_id", null),
                supabase.from("groups").select("group_players(profile_id)").eq("round_id", roundId),
            ])

            const resolved = resolveRegisteredIds({
                roundRegistrations: (roundRegsRes.data ?? []).map(r => r.profile_id as string),
                eventRegistrations: (eventRegsRes.data ?? []).map(r => r.profile_id as string),
                ownGroupMembers: profileIdsOf(ownGroupsRes.data as GroupRow[] | null),
            })

            setRegisteredIds(resolved.ids)
            setSource(resolved.source)

            if (resolved.needsMaterialization) {
                await materialize([...resolved.ids])
            }

            endLog()
        } catch (err) {
            endLog({ error: err instanceof Error ? err.message : "Erreur inconnue" })
            setRegisteredIds(new Set())
        } finally {
            setLoading(false)
        }
    }, [eventId, roundId, materialize])

    useEffect(() => { load() }, [load])

    const addPlayers = useCallback(async (ids: string[]) => {
        if (!eventId || !roundId || ids.length === 0) return
        const lignes = (serie: string | null) => ids.map(profile_id => ({ event_id: eventId, profile_id, round_id: serie }))
        const { error } = await supabase.from("event_players").upsert(
            derniere ? [...lignes(roundId), ...lignes(null)] : lignes(roundId),
            { onConflict: "event_id,profile_id,round_id", ignoreDuplicates: true },
        )
        if (error) return
        setRegisteredIds(prev => new Set([...prev, ...ids]))
    }, [eventId, roundId, derniere])

    const removePlayers = useCallback(async (ids: string[]) => {
        if (!eventId || !roundId || ids.length === 0) return
        // Le filtre porte sur la série : une inscription à une autre série du
        // même événement ne doit pas sauter au passage.
        const { error } = await supabase
            .from("event_players")
            .delete()
            .eq("event_id", eventId)
            .eq("round_id", roundId)
            .in("profile_id", ids)
        if (error) return

        if (derniere) {
            const { error: erreurEvenement } = await supabase
                .from("event_players")
                .delete()
                .eq("event_id", eventId)
                .is("round_id", null)
                .in("profile_id", ids)
            // Sans ca il reviendrait a la serie suivante sans que rien ne le dise.
            if (erreurEvenement) logger.error("useRoundRegistrations", "Retrait de l'événement", erreurEvenement)
        }

        setRegisteredIds(prev => {
            const next = new Set(prev)
            for (const id of ids) next.delete(id)
            return next
        })
    }, [eventId, roundId, derniere])

    return { registeredIds, source, loading, addPlayers, removePlayers, reload: load }
}
