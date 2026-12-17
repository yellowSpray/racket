import { describe, it, expect } from 'vitest'
import { PALIERS_ELO, situerElo } from '../elo'

/*
 * L'Elo d'un joueur se lit en paliers : cinq paliers de 400 points, trois
 * rangs chacun. C'est la regle que portait `EloCard`, sortie ici pour que la
 * dalle puisse dire la distance au rang suivant et dessiner l'echelle.
 */
describe('situerElo', () => {
    it('situe 806 en Vert I, a 128 points de Vert II', () => {
        expect(situerElo(806)).toEqual({
            palier: 2, rang: 0, libelle: 'Vert I',
            suivant: 'Vert II', pointsAvantSuivant: 128,
        })
    })

    it('change de rang tous les 400 / 3 points', () => {
        expect(situerElo(933).libelle).toBe('Vert I')
        expect(situerElo(934).libelle).toBe('Vert II')
        expect(situerElo(1067).libelle).toBe('Vert III')
    })

    it('passe au palier suivant apres le troisieme rang', () => {
        const s = situerElo(1100)
        expect(s.libelle).toBe('Vert III')
        expect(s.suivant).toBe('Ambre I')
        expect(s.pointsAvantSuivant).toBe(100)
    })

    it('commence en Gris I', () => {
        expect(situerElo(0)).toMatchObject({ palier: 0, rang: 0, libelle: 'Gris I', suivant: 'Gris II' })
    })

    it('arrete l\'echelle a Rouge III, sans rang suivant', () => {
        expect(situerElo(1900)).toMatchObject({ libelle: 'Rouge III', suivant: null, pointsAvantSuivant: null })
        expect(situerElo(2600)).toMatchObject({ palier: 4, rang: 2, libelle: 'Rouge III', suivant: null })
    })

    it('ne compte jamais zero point avant le rang suivant', () => {
        // 799.9 n'existe pas en base, mais un arrondi ne doit pas dire « 0 point ».
        expect(situerElo(799).pointsAvantSuivant).toBe(1)
    })
})

describe('PALIERS_ELO', () => {
    it('nomme les cinq paliers dans l\'ordre', () => {
        expect(PALIERS_ELO.map(p => p.nom)).toEqual(['Gris', 'Bleu', 'Vert', 'Ambre', 'Rouge'])
    })

    /*
     * Des tons pales : le palier qualifie, il n'appelle pas a agir. Le vert
     * de la marque, `#66DEA6`, reste celui des actions.
     */
    it('peint les paliers en tons pales, jamais du vert des actions', () => {
        for (const p of PALIERS_ELO) expect(p.teinte.toLowerCase()).not.toBe('#66dea6')
        expect(PALIERS_ELO.find(p => p.nom === 'Vert')!.teinte).toBe('#BEEBD3')
    })
})
