import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { EvolutionCard } from '../EvolutionCard'

vi.mock('@/hooks/usePlayerHistory', () => ({
    usePlayerHistory: () => ({
        loading: false, fetchHistory: vi.fn(),
        history: [
            { id: 'r1', serie: 1, event_name: 'Mixed', start_date: '2026-09-01', wins: 2, losses: 3, total: 5, anecdote: 'Première série' },
            { id: 'r2', serie: 2, event_name: 'Mixed', start_date: '2026-10-01', wins: 4, losses: 1, total: 5, anecdote: 'Montée' },
        ],
    }),
}))

describe('EvolutionCard', () => {
    // Le nom de l'evenement se repetait : toutes les series d'un club s'appellent « Mixed ».
    it('nomme chaque passage par sa serie', () => {
        render(<EvolutionCard profileId="p1" />)
        expect(screen.getByText('Série 1')).toBeInTheDocument()
        expect(screen.getByText('Série 2')).toBeInTheDocument()
        expect(screen.getByText('Montée')).toBeInTheDocument()
    })
})
