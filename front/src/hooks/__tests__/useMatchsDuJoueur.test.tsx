import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { MockQueryBuilder, MockSupabase } from '@/test/mocks/supabase'

const { mockSupabase } = vi.hoisted(() => {
    const qb = {} as MockQueryBuilder
    qb.select = vi.fn(() => qb); qb.insert = vi.fn(() => qb); qb.update = vi.fn(() => qb)
    qb.delete = vi.fn(() => qb); qb.upsert = vi.fn(() => qb); qb.eq = vi.fn(() => qb)
    qb.in = vi.fn(() => qb); qb.order = vi.fn(() => qb); qb.single = vi.fn(() => qb)
    qb.maybeSingle = vi.fn(() => qb); qb.limit = vi.fn(() => qb); qb.lt = vi.fn(() => qb)
    qb.neq = vi.fn(() => qb); qb.not = vi.fn(() => qb); qb.is = vi.fn(() => qb)
    qb.or = vi.fn(() => qb); qb.then = vi.fn()
    qb._resolve = (data: unknown) => { const p = Promise.resolve({ data, error: null }); qb.then = p.then.bind(p) as unknown as ReturnType<typeof vi.fn>; return qb }
    qb._reject = (error: string) => { const p = Promise.resolve({ data: null, error: { message: error } }); qb.then = p.then.bind(p) as unknown as ReturnType<typeof vi.fn>; return qb }
    return { mockSupabase: { from: vi.fn((_t?: string) => qb), _builder: qb } as MockSupabase }
})

vi.mock('@/lib/supabaseClient', () => ({ supabase: mockSupabase }))

import { useMatchsDuJoueur } from '../useMatchsDuJoueur'

const joueur = (id: string, first_name: string, power_ranking: number) => ({ id, first_name, last_name: 'Test', power_ranking })
const ligne = {
    id: 'm1', winner_id: 'p1', score: '1-3', player1_id: 'p2', player2_id: 'p1', match_date: '2026-09-01', match_time: '19:00',
    player1: joueur('p2', 'Bob', 940), player2: joueur('p1', 'Moi', 800), group: { event_rounds: { round_number: 3 } },
}

describe('useMatchsDuJoueur', () => {
    beforeEach(() => vi.clearAllMocks())

    it('rend les matchs termines du joueur, avec l adversaire et la serie', async () => {
        mockSupabase._builder._resolve([ligne])
        const { result } = renderHook(() => useMatchsDuJoueur())
        await act(async () => { await result.current.fetchMatchs('p1') })

        expect(mockSupabase._builder.or).toHaveBeenCalledWith('player1_id.eq.p1,player2_id.eq.p1')
        expect(mockSupabase._builder.not).toHaveBeenCalledWith('winner_id', 'is', null)
        expect(result.current.matchs).toEqual([{
            id: 'm1', winner_id: 'p1', score: '1-3', player1_id: 'p2', player2_id: 'p1', match_date: '2026-09-01', match_time: '19:00',
            serie: 3, adversaire: { id: 'p2', nom: 'Bob Test', elo: 940 },
        }])
    })

    it('garde le match quand la fiche de l adversaire n est pas lisible', async () => {
        mockSupabase._builder._resolve([{ ...ligne, player1: null }])
        const { result } = renderHook(() => useMatchsDuJoueur())
        await act(async () => { await result.current.fetchMatchs('p1') })
        expect(result.current.matchs[0].adversaire).toBeNull()
    })

    it('reste vide et cesse de charger en cas d erreur', async () => {
        mockSupabase._builder._reject('boom')
        const { result } = renderHook(() => useMatchsDuJoueur())
        await act(async () => { await result.current.fetchMatchs('p1') })
        expect(result.current).toMatchObject({ matchs: [], loading: false })
    })

    it('ne fait aucun appel sans joueur', async () => {
        const { result } = renderHook(() => useMatchsDuJoueur())
        await act(async () => { await result.current.fetchMatchs(undefined) })
        expect(mockSupabase.from).not.toHaveBeenCalled()
    })
})
