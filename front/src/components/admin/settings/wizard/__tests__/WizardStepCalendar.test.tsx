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
})
