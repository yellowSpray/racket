import { describe, it, expect } from 'vitest'
import { buttonVariants } from '../button-variant'
import { cn } from '../utils'

/*
 * La taille par defaut etait commentee : un bouton sans `size` n'avait ni
 * hauteur ni marge, et sa bordure collait au texte.
 */
describe('buttonVariants', () => {
    it.each(['default', 'outline', 'destructive', 'ghost'] as const)(
        'donne la taille standard a un bouton %s sans taille precisee', variant => {
            expect(cn(buttonVariants({ variant })).split(' ')).toEqual(expect.arrayContaining(['h-9', 'px-4']))
        })

    it('laisse la taille demandee remplacer celle par defaut', () => {
        const classes = cn(buttonVariants({ size: 'lg' })).split(' ')
        expect(classes).toEqual(expect.arrayContaining(['h-10', 'px-6']))
        expect(classes).not.toContain('h-9')
    })

    // « Mot de passe oublie ? », « S'inscrire » : du texte dans une ligne.
    it('laisse un lien a la hauteur de son texte', () => {
        const classes = cn(buttonVariants({ variant: 'link' })).split(' ')
        expect(classes).toEqual(expect.arrayContaining(['h-auto', 'p-0']))
        expect(classes).not.toContain('h-9')
        expect(classes).not.toContain('px-4')
    })
})
