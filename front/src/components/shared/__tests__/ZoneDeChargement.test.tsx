import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ZoneDeChargement } from '../ZoneDeChargement'

describe('ZoneDeChargement', () => {
    it('centre un spinner dans la place disponible, sans texte', () => {
        const { container } = render(<ZoneDeChargement />)

        expect(container.firstElementChild).toHaveClass('flex-1', 'h-full', 'items-center', 'justify-center')
        expect(screen.getByRole('status', { name: 'Chargement' })).toHaveClass('size-8')
        expect(container.textContent).toBe('')
    })

    it('le reduit dans une carte ou un dialogue', () => {
        render(<ZoneDeChargement petite />)

        expect(screen.getByRole('status')).toHaveClass('size-6')
    })

    it('prend la hauteur que la page lui donne', () => {
        const { container } = render(<ZoneDeChargement className="min-h-64" />)

        expect(container.firstElementChild).toHaveClass('min-h-64')
    })
})
