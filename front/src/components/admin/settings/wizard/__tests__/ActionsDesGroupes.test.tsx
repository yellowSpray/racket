import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ActionsDesGroupes } from '../ActionsDesGroupes'

function setup(nombre = 7, desactive = false) {
    const onGerer = vi.fn()
    const onSupprimer = vi.fn()
    render(<ActionsDesGroupes nombre={nombre} onGerer={onGerer} onSupprimer={onSupprimer} desactive={desactive} />)
    return { onGerer, onSupprimer }
}

describe('ActionsDesGroupes', () => {
    it('compte les groupes crees, au singulier comme au pluriel', () => {
        setup(7)
        expect(screen.getByText('7 groupes créés')).toBeInTheDocument()
    })

    it('accorde le compte au singulier', () => {
        setup(1)
        expect(screen.getByText('1 groupe créé')).toBeInTheDocument()
    })

    it('ouvre la gestion et supprime', () => {
        const { onGerer, onSupprimer } = setup()
        fireEvent.click(screen.getByRole('button', { name: 'Gérer les groupes' }))
        fireEvent.click(screen.getByRole('button', { name: 'Supprimer les groupes' }))
        expect(onGerer).toHaveBeenCalled()
        expect(onSupprimer).toHaveBeenCalled()
    })

    it('desactive la suppression pendant un enregistrement', () => {
        setup(7, true)
        expect(screen.getByRole('button', { name: 'Supprimer les groupes' })).toBeDisabled()
    })

    /*
     * Les deux boutons et le compte faisaient 410 px : sur un telephone le
     * compte passait sur trois lignes et Supprimer sortait de l'ecran. Gabarit
     * des actions de page : pictogramme seul sous 640 px, libelle au-dessus,
     * contour neutre au repos, rouge au survol pour la suppression.
     */
    it('reduit les actions a leur pictogramme sous 640 px, libelle garde', () => {
        setup()
        const gerer = screen.getByRole('button', { name: 'Gérer les groupes' })
        const supprimer = screen.getByRole('button', { name: 'Supprimer les groupes' })
        expect(gerer).toHaveClass('size-8', 'sm:w-auto')
        expect(supprimer).toHaveClass('size-8', 'hover:bg-destructive')
        expect(screen.getByText('Gérer les groupes')).toHaveClass('sr-only', 'sm:not-sr-only')
    })
})
