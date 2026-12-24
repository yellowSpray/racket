import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { logger } from "@/lib/logger"
import { evolutionDuJoueur, type EtapeDEvolution, type MatchJoue, type PassageEnBox } from "@/lib/evolutionDuJoueur"
import { aujourdhuiLocal } from "@/lib/datesDeJeu"

/** Forme brute de la jointure group_players > groups > event_rounds > events. */
interface RawPassage {
    groups: {
        group_name: string
        round_id: string
        event_rounds: {
            round_number: number
            start_date: string
            events: { event_name: string } | null
        } | null
    } | null
}

type RawMatch = Omit<MatchJoue, "round_id"> & { group: { round_id: string } | null }

/**
 * Les series jouees par un joueur, pour la dalle Evolution de son accueil.
 *
 * Partait de `events.start_date` et de `groups.event_id`, deux colonnes que la
 * migration 14 a supprimees : la requete echouait, l'erreur etait avalee, et la
 * dalle disait « Aucune serie jouee » a tout le monde. Elle part maintenant des
 * boxes du joueur, comme `usePlayerBoxHistory`, et une erreur se lit au journal.
 */
export function usePlayerHistory() {
    const [history, setHistory] = useState<EtapeDEvolution[]>([])
    const [loading, setLoading] = useState(false)

    const fetchHistory = useCallback(async (profileId: string) => {
        if (!profileId) { setHistory([]); return }
        setLoading(true)
        const endLog = logger.start("usePlayerHistory.fetch")

        try {
            const [passages, matchs] = await Promise.all([
                supabase
                    .from("group_players")
                    .select("groups(group_name, round_id, event_rounds(round_number, start_date, events(event_name)))")
                    .eq("profile_id", profileId),
                supabase
                    .from("matches")
                    .select("winner_id, score, player1_id, player2_id, group:groups!inner(round_id)")
                    .or(`player1_id.eq.${profileId},player2_id.eq.${profileId}`)
                    .not("winner_id", "is", null),
            ])

            const erreur = passages.error ?? matchs.error
            if (erreur) {
                endLog({ error: erreur.message })
                setHistory([])
                return
            }

            // Une inscription orpheline (tableau ou serie supprime) est ecartee.
            const lesPassages: PassageEnBox[] = ((passages.data ?? []) as unknown as RawPassage[]).flatMap(({ groups: g }) =>
                g?.event_rounds ? [{
                    round_id: g.round_id,
                    round_number: g.event_rounds.round_number,
                    start_date: g.event_rounds.start_date,
                    event_name: g.event_rounds.events?.event_name ?? "",
                    group_name: g.group_name,
                }] : [],
            )
            const lesMatchs: MatchJoue[] = ((matchs.data ?? []) as unknown as RawMatch[]).flatMap(({ group, ...m }) =>
                group ? [{ ...m, round_id: group.round_id }] : [],
            )

            setHistory(evolutionDuJoueur(lesPassages, lesMatchs, profileId, aujourdhuiLocal()))
            endLog()
        } catch (err) {
            endLog({ error: err instanceof Error ? err.message : "Erreur inconnue" })
            setHistory([])
        } finally {
            setLoading(false)
        }
    }, [])

    return { history, loading, fetchHistory }
}
