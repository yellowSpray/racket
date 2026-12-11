import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { WizardStepCalendar } from '../WizardStepCalendar'

vi.mock('@/lib/supabaseClient', () => ({ supabase: { from: vi.fn() } }))
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ profile: { club_id: 'c1' } }) }))

const configData = { eventName: 'Interclub', startTime: '19:00', endTime: '23:00', numberOfCourts: 3, matchDuration: 30 }

function setup() {
    return render(
        <WizardStepCalendar event={null} round={null} configData={configData} onSave={vi.fn()} onPrevious={vi.fn()} />
    )
}

describe('WizardStepCalendar', () => {
    it('affiche le calendrier des jours de match', () => {
        setup()
        expect(screen.getByText('Jours des matchs')).toBeInTheDocument()
    })

    /*
     * Dans le dialogue de creation d'evenement, sur telephone, le calendrier
     * recevait la moitie de 295 px : les jours de la semaine se chevauchaient.
     * Meme regle que le calendrier d'une serie, conteneur calendrier, 32rem.
     */
    it('empile le calendrier et les jours choisis sous 32rem', () => {
        const { container } = setup()
        const bloc = container.querySelector('[data-calendrier]')
        expect(bloc).toHaveClass('@container/calendrier')
        expect(bloc?.firstElementChild).toHaveClass('grid-cols-1', '@min-[32rem]/calendrier:grid-cols-2')
    })

    // La croix qui retire un jour n'avait pas de nom : « bouton », rien d'autre.
    it('nomme le bouton qui retire un jour choisi', () => {
        const round = { id: 'r1', event_id: 'e1', round_number: 1, start_date: '', end_date: '', number_of_courts: 3, status: 'upcoming' as const, playing_dates: ['2026-12-17'] }
        render(<WizardStepCalendar event={null} round={round} configData={configData} onSave={vi.fn()} onPrevious={vi.fn()} />)
        expect(screen.getByRole('button', { name: /^Retirer le jeu\. 17 déc\./ })).toBeInTheDocument()
    })
})
