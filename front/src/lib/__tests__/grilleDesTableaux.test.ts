import { describe, it, expect } from 'vitest'
import { CONTENEUR_DES_TABLEAUX, GRILLE_DES_TABLEAUX, GRILLE_DU_CADRE_INTEGRE } from '../grilleDesTableaux'

/*
 * La grille des tableaux de box, une seule pour l'admin et le joueur. Le
 * joueur avait garde celle d'avant le 12 novembre, une, deux puis trois
 * colonnes selon l'ecran, sans plancher : les deux pages ne montraient pas
 * le meme tableau a la meme largeur.
 */
describe('la grille des tableaux', () => {
    it('se mesure sur sa colonne, par une container query nommee', () => {
        expect(CONTENEUR_DES_TABLEAUX).toBe('@container/tableaux')
    })

    // Le plancher d'un tableau, somme des planchers de ses huit colonnes.
    it('ne descend pas une piste sous 519 px, sauf sur un ecran plus etroit', () => {
        expect(GRILLE_DES_TABLEAUX).toContain('grid-cols-[minmax(min(100%,519px),1fr)]')
    })

    it.each([
        ['1062px', 2],
        ['1605px', 3],
        ['2148px', 4],
    ])('passe a %s de colonne a %i tableaux par rangee', (seuil, n) => {
        expect(GRILLE_DES_TABLEAUX).toContain(`@min-[${seuil}]/tableaux:grid-cols-[repeat(${n},minmax(519px,1fr))]`)
    })

    it('plafonne a quatre tableaux par rangee', () => {
        expect(GRILLE_DES_TABLEAUX).not.toMatch(/repeat\(5/)
    })

    it('garde 24 px entre les tableaux', () => {
        expect(GRILLE_DES_TABLEAUX.split(' ')).toContain('gap-6')
    })
})

/*
 * Le cadre integre se pose sur n'importe quel site public, sans connaitre la
 * largeur qu'on lui donne : memes paliers que l'admin, mais un tableau y est
 * plafonne et le tout centre.
 */
describe('la grille du cadre integre', () => {
    const paliers = (classes: string) =>
        [...classes.matchAll(/@min-\[(\d+)px\]\/tableaux:grid-cols-\[repeat\((\d),/g)]
            .map(([, seuil, n]) => [seuil, n])

    it('change de nombre de colonnes aux memes largeurs que l admin', () => {
        expect(paliers(GRILLE_DU_CADRE_INTEGRE)).toHaveLength(3)
        expect(paliers(GRILLE_DU_CADRE_INTEGRE)).toEqual(paliers(GRILLE_DES_TABLEAUX))
    })

    it('plafonne chaque tableau a 700 px, a tous les paliers', () => {
        const pistes = GRILLE_DU_CADRE_INTEGRE.split(' ').filter(c => c.includes('grid-cols-'))

        expect(pistes).toHaveLength(4)
        for (const piste of pistes) expect(piste).toMatch(/,700px\)/)
        expect(GRILLE_DU_CADRE_INTEGRE).not.toContain('1fr')
    })

    it('ne deborde pas d un cadre plus etroit qu un tableau', () => {
        expect(GRILLE_DU_CADRE_INTEGRE).toContain('grid-cols-[minmax(min(100%,519px),700px)]')
    })

    it('centre les tableaux, a 16 px les uns des autres', () => {
        expect(GRILLE_DU_CADRE_INTEGRE.split(' ')).toEqual(expect.arrayContaining(['justify-center', 'gap-4']))
    })
})
