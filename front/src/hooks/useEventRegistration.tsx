import { supabase } from "@/lib/supabaseClient"
import { useCallback, useEffect, useState } from "react"
import { logger } from "@/lib/logger"

/**
 * L'inscription d'un joueur a l'evenement, et de quoi la changer.
 *
 * ON S'INSCRIT A L'EVENEMENT, PAS A UNE SERIE, regle de Tim du 25 decembre. Il
 * continue de serie en serie, on y entre et on le quitte une fois. L'inscription
 * est la ligne d'`event_players` sans serie ; les autres disent quelles series
 * le joueur joue ou a jouees.
 *
 * QUITTER NE TOUCHE A AUCUNE SERIE. Le joueur finit ses matchs, et la suivante
 * se compose sans lui : la migration 43 le retire d'elle-meme d'une serie en
 * preparation. Ce hook effacait toutes ses lignes, donc son historique, et ses
 * paiements visiteurs impayes avec.
 *
 * `joueLaSerie` dit s'il est dans la serie en cours : un joueur parti finit la
 * sienne, un nouvel inscrit attend la prochaine.
 *
 * `register` et `unregister` rendent faux quand la base refuse.
 */
export function useEventRegistration(
    eventId: string | undefined,
    roundId: string | undefined,
    profileId: string | undefined,
) {
    const [series, setSeries] = useState<(string | null)[]>([])
    const [enCours, setEnCours] = useState(true)
    const complet = !!eventId && !!profileId

    const checkRegistration = useCallback(async () => {
        if (!eventId || !profileId) return
        const { data, error } = await supabase
            .from("event_players")
            .select("round_id")
            .eq("event_id", eventId)
            .eq("profile_id", profileId)
        if (error) {
            logger.error("useEventRegistration", "Lecture de l'inscription", error)
            return
        }
        setSeries(((data ?? []) as { round_id: string | null }[]).map(l => l.round_id))
    }, [eventId, profileId])

    useEffect(() => {
        let actuel = true
        setEnCours(true)
        checkRegistration().finally(() => { if (actuel) setEnCours(false) })
        return () => { actuel = false }
    }, [checkRegistration])

    const register = useCallback(async (): Promise<boolean> => {
        if (!eventId || !profileId) return false
        setEnCours(true)
        const { error } = await supabase.from("event_players").insert({ event_id: eventId, profile_id: profileId })
        if (!error) await checkRegistration()
        setEnCours(false)
        return !error
    }, [eventId, profileId, checkRegistration])

    const unregister = useCallback(async (): Promise<boolean> => {
        if (!eventId || !profileId) return false
        setEnCours(true)
        const { error } = await supabase
            .from("event_players")
            .delete()
            .eq("event_id", eventId)
            .eq("profile_id", profileId)
            .is("round_id", null)
        if (!error) await checkRegistration()
        setEnCours(false)
        return !error
    }, [eventId, profileId, checkRegistration])

    return {
        isRegistered: series.includes(null),
        joueLaSerie: !!roundId && series.includes(roundId),
        loading: complet && enCours,
        register,
        unregister,
    }
}
