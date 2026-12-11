import { describe, it, expect } from 'vitest'
import { TITRE_ETAPE } from '../etapes'

describe('TITRE_ETAPE', () => {
    /*
     * Quatre ou cinq etapes titrees font de 380 a 660 px. Sous 640 px, chaque
     * etape se reduit a son numero et seule l'etape en cours garde son titre.
     */
    it('cache le titre des etapes sous 640 px, sauf celle en cours', () => {
        expect(TITRE_ETAPE).toContain('max-sm:hidden')
    })

    /*
     * L'etape en cours se lit sur son declencheur, aria-selected, et non sur
     * data-state : dans le stepper, une etape terminee reste « completed »
     * meme quand on y revient. En modification, ou toutes les etapes sont
     * terminees, aucun titre ne s'affichait.
     */
    it('lit l etape en cours sur le declencheur qui la precede', () => {
        expect(TITRE_ETAPE).toContain('max-sm:[[aria-selected=true]~&]:block')
        expect(TITRE_ETAPE).not.toContain('data-[state=active]')
    })
})
