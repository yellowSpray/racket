import { describe, it, expect } from 'vitest'
import { DIALOGUE } from '../dialogue'

describe('DIALOGUE', () => {
    /*
     * DialogContent est une grille. Sa piste unique prenait la largeur
     * minimale de son contenu : un bloc de code ou un fil d'etapes l'elargissait
     * au-dela du dialogue, qui coupait alors son contenu a droite, jusqu'a
     * l'interrupteur de l'integration a 1440 px.
     */
    it('laisse la piste de la grille se retrecir sous son contenu', () => {
        expect(DIALOGUE).toContain('grid-cols-[minmax(0,1fr)]')
    })

    // A 320 x 568, le dialogue de score depassait l'ecran de 24 px en haut.
    it('borne la hauteur a l ecran et fait defiler le reste', () => {
        expect(DIALOGUE).toContain('max-h-[calc(100dvh-2rem)]')
        expect(DIALOGUE).toContain('overflow-y-auto')
    })
})
