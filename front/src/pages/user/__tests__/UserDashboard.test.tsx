import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import type { ReactNode } from 'react'
import { UserDashboard } from '../UserDashboard'

vi.mock('@/contexts/HeaderSlotContext', () => ({ useHeaderSlot: (c: ReactNode) => c }))
vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ profile: { id: 'p1', club_id: 'c1', first_name: 'Tim', last_name: 'Beeckman', power_ranking: 806 } }),
}))
vi.mock('@/contexts/EventContext', () => ({
    useEvent: () => ({ currentEvent: { id: 'e1', event_name: 'Mixed' }, currentRound: { id: 'r4', round_number: 4 } }),
}))
vi.mock('@/hooks/useMatches', () => ({ useMatches: () => ({ matches: [], fetchMatchesByRound: vi.fn(), submitPendingScore: vi.fn() }) }))
vi.mock('@/hooks/useGroups', () => ({ useGroups: () => ({ groups: [], fetchGroupsByRound: vi.fn() }) }))
vi.mock('@/hooks/useEffectiveRules', () => ({ useEffectiveRules: () => ({ scoring: null }) }))
vi.mock('@/hooks/useMatchsDuJoueur', () => ({ useMatchsDuJoueur: () => ({ matchs: [], loading: false, fetchMatchs: vi.fn() }) }))
vi.mock('@/hooks/usePlayerHistory', () => ({ usePlayerHistory: () => ({ history: [], loading: false, fetchHistory: vi.fn() }) }))

/*
 * L'accueil joueur, mobile d'abord, le 18 decembre, sur la maquette B choisie
 * par Tim : trois ecrans qui glissent au pouce, une grille sur grand ecran.
 */
describe('UserDashboard', () => {
    it('salue le joueur dans la ligne du titre', () => {
        render(<UserDashboard />)
        expect(screen.getByRole('heading', { name: 'Salut Tim' })).toBeInTheDocument()
    })

    it('range les dalles en trois ecrans : Ce soir, Mon box, Mes chiffres', () => {
        render(<UserDashboard />)
        const ecrans = screen.getAllByRole('region')
        expect(ecrans.map(e => e.getAttribute('aria-label'))).toEqual(['Ce soir', 'Mon box', 'Mes chiffres'])
        expect(within(ecrans[0]).getByText('Prochain match')).toBeInTheDocument()
        expect(within(ecrans[0]).getByText('Mes matchs')).toBeInTheDocument()
        expect(within(ecrans[1]).getByText('Mon tableau')).toBeInTheDocument()
        expect(within(ecrans[2]).getByText('Statistiques')).toBeInTheDocument()
        expect(within(ecrans[2]).getByText('Elo')).toBeInTheDocument()
        expect(within(ecrans[2]).getByText('Évolution')).toBeInTheDocument()
        const dalles = [...ecrans[2].querySelectorAll('[data-slot=card-title]')].map(t => t.textContent)
        expect(dalles).toEqual(['Statistiques', 'Elo', expect.stringContaining('Mes records'), 'Évolution'])
    })

    // Retiree de l'accueil a la demande de Tim ; Se desinscrire passe dans Decouvrir.
    it('n\'affiche plus la dalle Mon evenement', () => {
        render(<UserDashboard />)
        expect(screen.queryByText('Mon événement')).not.toBeInTheDocument()
    })

    it('offre un point de pagination par ecran, sur telephone seulement', () => {
        const { container } = render(<UserDashboard />)
        const points = container.querySelector('[data-carrousel-points]')!
        expect(points.className).toContain('lg:hidden')
        expect(within(points as HTMLElement).getAllByRole('button').map(b => b.getAttribute('aria-label')))
            .toEqual(['Ce soir', 'Mon box', 'Mes chiffres'])
    })

    /*
     * Sur telephone les ecrans glissent et chacun defile en hauteur ; sur
     * grand ecran le carrousel devient une grille.
     */
    it('fait glisser les ecrans sur telephone et les range en grille au-dessus', () => {
        const { container } = render(<UserDashboard />)
        const piste = container.querySelector('[data-carrousel]')!
        for (const c of ['snap-x', 'snap-mandatory', 'overflow-x-auto', 'lg:grid']) expect(piste.className).toContain(c)
        for (const ecran of screen.getAllByRole('region')) {
            for (const c of ['w-full', 'shrink-0', 'snap-start', 'overflow-y-auto']) expect(ecran.className).toContain(c)
        }
    })

    /*
     * Tim, le 25 decembre : les ecrans se font defiler au doigt, sans barre.
     * `relative` retient les textes `sr-only`, places en absolu : sans lui ils
     * sortaient de l'ecran, allongeaient le document et lui donnaient une
     * seconde barre.
     */
    it('fait defiler chaque ecran au doigt, sans barre, et y retient ses textes caches', () => {
        render(<UserDashboard />)
        for (const ecran of screen.getAllByRole('region')) {
            for (const c of ['[scrollbar-width:none]', '[&::-webkit-scrollbar]:hidden', 'relative']) {
                expect(ecran.className).toContain(c)
            }
        }
    })

    it('n\'utilise plus la grille fixe de 28 colonnes', () => {
        const { container } = render(<UserDashboard />)
        expect(container.querySelector('.grid-cols-28')).toBeNull()
    })
})
