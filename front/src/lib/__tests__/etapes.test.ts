import { describe, it, expect } from 'vitest'
import { TITRE_ETAPE } from '../etapes'

describe('TITRE_ETAPE', () => {
    /*
     * Quatre ou cinq etapes titrees font de 380 a 660 px. Sous 640 px, chaque
     * etape se reduit a son numero et seule l'etape en cours garde son titre.
     */
    it('cache le titre des etapes sous 640 px, sauf celle en cours', () => {
        expect(TITRE_ETAPE).toBe('max-sm:hidden max-sm:data-[state=active]:block')
    })
})
