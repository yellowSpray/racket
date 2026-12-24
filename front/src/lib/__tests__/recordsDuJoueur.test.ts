import { describe, it, expect } from 'vitest'
import { derniersResultats, recordsDuJoueur, type MatchPasse } from '../recordsDuJoueur'

const MOI = 'moi'
let jour = 0
/** Un match de plus, le lendemain du precedent. `gagne` = de mon point de vue. */
function match(adversaire: string, gagne: boolean, plus: Partial<MatchPasse> = {}): MatchPasse {
    jour++
    return {
        id: `m${jour}`, player1_id: MOI, player2_id: adversaire,
        winner_id: gagne ? MOI : adversaire, score: gagne ? '3-1' : '1-3',
        match_date: `2026-09-${String(jour).padStart(2, '0')}`, match_time: '19:00', serie: 1,
        adversaire: { id: adversaire, nom: adversaire.toUpperCase(), elo: 500 }, ...plus,
    }
}
const suite = (...r: [string, boolean, Partial<MatchPasse>?][]) => { jour = 0; return r.map(x => match(...x)) }

describe('derniersResultats', () => {
    it('garde les derniers matchs, du plus ancien au plus recent, quel que soit l ordre recu', () => {
        const m = suite(['a', false], ['a', true], ['b', false], ['b', true])
        expect(derniersResultats([...m].reverse(), MOI, 3)).toEqual(['victoire', 'defaite', 'victoire'])
    })

    it('departage deux matchs du meme soir par l heure', () => {
        const m = suite(['a', true], ['b', false])
        m[0] = { ...m[0], match_date: '2026-09-02', match_time: '20:30' }
        m[1] = { ...m[1], match_time: '19:00' }
        expect(derniersResultats(m, MOI, 10)).toEqual(['defaite', 'victoire'])
    })

    it.each(['ABS-0', '0-ABS', 'WO'])('ne compte pas un forfait (%s), il n a pas ete joue', (score) => {
        expect(derniersResultats(suite(['a', true, { score }], ['b', true]), MOI, 10)).toEqual(['victoire'])
    })

    it('ignore un match sans vainqueur', () => {
        expect(derniersResultats(suite(['a', true, { winner_id: null, score: null }]), MOI, 10)).toEqual([])
    })
})

describe('recordsDuJoueur', () => {
    it('trouve le joueur le plus battu et la bete noire, avec leur bilan', () => {
        const r = recordsDuJoueur(suite(
            ['bob', true], ['bob', true], ['bob', false], ['ann', true], ['cyr', false], ['cyr', false], ['cyr', true],
        ), MOI)
        expect(r.plusBattu).toMatchObject({ nom: 'BOB', victoires: 2, defaites: 1 })
        expect(r.beteNoire).toMatchObject({ nom: 'CYR', victoires: 1, defaites: 2 })
    })

    it('a egalite, prefere le bilan le plus net', () => {
        const r = recordsDuJoueur(suite(
            ['ann', true], ['ann', true], ['ann', false], ['bob', true], ['bob', true],
            ['cyr', false], ['cyr', true], ['dan', false],
        ), MOI)
        expect(r.plusBattu?.nom).toBe('BOB')
        expect(r.beteNoire?.nom).toBe('DAN')
    })

    it('a egalite parfaite, garde l adversaire le plus recent', () => {
        expect(recordsDuJoueur(suite(['ann', true], ['bob', true]), MOI).plusBattu?.nom).toBe('BOB')
    })

    it('n invente ni bete noire sans defaite, ni joueur battu sans victoire', () => {
        expect(recordsDuJoueur(suite(['ann', true]), MOI).beteNoire).toBeNull()
        const perdu = recordsDuJoueur(suite(['ann', false]), MOI)
        expect([perdu.plusBattu, perdu.plusLongueSuite, perdu.plusBelleVictoire]).toEqual([null, null, null])
    })

    it('mesure la plus longue suite de victoires, meme a cheval sur deux series', () => {
        const r = recordsDuJoueur(suite(
            ['a', true, { serie: 3 }], ['b', false, { serie: 3 }], ['c', true, { serie: 3 }],
            ['a', true, { serie: 4 }], ['b', true, { serie: 4 }], ['c', false, { serie: 4 }],
        ), MOI)
        expect(r.plusLongueSuite).toEqual({ victoires: 3, series: [3, 4] })
    })

    it('retient la suite la plus recente a longueur egale', () => {
        const r = recordsDuJoueur(suite(['a', true, { serie: 1 }], ['b', false], ['c', true, { serie: 2 }]), MOI)
        expect(r.plusLongueSuite).toEqual({ victoires: 1, series: [2] })
    })

    it('la plus belle victoire est celle contre le meilleur Elo battu', () => {
        const elo = (id: string, elo: number) => ({ adversaire: { id, nom: id.toUpperCase(), elo } })
        const r = recordsDuJoueur(suite(
            ['ann', true, elo('ann', 700)], ['bob', true, elo('bob', 940)], ['cyr', false, elo('cyr', 1200)],
        ), MOI)
        expect(r.plusBelleVictoire).toEqual({ nom: 'BOB', elo: 940 })
    })

    it('se lit aussi quand je suis le joueur 2, et saute un adversaire sans nom', () => {
        const r = recordsDuJoueur(suite(
            ['bob', true, { player1_id: 'bob', player2_id: MOI }],
            ['x', true, { adversaire: null }], ['x', true, { adversaire: null }],
        ), MOI)
        expect(r.plusBattu?.nom).toBe('BOB')
        expect(r.plusLongueSuite?.victoires).toBe(3)
    })
})
