import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { EloCard } from '../EloCard'

/*
 * La dalle Elo, refaite le 18 decembre sur la maquette A de Tim : la valeur
 * en grand, le palier et la distance au rang suivant, puis l'echelle des cinq
 * paliers. Elle etait reduite a 20 px de large sur telephone et coupee a 1440.
 */
describe('EloCard', () => {
    it('dit la valeur, le palier et la distance au rang suivant', () => {
        render(<EloCard elo={806} />)
        expect(screen.getByText('806')).toBeInTheDocument()
        expect(screen.getByText('Vert I')).toBeInTheDocument()
        expect(screen.getByText('128 points avant Vert II')).toBeInTheDocument()
    })

    it('dessine l\'echelle des cinq paliers, trois rangs chacun', () => {
        const { container } = render(<EloCard elo={806} />)
        const echelle = container.querySelector('[data-echelle-elo]')!
        expect(echelle.querySelectorAll('[data-rang]')).toHaveLength(15)
        for (const nom of ['Gris', 'Bleu', 'Vert', 'Ambre', 'Rouge']) expect(echelle).toHaveTextContent(nom)
    })

    it('marque le rang courant et remplit ceux deja franchis', () => {
        const { container } = render(<EloCard elo={806} />)
        const rangs = [...container.querySelectorAll('[data-rang]')]
        // Vert I est le septieme : trois Gris, trois Bleu, puis lui.
        expect(rangs[6]).toHaveAttribute('data-courant')
        expect(rangs.filter(r => r.hasAttribute('data-courant'))).toHaveLength(1)
        expect(rangs.filter(r => r.hasAttribute('data-franchi'))).toHaveLength(7)
    })

    it('met le nom du palier courant en gras', () => {
        const { container } = render(<EloCard elo={806} />)
        const actif = container.querySelector('[data-palier-courant]')!
        expect(actif).toHaveTextContent('Vert')
    })

    it('se tait sur le rang suivant en Rouge III', () => {
        render(<EloCard elo={2000} />)
        expect(screen.getByText('Rouge III')).toBeInTheDocument()
        expect(screen.queryByText(/points avant/)).not.toBeInTheDocument()
    })

    it('montre l\'etat vide commun sans Elo', () => {
        const { container } = render(<EloCard />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Aucun Elo pour l\'instant')
    })

    it('n\'utilise pas de tiret cadratin', () => {
        const { container } = render(<EloCard elo={806} />)
        expect(container.textContent).not.toContain('—')
    })
})
