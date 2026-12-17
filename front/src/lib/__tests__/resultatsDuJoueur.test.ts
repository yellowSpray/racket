import { describe, it, expect } from 'vitest'
import { resultatsDuJoueur } from '../resultatsDuJoueur'
import type { Match } from '@/types/match'

function match(id: string, date: string, winner: string | null, p1 = 'moi', p2 = 'autre'): Match {
    return { id, group_id: 'g', player1_id: p1, player2_id: p2, match_date: date, match_time: '19:00', court_number: null, winner_id: winner, score: winner ? '3-1' : null } as Match
}

/*
 * La barre des matchs de la serie, sur la dalle Statistiques : un segment par
 * match du joueur, dans l'ordre du calendrier.
 */
describe('resultatsDuJoueur', () => {
    it('dit victoire, defaite ou a jouer pour chaque match, dans l\'ordre des dates', () => {
        const matchs = [
            match('c', '2026-12-14', null),
            match('a', '2026-11-30', 'moi'),
            match('b', '2026-12-07', 'autre'),
        ]
        expect(resultatsDuJoueur(matchs, 'moi')).toEqual(['victoire', 'defaite', 'a-jouer'])
    })

    it('reconnait le joueur en seconde position', () => {
        expect(resultatsDuJoueur([match('a', '2026-11-30', 'moi', 'autre', 'moi')], 'moi')).toEqual(['victoire'])
    })

    it('ignore les matchs qui ne sont pas les siens', () => {
        expect(resultatsDuJoueur([match('a', '2026-11-30', 'x', 'x', 'y')], 'moi')).toEqual([])
    })
})
