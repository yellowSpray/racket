import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { ReactNode } from 'react'
import { UserDiscover } from '../UserDiscover'
import type { DiscoverableEvent } from '@/types/visitor'

const decouverte = vi.hoisted(() => ({ events: [] as unknown[], loading: false, error: null as string | null, fetchDiscoverableEvents: vi.fn() }))
const mockCreateRequest = vi.fn()

vi.mock('@/contexts/HeaderSlotContext', () => ({
    useHeaderSlot: (content: ReactNode) => <div data-testid="ligne-titre">{content}</div>,
}))
vi.mock('@/contexts/EventContext', () => ({
    useEvent: () => ({ currentEvent: null, currentRound: null, events: [], loading: false }),
}))
vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ profile: { id: 'u1', club_id: 'c1', first_name: 'Test', last_name: 'User', role: 'user' as const } }),
}))
// Sans ce faux, chaque test partait sur le reseau et attendait le refus.
vi.mock('@/hooks/useClubConfig', () => ({ useClubConfig: () => ({ clubConfig: null, fetchClubConfig: vi.fn() }) }))
vi.mock('@/hooks/useDiscoverEvents', () => ({ useDiscoverEvents: () => decouverte }))
vi.mock('@/hooks/useVisitorRequests', () => ({ useVisitorRequests: () => ({ createRequest: mockCreateRequest }) }))
vi.mock('@/components/user/dashboard/EventInfoCard', () => ({ EventInfoCard: () => <div data-testid="mon-evenement" /> }))
vi.mock('@/components/user/VisitorRequestDialog', () => ({
    VisitorRequestDialog: ({ open, event }: { open: boolean; event: DiscoverableEvent | null }) =>
        open ? <div data-testid="visitor-request-dialog">{event?.event_name}</div> : null,
}))

const baseEvent: DiscoverableEvent = {
    id: 'e1',
    event_name: 'Tournoi Printemps',
    start_date: '2026-04-01',
    end_date: '2026-04-15',
    clubs: { club_name: 'Club Alpha', visitor_fee: 10, country: 'Belgique', region: 'Liège' },
    player_count: 12,
    my_request_status: null,
}
const autreEvent: DiscoverableEvent = {
    ...baseEvent, id: 'e2', event_name: 'Soiree Raquette',
    clubs: { club_name: 'Club Beta', visitor_fee: 0, country: 'France', region: 'Nord' },
}

function ouvrirAutres() {
    render(<UserDiscover />)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Autres événements' }))
}

describe('UserDiscover', () => {
    beforeEach(() => {
        Object.assign(decouverte, { events: [baseEvent], loading: false, error: null })
        decouverte.fetchDiscoverableEvents.mockClear()
        mockCreateRequest.mockClear()
    })

    it('s intitule Evenements', () => {
        render(<UserDiscover />)
        expect(screen.getByRole('heading', { level: 3, name: 'Événements' })).toBeInTheDocument()
    })

    /*
     * Deux vues et non une page, demande de Tim le 25 decembre. Mon evenement
     * d'abord : c'est le seul endroit ou un joueur peut se desinscrire.
     */
    it('s ouvre sur Mon evenement, sans les autres', () => {
        render(<UserDiscover />)
        expect(screen.getByRole('tab', { name: 'Mon événement' })).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByTestId('mon-evenement')).toBeInTheDocument()
        expect(screen.queryByText('Tournoi Printemps')).not.toBeInTheDocument()
    })

    it('bascule sur les autres evenements', () => {
        ouvrirAutres()
        expect(screen.queryByTestId('mon-evenement')).not.toBeInTheDocument()
        expect(screen.getByText('Tournoi Printemps')).toBeInTheDocument()
        expect(screen.getByText('Club Alpha, Liège')).toBeInTheDocument()
    })

    it('charge les autres evenements une fois, des l ouverture', () => {
        ouvrirAutres()
        expect(decouverte.fetchDiscoverableEvents).toHaveBeenCalledOnce()
    })

    it('montre les dates, les inscrits et le tarif', () => {
        ouvrirAutres()
        expect(screen.getByText('1 avr. au 15 avr.')).toBeInTheDocument()
        expect(screen.getByText('12 inscrits')).toBeInTheDocument()
        expect(screen.getByText('Frais visiteur : 10 €')).toBeInTheDocument()
    })

    it('accorde un seul inscrit et tait un tarif nul', () => {
        decouverte.events = [{ ...autreEvent, player_count: 1 }]
        ouvrirAutres()
        expect(screen.getByText('1 inscrit')).toBeInTheDocument()
        expect(screen.queryByText(/Frais visiteur/)).not.toBeInTheDocument()
    })

    it.each([
        ['pending', 'En attente', null],
        ['approved', 'Acceptée', null],
        ['rejected', 'Refusée', 'Relancer la demande'],
        ['cancelled', null, 'Demander à rejoindre'],
        [null, null, 'Demander à rejoindre'],
    ] as const)('demande %s : badge %s, bouton %s', (statut, badge, bouton) => {
        decouverte.events = [{ ...baseEvent, my_request_status: statut }]
        ouvrirAutres()
        for (const b of ['En attente', 'Acceptée', 'Refusée']) {
            if (b === badge) expect(screen.getByText(b)).toBeInTheDocument()
            else expect(screen.queryByText(b)).not.toBeInTheDocument()
        }
        for (const b of ['Demander à rejoindre', 'Relancer la demande']) {
            if (b === bouton) expect(screen.getByRole('button', { name: b })).toBeInTheDocument()
            else expect(screen.queryByRole('button', { name: b })).not.toBeInTheDocument()
        }
    })

    it('ouvre la demande sur l evenement choisi', () => {
        ouvrirAutres()
        fireEvent.click(screen.getByRole('button', { name: 'Demander à rejoindre' }))
        expect(screen.getByTestId('visitor-request-dialog')).toHaveTextContent('Tournoi Printemps')
    })

    it('filtre par le texte et se vide d un geste', () => {
        decouverte.events = [baseEvent, autreEvent]
        ouvrirAutres()
        const champ = screen.getByRole('searchbox', { name: 'Rechercher un événement ou un club' })
        fireEvent.change(champ, { target: { value: 'beta' } })
        expect(screen.queryByText('Tournoi Printemps')).not.toBeInTheDocument()
        expect(screen.getByText('Soiree Raquette')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }))
        expect(screen.getByText('Tournoi Printemps')).toBeInTheDocument()
    })

    it('filtre par pays et par region', () => {
        decouverte.events = [baseEvent, autreEvent]
        ouvrirAutres()
        const france = screen.getByRole('button', { name: 'France' })
        fireEvent.click(france)
        expect(france).toHaveAttribute('aria-pressed', 'true')
        expect(screen.queryByText('Tournoi Printemps')).not.toBeInTheDocument()
        fireEvent.click(france)
        fireEvent.click(screen.getByRole('button', { name: 'Liège' }))
        expect(screen.getByText('Tournoi Printemps')).toBeInTheDocument()
        expect(screen.queryByText('Soiree Raquette')).not.toBeInTheDocument()
    })

    // Une ligne qui glisse au doigt : c'est elle qui faisait deborder la page.
    it('tient les filtres sur une ligne qui defile', () => {
        ouvrirAutres()
        expect(screen.getByRole('group', { name: 'Filtrer par pays et région' })).toHaveClass('overflow-x-auto')
    })

    it('dit que rien ne correspond, et garde la recherche', () => {
        ouvrirAutres()
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } })
        expect(screen.getByText('Aucun événement ne correspond à la recherche')).toBeInTheDocument()
        expect(screen.getByRole('searchbox')).toBeInTheDocument()
    })

    it('retire la recherche quand il n y a rien a chercher', () => {
        decouverte.events = []
        ouvrirAutres()
        expect(screen.getByText('Aucun événement ouvert dans les autres clubs pour l\'instant')).toBeInTheDocument()
        expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    })

    it('n annonce pas une liste vide pendant le chargement', () => {
        Object.assign(decouverte, { events: [], loading: true })
        ouvrirAutres()
        expect(screen.queryByText(/Aucun événement/)).not.toBeInTheDocument()
    })

    // L'erreur etait avalee : la page affichait « Aucun evenement disponible ».
    it('dit l echec du chargement et propose de reessayer', () => {
        Object.assign(decouverte, { events: [], error: 'boom' })
        ouvrirAutres()
        expect(screen.queryByText(/Aucun événement/)).not.toBeInTheDocument()
        expect(screen.getByText('Les événements des autres clubs n\'ont pas pu être chargés')).toBeInTheDocument()
        decouverte.fetchDiscoverableEvents.mockClear()
        fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
        expect(decouverte.fetchDiscoverableEvents).toHaveBeenCalledOnce()
    })
})
