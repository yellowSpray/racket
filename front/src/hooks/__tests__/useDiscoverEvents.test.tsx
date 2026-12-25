import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

const { mockSupabase } = vi.hoisted(() => ({ mockSupabase: { rpc: vi.fn(), from: vi.fn() } }))
vi.mock('@/lib/supabaseClient', () => ({ supabase: mockSupabase }))

import { useDiscoverEvents } from '../useDiscoverEvents'

const ligne = {
    id: 'evt-1',
    event_name: 'Tournoi Open',
    club_name: 'Club Externe',
    visitor_fee: 15,
    country: 'Belgique',
    region: 'Liège',
    round_number: 2,
    start_date: '2027-01-11',
    end_date: '2027-03-02',
    player_count: 8,
    my_request_status: 'pending',
}

async function charger() {
    const rendu = renderHook(() => useDiscoverEvents())
    await act(async () => { await rendu.result.current.fetchDiscoverableEvents() })
    await waitFor(() => expect(rendu.result.current.loading).toBe(false))
    return rendu.result.current
}

describe('useDiscoverEvents', () => {
    beforeEach(() => { vi.clearAllMocks() })

    // Sans quoi la page annoncait « Aucun evenement » le temps du chargement.
    it('commence en chargement', () => {
        const { result } = renderHook(() => useDiscoverEvents())
        expect(result.current.events).toEqual([])
        expect(result.current.loading).toBe(true)
        expect(result.current.error).toBeNull()
    })

    /*
     * La requete lisait `events` en direct et triait sur `events.start_date`,
     * supprimee par la migration 14 : elle echouait a chaque appel.
     */
    it('passe par get_discoverable_events et ne lit aucune table', async () => {
        mockSupabase.rpc.mockResolvedValue({ data: [ligne], error: null })
        await charger()
        expect(mockSupabase.rpc).toHaveBeenCalledWith('get_discoverable_events')
        expect(mockSupabase.from).not.toHaveBeenCalled()
    })

    it('range le club, la serie et la demande du joueur', async () => {
        mockSupabase.rpc.mockResolvedValue({ data: [ligne], error: null })
        const { events } = await charger()
        expect(events).toEqual([{
            id: 'evt-1',
            event_name: 'Tournoi Open',
            round_number: 2,
            start_date: '2027-01-11',
            end_date: '2027-03-02',
            clubs: { club_name: 'Club Externe', visitor_fee: 15, country: 'Belgique', region: 'Liège' },
            player_count: 8,
            my_request_status: 'pending',
        }])
    })

    // PostgREST rend un `numeric` en nombre ou en texte selon sa precision.
    it('lit un tarif rendu en texte', async () => {
        mockSupabase.rpc.mockResolvedValue({ data: [{ ...ligne, visitor_fee: '12.50' }], error: null })
        const { events } = await charger()
        expect(events[0].clubs.visitor_fee).toBe(12.5)
    })

    it('rend l erreur de la base', async () => {
        mockSupabase.rpc.mockResolvedValue({ data: null, error: { message: 'Network error' } })
        const { events, error } = await charger()
        expect(error).toBe('Network error')
        expect(events).toEqual([])
    })

    it('rend l erreur d un appel qui leve', async () => {
        mockSupabase.rpc.mockRejectedValue(new Error('Coupure'))
        const { events, error } = await charger()
        expect(error).toBeTruthy()
        expect(events).toEqual([])
    })

    it('rend une liste vide quand il n y a rien', async () => {
        mockSupabase.rpc.mockResolvedValue({ data: null, error: null })
        const { events, error } = await charger()
        expect(events).toEqual([])
        expect(error).toBeNull()
    })
})
