import { describe, it, expect } from 'vitest'
import { seriesDeLEvenement } from '../seriesDeLEvenement'
import type { EventRound } from '@/types/event'

const s = (round_number: number, status: EventRound['status']): EventRound => ({
    id: `s${round_number}`, event_id: 'e1', round_number, status,
    start_date: '2027-01-01', end_date: '2027-02-01', number_of_courts: 1,
})
const noms = (rounds?: EventRound[]) => {
    const { actuelle, suivante } = seriesDeLEvenement(rounds)
    return [actuelle?.id ?? null, suivante?.id ?? null]
}

describe('seriesDeLEvenement', () => {
    it('rend la serie en cours et la suivante', () => {
        expect(noms([s(5, 'upcoming'), s(3, 'completed'), s(4, 'active')])).toEqual(['s4', 's5'])
    })
    it('entre deux series, garde la derniere jouee', () => {
        expect(noms([s(3, 'completed'), s(4, 'completed')])).toEqual(['s4', null])
        expect(noms([s(4, 'completed'), s(5, 'upcoming')])).toEqual(['s4', 's5'])
    })
    it('ne montre pas deux fois la premiere serie a venir', () => {
        expect(noms([s(1, 'upcoming'), s(2, 'upcoming')])).toEqual(['s1', 's2'])
        expect(noms([s(1, 'upcoming')])).toEqual(['s1', null])
    })
    it('supporte un evenement sans serie', () => {
        expect(noms([])).toEqual([null, null])
        expect(noms(undefined)).toEqual([null, null])
    })
})
