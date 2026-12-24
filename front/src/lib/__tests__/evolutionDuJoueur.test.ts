import { describe, it, expect } from 'vitest'
import { evolutionDuJoueur, type MatchJoue, type PassageEnBox } from '../evolutionDuJoueur'

const MOI = 'p1'
const passage = (serie: number, box: string, debut: string): PassageEnBox => ({
    round_id: `r${serie}`, round_number: serie, start_date: debut, event_name: 'Mixed', group_name: box,
})
/** `v` victoires puis `d` defaites dans une serie, moi toujours en joueur 1. */
const joues = (serie: number, v: number, d: number): MatchJoue[] =>
    Array.from({ length: v + d }, (_, i) => ({
        round_id: `r${serie}`, player1_id: MOI, player2_id: 'p2',
        winner_id: i < v ? MOI : 'p2', score: i < v ? '3-1' : '1-3',
    }))

const JOUR = '2026-12-25'

describe('evolutionDuJoueur', () => {
    it('rend une entree par serie, de la plus ancienne a la plus recente', () => {
        const e = evolutionDuJoueur(
            [passage(2, 'Box 2', '2026-10-01'), passage(1, 'Box 3', '2026-09-01')],
            [...joues(1, 2, 3), ...joues(2, 4, 1)], MOI, JOUR,
        )
        expect(e.map(x => [x.serie, x.event_name, x.wins, x.losses, x.total])).toEqual([
            [1, 'Mixed', 2, 3, 5],
            [2, 'Mixed', 4, 1, 5],
        ])
    })

    it('dit la montee et la descente d apres le box, pas d apres les victoires', () => {
        const e = evolutionDuJoueur(
            [passage(1, 'Box 3', '2026-09-01'), passage(2, 'Box 2', '2026-10-01'), passage(3, 'Box 4', '2026-11-01')],
            [...joues(1, 4, 1), ...joues(2, 1, 4), ...joues(3, 4, 1)], MOI, JOUR,
        )
        expect(e.map(x => x.anecdote)).toEqual(['Première série', 'Montée', 'Descente'])
    })

    it('distingue une serie sans defaite, la meilleure et une progression', () => {
        const box = 'Box 2'
        const e = evolutionDuJoueur(
            [passage(1, box, '2026-08-01'), passage(2, box, '2026-09-01'), passage(3, box, '2026-10-01'), passage(4, box, '2026-11-01'), passage(5, box, '2026-12-01')],
            [...joues(1, 1, 4), ...joues(2, 2, 3), ...joues(3, 4, 1), ...joues(4, 3, 0), ...joues(5, 1, 4)], MOI, JOUR,
        )
        expect(e.map(x => x.anecdote)).toEqual(['Première série', 'En progression', 'Meilleure série', 'Invaincu', undefined])
    })

    it('garde une serie commencee dont aucun score n est saisi, mais pas une serie a venir', () => {
        const e = evolutionDuJoueur(
            [passage(1, 'Box 1', '2026-12-01'), passage(2, 'Box 1', '2027-01-05')], [], MOI, JOUR,
        )
        expect(e.map(x => [x.serie, x.total])).toEqual([[1, 0]])
    })

    // La meme regle que la dalle Statistiques : son propre forfait ne compte pas.
    it('ne compte pas mes propres forfaits, mais compte ceux des autres', () => {
        const forfait = (score: string, gagnant: string): MatchJoue => ({
            round_id: 'r1', player1_id: MOI, player2_id: 'p2', winner_id: gagnant, score,
        })
        const e = evolutionDuJoueur(
            [passage(1, 'Box 1', '2026-12-01')], [forfait('ABS-0', 'p2'), forfait('0-ABS', MOI)], MOI, JOUR,
        )
        expect([e[0].wins, e[0].losses]).toEqual([1, 0])
    })

    it('ignore les matchs d une serie ou je n avais pas de box', () => {
        const e = evolutionDuJoueur([passage(1, 'Box 1', '2026-12-01')], joues(9, 3, 0), MOI, JOUR)
        expect(e[0].total).toBe(0)
    })
})
