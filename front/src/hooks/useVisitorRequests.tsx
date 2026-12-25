import { supabase } from "@/lib/supabaseClient"
import { useCallback, useState } from "react"
import { handleHookError } from "@/lib/handleHookError"
import { logger } from "@/lib/logger"
import type { VisitorRequest } from "@/types/visitor"

export function useVisitorRequests() {
    const [requests, setRequests] = useState<VisitorRequest[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    /** Récupère toutes les demandes visiteur de l'utilisateur courant avec les infos événement/club. */
    const fetchMyRequests = useCallback(async () => {
        setLoading(true)
        setError(null)
        const endLog = logger.start("useVisitorRequests.fetchMyRequests")

        const { data, error: fetchError } = await supabase
            .from("visitor_requests")
            .select("*, event:events(event_name, start_date, end_date, clubs(club_name, visitor_fee))")
            .order("created_at", { ascending: false })

        if (fetchError) {
            handleHookError(fetchError, setError, "useVisitorRequests.fetchMyRequests")
            setRequests([])
            endLog({ error: fetchError.message })
        } else {
            setRequests((data as VisitorRequest[]) ?? [])
            endLog()
        }

        setLoading(false)
    }, [])

    /**
     * Demandes en attente adressées aux événements d'un club.
     *
     * Le filtre par club est indispensable : sans lui, la requête remontait les
     * demandes de **tous** les clubs de la plateforme. Les politiques RLS les
     * masquent sans doute en pratique, mais l'intention doit être dans la
     * requête, pas dans un filet de sécurité.
     */
    const fetchPendingForClub = useCallback(async (clubId: string | null) => {
        if (!clubId) {
            setRequests([])
            return
        }

        setLoading(true)
        setError(null)
        const endLog = logger.start("useVisitorRequests.fetchPendingForClub")

        const { data, error: fetchError } = await supabase
            .from("visitor_requests")
            .select("*, profile:profiles(first_name, last_name, email, clubs(club_name)), event:events!inner(event_name, club_id)")
            .eq("status", "pending")
            .eq("event.club_id", clubId)
            .order("created_at", { ascending: false })

        if (fetchError) {
            handleHookError(fetchError, setError, "useVisitorRequests.fetchPendingForClub")
            setRequests([])
            endLog({ error: fetchError.message })
        } else {
            setRequests((data as VisitorRequest[]) ?? [])
            endLog()
        }

        setLoading(false)
    }, [])

    /** Récupère les demandes en attente pour un événement donné (vue admin). */
    const fetchPendingForEvent = useCallback(async (eventId: string) => {
        setLoading(true)
        setError(null)
        const endLog = logger.start("useVisitorRequests.fetchPendingForEvent")

        const { data, error: fetchError } = await supabase
            .from("visitor_requests")
            .select("*, profile:profiles(first_name, last_name, email, clubs(club_name))")
            .eq("event_id", eventId)
            .eq("status", "pending")
            .order("created_at", { ascending: false })

        if (fetchError) {
            handleHookError(fetchError, setError, "useVisitorRequests.fetchPendingForEvent")
            setRequests([])
            endLog({ error: fetchError.message })
        } else {
            setRequests((data as VisitorRequest[]) ?? [])
            endLog()
        }

        setLoading(false)
    }, [])

    /** Crée une demande de visite pour un événement via la fonction RPC. */
    const createRequest = useCallback(async (eventId: string, message?: string): Promise<{ success: boolean; error?: string }> => {
        const endLog = logger.start("useVisitorRequests.createRequest")

        const { data, error: rpcError } = await supabase.rpc("request_visitor_registration", {
            p_event_id: eventId,
            p_message: message,
        })

        if (rpcError) {
            endLog({ error: rpcError.message })
            return { success: false, error: rpcError.message }
        }

        if (data && !data.success) {
            // Les fonctions SQL rangent leur refus sous `error`.
            const refus = data.error ?? data.message
            endLog({ error: refus })
            return { success: false, error: refus }
        }

        endLog()
        return { success: true }
    }, [])

    /** Annule une demande de visite en passant son statut à "cancelled". */
    const cancelRequest = useCallback(async (requestId: string) => {
        setError(null)
        const endLog = logger.start("useVisitorRequests.cancelRequest")

        const { error: updateError } = await supabase
            .from("visitor_requests")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("id", requestId)

        if (updateError) {
            handleHookError(updateError, setError, "useVisitorRequests.cancelRequest")
            endLog({ error: updateError.message })
        } else {
            endLog()
        }
    }, [])

    /** Approuve ou refuse une demande visiteur via la fonction RPC (vue admin). */
    const reviewRequest = useCallback(async (requestId: string, decision: string): Promise<{ success: boolean; error?: string }> => {
        const endLog = logger.start("useVisitorRequests.reviewRequest")

        const { data, error: rpcError } = await supabase.rpc("review_visitor_request", {
            p_request_id: requestId,
            p_decision: decision,
        })

        if (rpcError) {
            endLog({ error: rpcError.message })
            return { success: false, error: rpcError.message }
        }

        if (data && !data.success) {
            // Les fonctions SQL rangent leur refus sous `error`.
            const refus = data.error ?? data.message
            endLog({ error: refus })
            return { success: false, error: refus }
        }

        endLog()
        return { success: true }
    }, [])

    return { requests, loading, error, fetchMyRequests, fetchPendingForClub, fetchPendingForEvent, createRequest, cancelRequest, reviewRequest }
}
