import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { RoundWizardStepper } from '../RoundWizardStepper'

vi.mock('../../wizard/round/WizardRoundStepConfig', () => ({
    WizardRoundStepConfig: () => <div data-testid="etape-config" />,
}))
vi.mock('../../wizard/round/WizardRoundStepCalendar', () => ({
    WizardRoundStepCalendar: () => <div data-testid="etape-calendrier" />,
}))
vi.mock('../../wizard/WizardStepRegistrations', () => ({
    WizardStepRegistrations: () => <div data-testid="etape-inscriptions" />,
}))
vi.mock('../../wizard/WizardStepGroups', () => ({
    WizardStepGroups: () => <div data-testid="etape-tableaux" />,
}))
vi.mock('../../wizard/WizardStepMatches', () => ({
    WizardStepMatches: () => <div data-testid="etape-matchs" />,
}))

const event = { id: 'e1', club_id: 'c1', event_name: 'Interclub', event_rounds: [] }

function setup() {
    return render(<RoundWizardStepper event={event} nextRoundNumber={1} onFinish={vi.fn()} />)
}

describe('RoundWizardStepper', () => {
    it('ouvre sur l etape de configuration', () => {
        setup()
        expect(screen.getByTestId('etape-config')).toBeInTheDocument()
    })

    /*
     * Cinq etapes titrees font 660 px de large. Sous 640 px, chaque etape se
     * reduit a son numero, et seule l'etape en cours garde son titre : on sait
     * ou l'on est sans lire cinq mots qui ne tiennent pas.
     */
    it('ne garde sous 640 px que le titre de l etape en cours', () => {
        setup()
        for (const titre of ['Configuration', 'Calendrier', 'Inscriptions', 'Tableaux', 'Matchs']) {
            expect(screen.getByText(titre)).toHaveClass('max-sm:hidden', 'max-sm:[[aria-selected=true]~&]:block')
        }
        expect(screen.getByText('Configuration')).toHaveAttribute('data-state', 'active')
    })

    it('laisse le fil d etapes se retrecir a cote du retour', () => {
        const { container } = setup()
        expect(container.querySelector('[data-slot="stepper-nav"]')).toHaveClass('min-w-0')
    })
})
