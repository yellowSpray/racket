import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import type { MockQueryBuilder, MockSupabase } from '@/test/mocks/supabase'

/**
 * Le hook enchaine plusieurs requetes sur la meme table avec des filtres
 * differents. On route donc les reponses sur la table ET sur les filtres deja
 * appliques, plutot que sur un compteur d'appels fragile.
 */
const { mockSupabase, routes } = vi.hoisted(() => {
    const routes: Record<string, unknown> = {}
    const makeBuilder = (key: string) => {
        const qb = {} as MockQueryBuilder & { _key: string }
        qb._key = key
        const chain = () => qb
        qb.select = vi.fn(chain); qb.insert = vi.fn(chain); qb.update = vi.fn(chain)
        qb.delete = vi.fn(chain); qb.upsert = vi.fn(chain); qb.in = vi.fn(chain)
        qb.order = vi.fn(chain); qb.single = vi.fn(chain); qb.maybeSingle = vi.fn(chain)
        qb.limit = vi.fn(chain); qb.lt = vi.fn(chain); qb.neq = vi.fn(chain)
        qb.not = vi.fn(chain); qb.or = vi.fn(chain)
        qb.is = vi.fn((col: string) => { qb._key += `:is(${col})`; return qb })
        qb.eq = vi.fn((col: string, value: unknown) => { qb._key += `:eq(${col}=${value})`; return qb })
        qb.then = ((onFulfilled: (v: unknown) => unknown) => {
            const data = routes[qb._key] ?? []
            return Promise.resolve({ data, error: null }).then(onFulfilled)
        }) as unknown as ReturnType<typeof vi.fn>
        return qb
    }
    const builders: (MockQueryBuilder & { _key: string })[] = []
    return {
        routes,
        mockSupabase: {
            from: vi.fn((table: string) => { const b = makeBuilder(table); builders.push(b); return b }),
            _builders: builders,
        } as unknown as MockSupabase & { _builders: (MockQueryBuilder & { _key: string })[] },
    }
})

vi.mock('@/lib/supabaseClient', () => ({ supabase: mockSupabase }))

import { useRoundRegistrations } from '../useRoundRegistrations'

const EVENT = 'e2'
const ROUND = 'r2'

function setRoutes(config: {
    roundRegs?: { profile_id: string }[]
    eventRegs?: { profile_id: string }[]
    ownGroups?: { group_players: { profile_id: string }[] }[]
}) {
    for (const k of Object.keys(routes)) delete routes[k]
    routes[`event_players:eq(event_id=${EVENT}):eq(round_id=${ROUND})`] = config.roundRegs ?? []
    routes[`event_players:eq(event_id=${EVENT}):is(round_id)`] = config.eventRegs ?? []
    routes[`groups:eq(round_id=${ROUND})`] = config.ownGroups ?? []
}

describe('useRoundRegistrations', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mockSupabase._builders.length = 0
    })

    it('ne charge rien sans serie', async () => {
        renderHook(() => useRoundRegistrations(EVENT, null, true))
        await Promise.resolve()
        expect(mockSupabase.from).not.toHaveBeenCalled()
    })

    it('utilise les inscriptions rattachees a la serie', async () => {
        setRoutes({
            roundRegs: [{ profile_id: 'a' }, { profile_id: 'b' }],
            eventRegs: [{ profile_id: 'pollution' }],
        })
        const { result } = renderHook(() => useRoundRegistrations(EVENT, ROUND, true))

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect([...result.current.registeredIds].sort()).toEqual(['a', 'b'])
    })

    // L'evenement continue : la serie 5 part de ses inscrits, pas des joueurs de la 4.
    it('remplit une serie neuve avec les inscrits de l evenement', async () => {
        setRoutes({ eventRegs: [{ profile_id: 'x' }, { profile_id: 'nouveau' }] })
        const { result } = renderHook(() => useRoundRegistrations(EVENT, ROUND, true))

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect([...result.current.registeredIds].sort()).toEqual(['nouveau', 'x'])
    })

    it('ecrit l\'ensemble herite comme inscriptions de la serie', async () => {
        // Sans cette ecriture, retirer un joueur herite ne supprimerait rien.
        setRoutes({ eventRegs: [{ profile_id: 'x' }] })
        const { result } = renderHook(() => useRoundRegistrations(EVENT, ROUND, true))

        await waitFor(() => expect(result.current.loading).toBe(false))

        const upserts = mockSupabase._builders.filter(b => (b.upsert as ReturnType<typeof vi.fn>).mock.calls.length > 0)
        expect(upserts).toHaveLength(1)
        expect((upserts[0].upsert as ReturnType<typeof vi.fn>).mock.calls[0][0])
            .toEqual([{ event_id: EVENT, profile_id: 'x', round_id: ROUND }])
    })

    /** Les ecritures d'un geste, dans l'ordre : [geste, table et filtres, lignes]. */
    const ecritures = () => mockSupabase._builders.flatMap(b => {
        const upsert = (b.upsert as ReturnType<typeof vi.fn>).mock.calls
        const efface = (b.delete as ReturnType<typeof vi.fn>).mock.calls
        return [...upsert.map(c => ['ajoute', c[0]]), ...efface.map(() => ['retire', b._key])]
    })

    async function monter(derniere: boolean) {
        setRoutes({ roundRegs: [{ profile_id: 'a' }, { profile_id: 'b' }] })
        const { result } = renderHook(() => useRoundRegistrations(EVENT, ROUND, derniere))
        await waitFor(() => expect(result.current.loading).toBe(false))
        mockSupabase._builders.length = 0
        return result
    }

    it('inscrit a la serie et a l evenement, pour etre repris ensuite', async () => {
        const result = await monter(true)
        await act(async () => { await result.current.addPlayers(['n1', 'n2']) })
        expect(ecritures()).toEqual([['ajoute', [
            { event_id: EVENT, profile_id: 'n1', round_id: ROUND },
            { event_id: EVENT, profile_id: 'n2', round_id: ROUND },
            { event_id: EVENT, profile_id: 'n1', round_id: null },
            { event_id: EVENT, profile_id: 'n2', round_id: null },
        ]]])
        expect([...result.current.registeredIds].sort()).toEqual(['a', 'b', 'n1', 'n2'])
    })

    it('retire de la serie et de l evenement, sans toucher aux autres series', async () => {
        const result = await monter(true)
        await act(async () => { await result.current.removePlayers(['a']) })
        expect(ecritures()).toEqual([
            ['retire', `event_players:eq(event_id=${EVENT}):eq(round_id=${ROUND})`],
            ['retire', `event_players:eq(event_id=${EVENT}):is(round_id)`],
        ])
        expect([...result.current.registeredIds]).toEqual(['b'])
    })

    // Corriger une vieille serie ne dit rien de qui jouera la prochaine.
    it('ne change pas l inscription a l evenement depuis une serie passee', async () => {
        const result = await monter(false)
        await act(async () => { await result.current.addPlayers(['n1']) })
        await act(async () => { await result.current.removePlayers(['a']) })
        expect(ecritures()).toEqual([
            ['ajoute', [{ event_id: EVENT, profile_id: 'n1', round_id: ROUND }]],
            ['retire', `event_players:eq(event_id=${EVENT}):eq(round_id=${ROUND})`],
        ])
    })

    /*
     * Ouvrir une serie n'inscrit personne : un joueur parti pendant la serie en
     * cours serait reinscrit au premier coup d'oeil de l'organisateur.
     */
    it('n inscrit personne a l evenement en recopiant les tableaux', async () => {
        setRoutes({ ownGroups: [{ group_players: [{ profile_id: 'parti' }] }] })
        const { result } = renderHook(() => useRoundRegistrations(EVENT, ROUND, true))
        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(ecritures()).toEqual([['ajoute', [{ event_id: EVENT, profile_id: 'parti', round_id: ROUND }]]])
    })
})
