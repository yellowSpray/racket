import { describe, it, expect } from 'vitest'
import { prochainEvenement } from '../prochainEvenement'
import type { Event, EventRound } from '@/types/event'

const ev = (id: string, ...rounds: [EventRound['status'], string][]): Event => ({
    id, club_id: 'c1', event_name: id,
    event_rounds: rounds.map(([status, start_date], i) => ({
        id: `${id}-${i}`, event_id: id, round_number: i + 1, start_date, end_date: start_date, number_of_courts: 1, status,
    })),
})

describe('prochainEvenement', () => {
    it('prend la serie a venir la plus proche parmi les autres evenements', () => {
        const r = prochainEvenement([ev('a', ['upcoming', '2027-01-01']), ev('b', ['upcoming', '2027-03-01']), ev('c', ['upcoming', '2027-02-01'])], 'a')
        expect(r?.event.id).toBe('c')
        expect(r?.round.start_date).toBe('2027-02-01')
    })

    it('laisse de cote un evenement deja en cours', () => {
        expect(prochainEvenement([ev('b', ['active', '2026-12-01'], ['upcoming', '2027-02-01'])], 'a')).toBeNull()
    })

    it('rend null sans evenement a venir', () => {
        expect(prochainEvenement([ev('a', ['upcoming', '2027-01-01']), ev('b', ['completed', '2026-01-01']), ev('d')], 'a')).toBeNull()
    })
})
