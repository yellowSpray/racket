import { supabase } from "@/lib/supabaseClient"
import { useCallback, useState } from "react"
import { handleHookError } from "@/lib/handleHookError"
import { logger } from "@/lib/logger"
import type { DiscoverableEvent } from "@/types/visitor"

/** Une ligne de `get_discoverable_events`, migration 42. */
interface LigneDEvenement {
    id: string
    event_name: string
    club_name: string
    visitor_fee: number | string
    country: string | null
    region: string | null
    round_number: number
    start_date: string
    end_date: string
    player_count: number
    my_request_status: DiscoverableEvent["my_request_status"]
}

/**
 * Les evenements ouverts des autres clubs.
 *
 * PAR UNE FONCTION DE LA BASE, PAS PAR LES TABLES. Un joueur ne lit ni les
 * series ni les inscriptions d'un autre club, et il ne doit pas les lire : la
 * fonction rend des dates et un nombre, jamais qui joue. La lecture directe
 * triait en plus sur `events.start_date`, supprimee par la migration 14, et la
 * liste etait toujours vide.
 */
export function useDiscoverEvents() {
    const [events, setEvents] = useState<DiscoverableEvent[]>([])
    // Vrai d'emblee, sinon la page annonce une liste vide avant la reponse.
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchDiscoverableEvents = useCallback(async () => {
        setLoading(true)
        setError(null)
        const end = logger.start("useDiscoverEvents.fetch")

        try {
            const { data, error: rpcError } = await supabase.rpc("get_discoverable_events")

            if (rpcError) {
                end({ error: rpcError.message })
                setError(rpcError.message)
                setEvents([])
                return
            }

            setEvents(((data as LigneDEvenement[] | null) ?? []).map(l => ({
                id: l.id,
                event_name: l.event_name,
                round_number: l.round_number,
                start_date: l.start_date,
                end_date: l.end_date,
                clubs: { club_name: l.club_name, visitor_fee: Number(l.visitor_fee), country: l.country, region: l.region },
                player_count: l.player_count,
                my_request_status: l.my_request_status,
            })))
            end()
        } catch (err) {
            handleHookError(err, setError, "useDiscoverEvents")
            setEvents([])
        } finally {
            setLoading(false)
        }
    }, [])

    return { events, loading, error, fetchDiscoverableEvents }
}
