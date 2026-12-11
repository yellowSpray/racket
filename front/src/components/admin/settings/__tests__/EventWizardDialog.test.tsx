import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { EventWizardDialog } from '../EventWizardDialog'

vi.mock('@/lib/supabaseClient', () => ({ supabase: { from: vi.fn() } }))
vi.mock('../wizard/WizardStepConfig', () => ({ WizardStepConfig: () => <div data-testid="etape-config" /> }))
vi.mock('../wizard/WizardStepCalendar', () => ({ WizardStepCalendar: () => <div /> }))
vi.mock('../wizard/WizardStepRegistrations', () => ({ WizardStepRegistrations: () => <div /> }))
vi.mock('../wizard/WizardStepGroups', () => ({ WizardStepGroups: () => <div /> }))
vi.mock('../wizard/WizardStepMatches', () => ({ WizardStepMatches: () => <div /> }))

function setup() {
    return render(<EventWizardDialog open onOpenChange={vi.fn()} event={null} onSuccess={vi.fn()} />)
}

describe('EventWizardDialog', () => {
    it('ouvre sur l etape de configuration', () => {
        setup()
        expect(screen.getByTestId('etape-config')).toBeInTheDocument()
    })

    it('borne le dialogue a la largeur et a la hauteur de l ecran', () => {
        setup()
        expect(screen.getByRole('dialog')).toHaveClass('grid-cols-[minmax(0,1fr)]', 'max-h-[calc(100dvh-2rem)]', 'overflow-y-auto')
    })

    // Cinq etapes titrees faisaient 543 px dans un dialogue de 343.
    it('ne garde sous 640 px que le titre de l etape en cours', () => {
        setup()
        for (const titre of ['Configuration', 'Calendrier', 'Inscriptions', 'Tableaux', 'Matchs']) {
            expect(screen.getByText(titre)).toHaveClass('max-sm:hidden', 'max-sm:[[aria-selected=true]~&]:block')
        }
    })
})
