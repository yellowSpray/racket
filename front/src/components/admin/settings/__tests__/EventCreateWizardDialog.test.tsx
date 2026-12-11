import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { EventCreateWizardDialog } from '../EventCreateWizardDialog'

vi.mock('@/lib/supabaseClient', () => ({ supabase: { from: vi.fn() } }))
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ profile: { club_id: 'c1' } }) }))
vi.mock('@/hooks/useEventRules', () => ({
    useEventRules: () => ({
        scoringRules: null, promotionRules: null, loading: false, error: null, defaultScorePoints: [],
        fetchEventRules: vi.fn(), upsertEventScoringRules: vi.fn(), upsertEventPromotionRules: vi.fn(),
    }),
}))
vi.mock('@/hooks/useEffectiveRules', () => ({
    useEffectiveRules: () => ({ scoring: { score_points: [] }, promotion: { promoted_count: 1, relegated_count: 1 }, loading: false, refetch: vi.fn() }),
}))

function setup() {
    return render(<EventCreateWizardDialog open onOpenChange={vi.fn()} event={null} onSuccess={vi.fn()} />)
}

describe('EventCreateWizardDialog', () => {
    it('ouvre la creation sur l etape du nom', () => {
        setup()
        expect(screen.getByText('Créer un événement')).toBeInTheDocument()
        expect(screen.getByText('Nom')).toHaveAttribute('data-state', 'active')
    })

    it('borne le dialogue a la largeur et a la hauteur de l ecran', () => {
        setup()
        expect(screen.getByRole('dialog')).toHaveClass('grid-cols-[minmax(0,1fr)]', 'max-h-[calc(100dvh-2rem)]', 'overflow-y-auto')
    })

    /*
     * Les quatre etapes titrees faisaient 383 px dans un dialogue de 343 : le
     * fil sortait du cadre et emportait le bouton Suivant avec lui.
     */
    it('ne garde sous 640 px que le titre de l etape en cours', () => {
        setup()
        for (const titre of ['Nom', 'Calendrier', 'Promotion', 'Barème']) {
            expect(screen.getByText(titre)).toHaveClass('max-sm:hidden', 'max-sm:[[aria-selected=true]~&]:block')
        }
    })

    // En modification toutes les etapes sont terminees : le titre affiche est
    // celui que suit le declencheur selectionne.
    it('pose chaque titre juste apres le declencheur de son etape', () => {
        render(<EventCreateWizardDialog open onOpenChange={vi.fn()} event={{ id: 'e1', club_id: 'c1', event_name: 'Interclub' }} onSuccess={vi.fn()} />)
        const titre = screen.getByText('Nom')
        expect(titre.previousElementSibling).toHaveAttribute('aria-selected', 'true')
    })
})
