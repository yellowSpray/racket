import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TitreDeSerie } from '../TitreDeSerie'

const fil = {
    evenement: { id: 'e1', event_name: 'Mixed' } as { id: string; event_name: string } | null,
    serie: { id: 'r4', round_number: 4 } as { id: string; round_number: number } | null,
}
vi.mock('@/contexts/EventContext', () => ({
    useEvent: () => ({ currentEvent: fil.evenement, currentRound: fil.serie }),
}))

/*
 * Le titre des pages de tableaux, admin comme joueur : l'evenement et la serie
 * affiches, lus dans le fil d'Ariane. Demande de Tim le 17 decembre, a la
 * place de « Tableaux ».
 */
describe('TitreDeSerie', () => {
    beforeEach(() => {
        fil.evenement = { id: 'e1', event_name: 'Mixed' }
        fil.serie = { id: 'r4', round_number: 4 }
    })

    it('dit l\'evenement et la serie', () => {
        render(<TitreDeSerie />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Mixed - Série 4')
    })

    it('suit le fil d\'Ariane quand la serie change', () => {
        const { rerender } = render(<TitreDeSerie />)
        fil.serie = { id: 'r2', round_number: 2 }
        rerender(<TitreDeSerie />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Mixed - Série 2')
    })

    it('suit le fil d\'Ariane quand l\'evenement change', () => {
        const { rerender } = render(<TitreDeSerie />)
        fil.evenement = { id: 'e2', event_name: 'Boxes du mercredi' }
        fil.serie = { id: 'r9', round_number: 1 }
        rerender(<TitreDeSerie />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Boxes du mercredi - Série 1')
    })

    it('se contente de l\'evenement quand il n\'a pas encore de serie', () => {
        fil.serie = null
        render(<TitreDeSerie />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^Mixed$/)
    })

    it('retombe sur Tableaux sans evenement', () => {
        fil.evenement = null
        fil.serie = null
        render(<TitreDeSerie />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^Tableaux$/)
    })

    /*
     * Un nom d'evenement long ne doit ni pousser les actions sur une seconde
     * ligne ni sortir de l'ecran : le titre se coupe, l'infobulle le donne
     * en entier.
     */
    it('se coupe plutot que de deborder, et se lit en entier au survol', () => {
        render(<TitreDeSerie />)
        const titre = screen.getByRole('heading', { level: 3 })
        expect(titre.className).toContain('min-w-0')
        expect(titre.className).toContain('basis-0')
        expect(titre).toHaveAttribute('title', 'Mixed - Série 4')
    })

    /*
     * C'est la serie qui change d'une semaine a l'autre : sur un ecran etroit,
     * seul le nom de l'evenement se coupe, « - Série 4 » reste entier.
     */
    it('ne coupe que le nom de l\'evenement, jamais la serie', () => {
        render(<TitreDeSerie />)
        const titre = screen.getByRole('heading', { level: 3 })
        const evenement = titre.querySelector('[data-evenement]')!
        const serie = titre.querySelector('[data-serie]')!
        expect(evenement).toHaveTextContent('Mixed')
        expect(evenement.className).toContain('truncate')
        expect(serie).toHaveTextContent('- Série 4')
        expect(serie.className).toContain('shrink-0')
        expect(serie.className).not.toContain('truncate')
    })

    it('garde le style des titres de page', () => {
        render(<TitreDeSerie />)
        const titre = screen.getByRole('heading', { level: 3 })
        expect(titre.className).toContain('text-lg')
        expect(titre.className).toContain('font-semibold')
    })

    it('n\'utilise ni point median ni tiret cadratin', () => {
        const { container } = render(<TitreDeSerie />)
        expect(container.textContent).not.toContain('·')
        expect(container.textContent).not.toContain('—')
    })
})
