import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Spinner } from '../spinner'

/* L'anneau, le seul spinner de l'application. */
describe('Spinner', () => {
    it('tourne, et se nomme en francais pour un lecteur d ecran', () => {
        render(<Spinner />)

        expect(screen.getByRole('status', { name: 'Chargement' })).toHaveClass('animate-spin', 'size-4')
    })

    it('dessine un quart de la couleur du texte sur un cercle clair', () => {
        render(<Spinner />)

        const anneau = screen.getByRole('status')
        expect(anneau.querySelector('circle')).toHaveClass('stroke-border')
        expect(anneau.querySelector('path')).toHaveClass('stroke-current')
    })

    it('se laisse dimensionner', () => {
        render(<Spinner className="size-8" />)

        const anneau = screen.getByRole('status')
        expect(anneau).toHaveClass('size-8')
        expect(anneau).not.toHaveClass('size-4')
    })
})
