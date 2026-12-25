import { describe, it, expect } from 'vitest'
import { plageDeDates } from '../plageDeDates'

describe('plageDeDates', () => {
    it('ecrit deux jours courts relies par « au »', () => {
        expect(plageDeDates('2027-01-11', '2027-03-02')).toBe('11 janv. au 2 mars')
    })

    it('donne les mois en entier et l annee une seule fois en version longue', () => {
        expect(plageDeDates('2027-01-11', '2027-03-02', { longue: true })).toBe('11 janvier au 2 mars 2027')
    })

    it('donne les deux annees quand elles different', () => {
        expect(plageDeDates('2026-11-30', '2027-01-18', { longue: true })).toBe('30 novembre 2026 au 18 janvier 2027')
    })

    it('ne repete pas un jour unique', () => {
        expect(plageDeDates('2027-01-11', '2027-01-11')).toBe('11 janv.')
    })
})
