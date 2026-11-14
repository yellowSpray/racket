import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { MockQueryBuilder, MockSupabase } from '@/test/mocks/supabase'

const { mockSupabase } = vi.hoisted(() => {
    const qb = {} as MockQueryBuilder
    qb.select = vi.fn(() => qb); qb.insert = vi.fn(() => qb); qb.update = vi.fn(() => qb)
    qb.delete = vi.fn(() => qb); qb.upsert = vi.fn(() => qb); qb.eq = vi.fn(() => qb)
    qb.in = vi.fn(() => qb); qb.order = vi.fn(() => qb); qb.single = vi.fn(() => qb)
    qb.not = vi.fn(() => qb); qb.is = vi.fn(() => qb)
    qb.maybeSingle = vi.fn(() => qb); qb.then = vi.fn()
    qb._resolve = (data: unknown) => { const p = Promise.resolve({ data, error: null }); qb.then = p.then.bind(p) as unknown as ReturnType<typeof vi.fn>; return qb }
    qb._reject = (error: string) => { const p = Promise.resolve({ data: null, error: { message: error } }); qb.then = p.then.bind(p) as unknown as ReturnType<typeof vi.fn>; return qb }
    // Le hook ouvre une souscription Realtime au montage : sans ces deux methodes,
    // tous les tests du fichier echouent avant meme d'atteindre leur assertion.
    const channel = { on: vi.fn(() => channel), subscribe: vi.fn(() => channel) }
    return {
        mockSupabase: {
            from: vi.fn(() => qb),
            rpc: vi.fn(),
            channel: vi.fn(() => channel),
            removeChannel: vi.fn(),
            _builder: qb,
        } as unknown as MockSupabase,
    }
})

vi.mock('@/lib/supabaseClient', () => ({
    supabase: mockSupabase,
}))

// Mock matchScheduler since we don't want to test its internals here
vi.mock('@/lib/matchScheduler', () => ({
    generateGroupRounds: vi.fn(),
    mapRoundsToDates: vi.fn(),
    assignTimeSlotsForDates: vi.fn().mockReturnValue({ assignments: [], unplaced: [] }),
    calculateTimeSlots: vi.fn(),
    calculateDates: vi.fn(() => ['2026-11-20', '2026-11-27']),
    mapRoundsToDatesByTemplate: vi.fn(() => []),
    optimizePlayerOrderForAbsences: vi.fn((players: unknown[]) => players),
    SCHEDULE_TEMPLATES: {},
}))

vi.mock('@/lib/utils', () => ({
    intervalToMinutes: vi.fn(() => 30),
    cn: vi.fn(),
}))

import { useMatches } from '../useMatches'

describe('useMatches', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should initialize with empty matches, no loading, no error', () => {
        const { result } = renderHook(() => useMatches())

        expect(result.current.matches).toEqual([])
        expect(result.current.loading).toBe(false)
        expect(result.current.error).toBeNull()
    })

    describe('fetchMatchesByRound', () => {
        it('should set matches to empty when eventId is null', async () => {
            const { result } = renderHook(() => useMatches())

            await act(async () => {
                await result.current.fetchMatchesByRound(null)
            })

            expect(result.current.matches).toEqual([])
            expect(mockSupabase.from).not.toHaveBeenCalled()
        })

        it('should set matches to empty when no groups exist for event', async () => {
            // First call: fetch groups returns empty array
            mockSupabase._builder._resolve([])

            const { result } = renderHook(() => useMatches())

            await act(async () => {
                await result.current.fetchMatchesByRound('e1')
            })

            expect(result.current.matches).toEqual([])
            expect(result.current.loading).toBe(false)
        })

        it('should fetch matches successfully', async () => {
            const groupsData = [{ id: 'g1' }, { id: 'g2' }]
            const matchesData = [
                {
                    id: 'm1',
                    group_id: 'g1',
                    player1: { id: 'p1', first_name: 'John', last_name: 'Doe' },
                    player2: { id: 'p2', first_name: 'Jane', last_name: 'Smith' },
                    match_date: '2024-01-15',
                    match_time: '19:00',
                },
            ]

            let callCount = 0
            mockSupabase.from.mockImplementation(() => {
                callCount++
                if (callCount === 1) {
                    // groups query
                    mockSupabase._builder._resolve(groupsData)
                } else {
                    // matches query
                    mockSupabase._builder._resolve(matchesData)
                }
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())

            await act(async () => {
                await result.current.fetchMatchesByRound('e1')
            })

            expect(result.current.loading).toBe(false)
            expect(result.current.error).toBeNull()
            expect(result.current.matches).toEqual(matchesData)
        })

        it('should set error when matches fetch fails', async () => {
            let callCount = 0
            mockSupabase.from.mockImplementation(() => {
                callCount++
                if (callCount === 1) {
                    mockSupabase._builder._resolve([{ id: 'g1' }])
                } else {
                    mockSupabase._builder._reject('Matches fetch error')
                }
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())

            await act(async () => {
                await result.current.fetchMatchesByRound('e1')
            })

            expect(result.current.error).toBe('Matches fetch error')
            expect(result.current.loading).toBe(false)
        })
    })

    describe('deleteMatchesByRound', () => {
        it('should delete matches and return true', async () => {
            let callCount = 0
            mockSupabase.from.mockImplementation(() => {
                callCount++
                if (callCount === 1) {
                    // fetch groups
                    mockSupabase._builder._resolve([{ id: 'g1' }, { id: 'g2' }])
                } else {
                    // delete matches
                    mockSupabase._builder._resolve(null)
                }
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())
            let returnVal: boolean | undefined

            await act(async () => {
                returnVal = await result.current.deleteMatchesByRound('e1')
            })

            expect(returnVal).toBe(true)
            expect(result.current.matches).toEqual([])
        })

        it('should return false when delete fails', async () => {
            let callCount = 0
            mockSupabase.from.mockImplementation(() => {
                callCount++
                if (callCount === 1) {
                    mockSupabase._builder._resolve([{ id: 'g1' }])
                } else {
                    mockSupabase._builder._reject('Delete error')
                }
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())
            let returnVal: boolean | undefined

            await act(async () => {
                returnVal = await result.current.deleteMatchesByRound('e1')
            })

            expect(returnVal).toBe(false)
            expect(result.current.error).toBe('Delete error')
        })
    })

    describe('updateMatchResults', () => {
        it('should update matches and return true on success', async () => {
            mockSupabase.from.mockImplementation(() => {
                mockSupabase._builder._resolve(null)
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())

            // Pre-populate matches state by fetching
            // (matches are read-only, so we just verify the supabase call)

            let returnVal: boolean | undefined

            await act(async () => {
                returnVal = await result.current.updateMatchResults([
                    { matchId: 'm1', winnerId: 'p1', score: '3-1' },
                    { matchId: 'm2', winnerId: 'p3', score: '3-0' },
                ])
            })

            expect(returnVal).toBe(true)
            expect(result.current.error).toBeNull()
            // Verify supabase was called for each result
            expect(mockSupabase.from).toHaveBeenCalledWith('matches')
        })

        it('should return false when update fails', async () => {
            mockSupabase.from.mockImplementation(() => {
                mockSupabase._builder._reject('Update error')
                return mockSupabase._builder
            })

            const { result } = renderHook(() => useMatches())
            let returnVal: boolean | undefined

            await act(async () => {
                returnVal = await result.current.updateMatchResults([
                    { matchId: 'm1', winnerId: 'p1', score: '3-1' },
                ])
            })

            expect(returnVal).toBe(false)
            expect(result.current.error).toBe('Update error')
        })

        it('should return true for empty results array', async () => {
            const { result } = renderHook(() => useMatches())
            let returnVal: boolean | undefined

            await act(async () => {
                returnVal = await result.current.updateMatchResults([])
            })

            expect(returnVal).toBe(true)
        })
    })

    describe('closeRound', () => {
        function mockClose(opts: { statusFails?: boolean } = {}) {
            mockSupabase.from.mockImplementation((table: string) => {
                if (table === 'event_rounds') {
                    if (opts.statusFails) mockSupabase._builder._reject('Status update failed')
                    else mockSupabase._builder._resolve(null)
                } else {
                    mockSupabase._builder._resolve(null)
                }
                return mockSupabase._builder
            })
        }

        it('passe la serie en completed', async () => {
            mockClose()

            const { result } = renderHook(() => useMatches())
            let returnVal: { success: boolean } | undefined

            await act(async () => {
                returnVal = await result.current.closeRound('r1')
            })

            expect(returnVal?.success).toBe(true)
            // Le statut vit sur la serie, pas sur l'evenement
            expect(mockSupabase.from).toHaveBeenCalledWith('event_rounds')
            expect(mockSupabase._builder.update).toHaveBeenCalledWith({ status: 'completed' })
        })

        it('n\'applique pas les Elo lui-meme', async () => {
            // Les Elo sont recalcules en base a chaque saisie de score, par le
            // trigger trg_elo_on_match_result. Y toucher ici doublerait les deltas.
            mockClose()

            const { result } = renderHook(() => useMatches())
            await act(async () => { await result.current.closeRound('r1') })

            expect(mockSupabase.from).not.toHaveBeenCalledWith('profiles')
        })

        it('n\'ecrit qu\'une seule fois sur event_rounds', async () => {
            // Le trigger se declenche sur la transition vers 'completed'. Une
            // seconde ecriture serait inutile, et masquerait un jour un effet
            // de bord si la garde OLD.status du trigger venait a sauter.
            mockClose()

            const { result } = renderHook(() => useMatches())
            await act(async () => { await result.current.closeRound('r1') })

            expect(mockSupabase._builder.update).toHaveBeenCalledTimes(1)
        })

        it('ne verifie plus que tous les matchs sont joues', async () => {
            // Dans un club il reste toujours des matchs non joues. Ils n'empechent
            // plus la cloture : aucune lecture de matches n'a meme lieu.
            mockClose()

            const { result } = renderHook(() => useMatches())
            let returnVal: { success: boolean } | undefined

            await act(async () => {
                returnVal = await result.current.closeRound('r1')
            })

            expect(returnVal?.success).toBe(true)
            expect(result.current.error).toBeNull()
            expect(mockSupabase.from).not.toHaveBeenCalledWith('matches')
        })

        it('remonte une erreur de mise a jour du statut', async () => {
            mockClose({ statusFails: true })

            const { result } = renderHook(() => useMatches())
            let returnVal: { success: boolean } | undefined

            await act(async () => {
                returnVal = await result.current.closeRound('r1')
            })

            expect(returnVal?.success).toBe(false)
            expect(result.current.error).toBe('Status update failed')
        })
    })
    describe('generateMatches, absences', () => {
        /*
         * Une absence compte pour sa date, quelle que soit la serie a laquelle
         * elle a ete rattachee a la saisie. La page des joueurs rattachait la
         * serie affichee, souvent la precedente : la generation, qui ne lisait
         * que la serie generee et les absences generales, ne la voyait pas.
         */
        const round = {
            id: 'r5', start_date: '2026-11-20', end_date: '2026-11-27',
            playing_dates: ['2026-11-20', '2026-11-27'], number_of_courts: 2,
            start_time: '19:00', end_time: '23:00', estimated_match_duration: '00:30:00',
        }
        const event = { id: 'e1' }
        const groups = [{ id: 'g1', group_name: 'Box 1', players: [{ id: 'p1' }, { id: 'p2' }] }]

        it('lit les absences des joueurs sans filtrer par serie', async () => {
            // Un test plus haut remplace l'implementation de `from`, et
            // `clearAllMocks` ne la retire pas.
            mockSupabase.from.mockImplementation(() => mockSupabase._builder)
            mockSupabase._builder._resolve([
                { profile_id: 'p1', absent_date: '2026-11-20', round_id: 'r4' },
            ])

            const { result } = renderHook(() => useMatches())

            await act(async () => {
                await result.current.generateMatches(round as never, event as never, groups as never)
            })

            expect(mockSupabase.from).toHaveBeenCalledWith('absences')
            expect(mockSupabase._builder.eq).not.toHaveBeenCalledWith('round_id', 'r5')
            expect(mockSupabase._builder.is).not.toHaveBeenCalledWith('round_id', null)
            expect(result.current.playerConstraints.get('p1')?.unavailable).toEqual(['2026-11-20'])
        })
    })
})
