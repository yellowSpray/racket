import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ChargementDuCadre } from '../ChargementDuCadre'

/*
 * Le visiteur d'un site de club ne doit voir ni la coquille de l'application
 * ni une phrase : un spinner, au centre, sur le blanc du cadre.
 */
describe('ChargementDuCadre', () => {
    it('montre un spinner, sans squelette ni texte', () => {
        const { container } = render(<ChargementDuCadre />)

        expect(screen.getByRole('status')).toHaveClass('animate-spin')
        expect(container.querySelector('[data-slot="skeleton"]')).toBeNull()
        expect(container.textContent).toBe('')
    })

    it('le nomme en francais pour un lecteur d ecran', () => {
        render(<ChargementDuCadre />)

        expect(screen.getByRole('status', { name: 'Chargement' })).toBeInTheDocument()
    })

    it('dessine un anneau, un quart fonce sur un cercle clair', () => {
        render(<ChargementDuCadre />)

        const anneau = screen.getByRole('status')
        expect(anneau.querySelector('circle')).toHaveClass('stroke-border')
        expect(anneau.querySelector('path')).toHaveClass('stroke-muted-foreground')
    })

    it('garde la hauteur du cadre, et centre dans ses 800 premiers pixels', () => {
        const { container } = render(<ChargementDuCadre />)

        const coque = container.firstElementChild!
        expect(coque).toHaveClass('min-h-screen', 'bg-white')
        expect(coque.firstElementChild).toHaveClass('h-[min(100vh,800px)]', 'items-center', 'justify-center')
    })
})
