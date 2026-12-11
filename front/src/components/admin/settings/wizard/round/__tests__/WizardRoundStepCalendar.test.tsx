import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { WizardRoundStepCalendar } from '../WizardRoundStepCalendar'
import type { Event } from '@/types/event'

vi.mock('@/lib/supabaseClient', () => ({ supabase: { from: vi.fn() } }))

const event: Event = { id: 'e1', club_id: 'c1', event_name: 'Interclub', calendar_type: 'day_selection', event_rounds: [] }
const configData = { startTime: '19:00', endTime: '23:00', courts: 3, matchDuration: 30 }

function setup() {
    return render(
        <WizardRoundStepCalendar event={event} round={null} nextRoundNumber={1} configData={configData} onSave={vi.fn()} />
    )
}

describe('WizardRoundStepCalendar', () => {
    it('affiche le calendrier des jours de match', () => {
        setup()
        expect(screen.getByText('Jours des matchs')).toBeInTheDocument()
        expect(screen.getByText('Aucun jour sélectionné')).toBeInTheDocument()
    })

    /*
     * Cote a cote, le calendrier recevait 160 px a 375 : les jours de la
     * semaine se chevauchaient, « Lun » dans 15 px. Sous 32rem, le calendrier
     * puis les jours choisis et la date limite s'empilent.
     */
    it('empile le calendrier et les jours choisis sous 32rem', () => {
        const { container } = setup()
        const bloc = container.querySelector('[data-calendrier]')
        expect(bloc).toHaveClass('@container/calendrier')
        expect(bloc?.firstElementChild).toHaveClass('grid-cols-1', '@min-[32rem]/calendrier:grid-cols-2')
    })
})
