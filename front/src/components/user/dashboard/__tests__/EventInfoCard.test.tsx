import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { Event, EventRound } from '@/types/event'
import type { ClubConfig } from '@/types/settings'

const inscription = vi.hoisted(() => ({ isRegistered: true, joueLaSerie: true, loading: false, register: vi.fn(), unregister: vi.fn() }))
const appel = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/useEventRegistration', () => ({
    useEventRegistration: (...a: unknown[]) => { appel(...a); return inscription },
}))
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }))
vi.mock('sonner', () => ({ toast }))

import { EventInfoCard } from '../EventInfoCard'

const serie = (o: Partial<EventRound> = {}): EventRound => ({
    id: 's4', event_id: 'e1', round_number: 4, start_date: '2026-11-30', end_date: '2027-01-18',
    number_of_courts: 3, status: 'active', ...o,
})
const evenement = (o: Partial<Event> = {}): Event => ({ id: 'e1', club_id: 'c1', event_name: 'Mixed', event_rounds: [serie()], ...o })
const club = { club_name: 'Castle Club', logo_url: null } as unknown as ClubConfig

const monter = (o: Partial<Parameters<typeof EventInfoCard>[0]> = {}) =>
    render(<EventInfoCard event={evenement()} autre={null} clubConfig={club} profileId="moi" {...o} />)

describe('EventInfoCard', () => {
    beforeEach(() => {
        Object.assign(inscription, { isRegistered: true, joueLaSerie: true, loading: false })
        inscription.register.mockReset().mockResolvedValue(true)
        inscription.unregister.mockReset().mockResolvedValue(true)
        toast.error.mockClear(); appel.mockClear()
    })

    it('montre l evenement, le club, la serie et ses dates', () => {
        monter()
        expect(screen.getByText('Mixed')).toBeInTheDocument()
        expect(screen.getByText('Castle Club')).toBeInTheDocument()
        expect(screen.getByText('Série 4')).toBeInTheDocument()
        expect(screen.getByText('30 nov. au 18 janv.')).toBeInTheDocument()
    })

    it('demande l inscription a l evenement, et sa serie en cours', () => {
        monter()
        expect(appel).toHaveBeenCalledWith('e1', 's4', 'moi')
    })

    it('dit inscrit et propose de se desinscrire', () => {
        monter()
        expect(screen.getByText('Inscrit')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Se désinscrire' }))
        expect(inscription.unregister).toHaveBeenCalledOnce()
    })

    it('propose de s inscrire sinon', () => {
        inscription.isRegistered = false
        monter()
        expect(screen.queryByText('Inscrit')).not.toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: "S'inscrire" }))
        expect(inscription.register).toHaveBeenCalledOnce()
    })

    it('previent quand la base refuse', async () => {
        inscription.unregister.mockResolvedValue(false)
        monter()
        fireEvent.click(screen.getByRole('button', { name: 'Se désinscrire' }))
        await waitFor(() => expect(toast.error).toHaveBeenCalledOnce())
    })

    // Tant que la base n'a pas repondu, on ne sait pas quel geste proposer.
    it('ne propose aucun geste pendant le chargement', () => {
        inscription.loading = true
        monter()
        for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled()
    })

    const s5 = serie({ id: 's5', round_number: 5, start_date: '2027-01-25', end_date: '2027-03-15', status: 'upcoming' })

    // L'evenement ne s'arrete pas entre deux series : on peut toujours le quitter.
    it('garde le bouton entre deux series', () => {
        monter({ event: evenement({ event_rounds: [serie({ status: 'completed' })] }) })
        expect(screen.getByText('Inscrit')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Se désinscrire' })).toBeInTheDocument()
    })

    it('montre la serie suivante des qu elle existe', () => {
        monter({ event: evenement({ event_rounds: [serie(), s5] }) })
        expect(screen.getByText('Série 5')).toBeInTheDocument()
        expect(screen.getByText('25 janv. au 15 mars')).toBeInTheDocument()
    })

    it('dit a un joueur parti qu il finit sa serie', () => {
        inscription.isRegistered = false
        monter()
        expect(screen.getByText('Désinscrit')).toBeInTheDocument()
        expect(screen.getByText('Les matchs de la série 4 restent à jouer, la suivante se fera sans vous.')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: "S'inscrire" })).toBeInTheDocument()
    })

    it('dit a un nouvel inscrit que ses matchs commencent a la serie suivante', () => {
        inscription.joueLaSerie = false
        monter()
        expect(screen.getByText('La série 4 est déjà lancée, vos matchs commencent à la suivante.')).toBeInTheDocument()
    })

    it('n ajoute pas de phrase quand tout est simple, ni entre deux series', () => {
        const { unmount } = monter()
        expect(document.querySelector('[data-suite]')).toBeNull()
        unmount()
        inscription.joueLaSerie = false
        monter({ event: evenement({ event_rounds: [serie({ status: 'completed' })] }) })
        expect(document.querySelector('[data-suite]')).toBeNull()
    })

    it('montre un autre evenement du club dans sa carte, et rien sans lui', () => {
        const { rerender } = monter()
        expect(screen.queryByText('Autre événement du club')).not.toBeInTheDocument()
        rerender(<EventInfoCard event={evenement()} clubConfig={club} profileId="moi"
            autre={{ event: evenement({ id: 'e2', event_name: 'Vétérans' }), round: { ...s5, id: 'v1', round_number: 1 } }} />)
        expect(screen.getByText('Autre événement du club')).toBeInTheDocument()
        expect(screen.getByText('Vétérans')).toBeInTheDocument()
        expect(screen.getByText('25 janv. au 15 mars')).toBeInTheDocument()
    })

    it('le dit quand le club n a aucun evenement', () => {
        monter({ event: null })
        expect(screen.getByText('Aucun événement dans le club pour l\'instant')).toBeInTheDocument()
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
})
