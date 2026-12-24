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

import { usePlayerHistory } from '../usePlayerHistory'

const passages = [
    { groups: { group_name: 'Box 2', round_id: 'r1', event_rounds: { round_number: 1, start_date: '2026-09-01', events: { event_name: 'Mixed' } } } },
]
const matchs = [{ winner_id: 'p1', score: '3-1', player1_id: 'p1', player2_id: 'p2', group: { round_id: 'r1' } }]

/** Chaque requete repond ce que sa table contient. */
function repondre(parTable: Record<string, { data: unknown; error: { message: string } | null }>) {
    mockSupabase.from.mockImplementation((table?: string) => {
        const p = Promise.resolve(parTable[table ?? ''])
        const qb = {} as MockQueryBuilder
        for (const m of ['select', 'eq', 'or', 'not'] as const) qb[m] = vi.fn(() => qb)
        qb.then = p.then.bind(p) as unknown as ReturnType<typeof vi.fn>
        requetes[table ?? ''] = qb
        return qb
    })
}
const requetes: Record<string, MockQueryBuilder> = {}

/*
 * La dalle Evolution restait vide pour tout le monde : elle lisait
 * `events.start_date` et `groups.event_id`, supprimees par la migration 14.
 */
describe('usePlayerHistory', () => {
    beforeEach(() => vi.clearAllMocks())

    it('lit les series par les boxes du joueur, sans les colonnes supprimees', async () => {
        repondre({ group_players: { data: passages, error: null }, matches: { data: matchs, error: null } })
        const { result } = renderHook(() => usePlayerHistory())
        await act(async () => { await result.current.fetchHistory('p1') })

        expect(result.current.history).toMatchObject([{ serie: 1, event_name: 'Mixed', wins: 1, losses: 0 }])
        const colonnesDuJoueur = String(requetes.group_players.select.mock.calls[0][0])
        expect(colonnesDuJoueur).toMatch(/event_rounds\([^)]*start_date/)
        expect(String(requetes.matches.select.mock.calls[0][0])).not.toContain('event_id')
    })

    it('ecarte une inscription sans serie rattachee', async () => {
        repondre({ group_players: { data: [...passages, { groups: null }], error: null }, matches: { data: [], error: null } })
        const { result } = renderHook(() => usePlayerHistory())
        await act(async () => { await result.current.fetchHistory('p1') })
        expect(result.current.history).toHaveLength(1)
    })

    it.each(['group_players', 'matches'])('reste vide et cesse de charger si %s echoue', async (table) => {
        repondre({
            group_players: { data: passages, error: null }, matches: { data: matchs, error: null },
            [table]: { data: null, error: { message: 'boom' } },
        })
        const { result } = renderHook(() => usePlayerHistory())
        await act(async () => { await result.current.fetchHistory('p1') })
        expect(result.current.history).toEqual([])
        expect(result.current.loading).toBe(false)
    })

    it('ne fait aucun appel sans joueur', async () => {
        const { result } = renderHook(() => usePlayerHistory())
        await act(async () => { await result.current.fetchHistory('') })
        expect(mockSupabase.from).not.toHaveBeenCalled()
    })
})
