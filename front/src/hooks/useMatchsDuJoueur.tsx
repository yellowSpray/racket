import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { logger } from "@/lib/logger"
import type { MatchPasse } from "@/lib/recordsDuJoueur"

interface Fiche {
    id: string
    first_name: string
    last_name: string
    power_ranking: number | null
}

type RawMatch = Omit<MatchPasse, "serie" | "adversaire"> & {
    player1: Fiche | null
    player2: Fiche | null
    group: { event_rounds: { round_number: number } | null } | null
}

/**
 * Tous les matchs termines d'un joueur, toutes series confondues, pour ses
 * derniers resultats et ses records. `useMatches` ne lit que la serie affichee.
 */
export function useMatchsDuJoueur() {
    const [matchs, setMatchs] = useState<MatchPasse[]>([])
    const [loading, setLoading] = useState(false)

    const fetchMatchs = useCallback(async (joueurId: string | undefined) => {
        if (!joueurId) { setMatchs([]); return }
        setLoading(true)
        const endLog = logger.start("useMatchsDuJoueur.fetch")

        try {
            const { data, error } = await supabase
                .from("matches")
                .select(`
                    id, player1_id, player2_id, winner_id, score, match_date, match_time,
                    player1:profiles!matches_player1_id_fkey(id, first_name, last_name, power_ranking),
                    player2:profiles!matches_player2_id_fkey(id, first_name, last_name, power_ranking),
                    group:groups(event_rounds(round_number))
                `)
                .or(`player1_id.eq.${joueurId},player2_id.eq.${joueurId}`)
                .not("winner_id", "is", null)

            if (error || !data) {
                endLog({ error: error?.message })
                setMatchs([])
                return
            }

            setMatchs((data as unknown as RawMatch[]).map(({ player1, player2, group, ...m }) => {
                const autre = m.player1_id === joueurId ? player2 : player1
                return {
                    ...m,
                    serie: group?.event_rounds?.round_number ?? null,
                    adversaire: autre && {
                        id: autre.id,
                        nom: `${autre.first_name} ${autre.last_name}`.trim(),
                        elo: autre.power_ranking,
                    },
                }
            }))
            endLog()
        } catch (err) {
            endLog({ error: err instanceof Error ? err.message : "Erreur inconnue" })
            setMatchs([])
        } finally {
            setLoading(false)
        }
    }, [])

    return { matchs, loading, fetchMatchs }
}
