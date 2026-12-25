import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { PlayerType } from '@/types/player'

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: toastError } }))

// Le chargement des evenements du joueur n'interesse pas ces tests.
const filtreSerie = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabaseClient', () => {
    const qb: Record<string, unknown> = {}
    qb.select = () => qb
    qb.eq = () => qb
    qb.is = (...a: unknown[]) => { filtreSerie(...a); return Promise.resolve({ data: [], error: null }) }
    return { supabase: { from: () => qb } }
})

// Le vrai calendrier se pilote mal dans jsdom : un bouton pose une date.
vi.mock('@/components/ui/multi-date-calendar', () => ({
    MultiDateCalendar: ({ onChange }: { onChange: (dates: string[]) => void }) => (
        <button type="button" onClick={() => onChange(['2026-11-20'])}>poser une absence</button>
    ),
}))

import { EditPlayers } from '../EditPlayers'

const joueur: PlayerType = {
    id: 'p1',
    first_name: 'Jean',
    last_name: 'Dupont',
    full_name: 'Jean Dupont',
    email: 'jean@test.be',
    phone: '0470000000',
    arrival: '',
    departure: '',
    unavailable: [],
    status: ['member', 'active'],
    payment_status: 'unpaid',
    payments: [],
    power_ranking: 3,
    box: '',
}

const enregistrerAvecAbsence = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }))
    fireEvent.click(screen.getByRole('button', { name: 'poser une absence' }))
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))
}

describe('EditPlayers, absences', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('transmet les dates saisies et ferme la fenetre', async () => {
        const onAbsencesChange = vi.fn().mockResolvedValue(undefined)
        const onOpenChange = vi.fn()

        render(
            <EditPlayers
                mode="edit"
                playerData={joueur}
                onSave={vi.fn().mockResolvedValue(undefined)}
                onAbsencesChange={onAbsencesChange}
                open={true}
                onOpenChange={onOpenChange}
            />
        )

        await enregistrerAvecAbsence()

        await waitFor(() => expect(onAbsencesChange).toHaveBeenCalledWith('p1', ['2026-11-20']))
        await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
        expect(toastError).not.toHaveBeenCalled()
    })

    it("signale l'echec et garde la fenetre ouverte", async () => {
        const onAbsencesChange = vi.fn().mockRejectedValue(new Error('refus RLS'))
        const onOpenChange = vi.fn()

        render(
            <EditPlayers
                mode="edit"
                playerData={joueur}
                onSave={vi.fn().mockResolvedValue(undefined)}
                onAbsencesChange={onAbsencesChange}
                open={true}
                onOpenChange={onOpenChange}
            />
        )

        await enregistrerAvecAbsence()

        await waitFor(() => expect(toastError).toHaveBeenCalledWith('refus RLS'))
        expect(onOpenChange).not.toHaveBeenCalledWith(false)
    })

    /*
     * Gabarit commun des dialogues, lib/dialogue : la piste de la grille se
     * retrecit sous son contenu et le dialogue ne depasse pas l'ecran.
     */
    // Une ligne par serie jouee : l'evenement s'affichait autant de fois.
    it('ne lit que les inscriptions a l evenement, pas celles de chaque serie', () => {
        render(
            <EditPlayers mode="edit" playerData={joueur} onSave={vi.fn()} open={true} onOpenChange={vi.fn()} />
        )
        expect(filtreSerie).toHaveBeenCalledWith('round_id', null)
    })

    it('borne le dialogue a la largeur et a la hauteur de l ecran', () => {
        render(<EditPlayers mode="edit" playerData={joueur} onSave={vi.fn()} open={true} onOpenChange={vi.fn()} />)
        expect(screen.getByRole('dialog')).toHaveClass('grid-cols-[minmax(0,1fr)]', 'max-h-[calc(100dvh-2rem)]', 'overflow-y-auto')
    })
})
