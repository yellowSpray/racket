import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EventsManager } from '../EventsManager'

const mockNavigate = vi.fn()
vi.mock('react-router', () => ({
    useNavigate: () => mockNavigate,
}))

const mockUseEvent = vi.fn()
vi.mock('@/contexts/EventContext', () => ({
    useEvent: () => mockUseEvent(),
}))

vi.mock('@/lib/supabaseClient', () => ({
    supabase: { from: vi.fn(() => ({ update: vi.fn(() => ({ eq: vi.fn() })), delete: vi.fn(() => ({ eq: vi.fn() })) })) },
}))

vi.mock('../EventCreateWizardDialog', () => ({
    EventCreateWizardDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="event-dialog" /> : null,
}))

const round = {
    id: 'r1', event_id: 'e1', round_number: 2,
    start_date: '2026-09-01', end_date: '2026-09-28',
    number_of_courts: 2, status: 'upcoming', player_count: 8,
}
const event = { id: 'e1', club_id: 'c1', event_name: 'Interclub', event_rounds: [round] }

function setup(events = [event], loading = false, recherche = '') {
    mockUseEvent.mockReturnValue({ events, loading, fetchEvents: vi.fn() })
    return render(<EventsManager recherche={recherche} />)
}

describe('EventsManager', () => {
    beforeEach(() => vi.clearAllMocks())

    it('navigue vers la page de la serie au clic sur une ligne', () => {
        setup()
        fireEvent.click(screen.getByText('Série 2'))
        expect(mockNavigate).toHaveBeenCalledWith('/admin/settings/events/e1/rounds/r1')
    })

    it('navigue vers la creation de serie au clic sur le bouton dedie', () => {
        setup()
        fireEvent.click(screen.getByText(/Créer la Série 3/))
        expect(mockNavigate).toHaveBeenCalledWith('/admin/settings/events/e1/rounds/new')
    })

    it('n\'ouvre plus de dialog pour la configuration de serie', () => {
        setup()
        fireEvent.click(screen.getByText('Série 2'))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('ouvre toujours le dialog evenement au clic sur le nom de l\'evenement', () => {
        setup()
        expect(screen.queryByTestId('event-dialog')).not.toBeInTheDocument()
        fireEvent.click(screen.getByText('Interclub'))
        expect(screen.getByTestId('event-dialog')).toBeInTheDocument()
        expect(mockNavigate).not.toHaveBeenCalled()
    })

    it('affiche l\'etat vide quand aucun evenement n\'existe', () => {
        setup([])
        expect(screen.getByText('Aucun événement')).toBeInTheDocument()
    })

    describe('recherche', () => {
        const mixed = { id: 'e2', club_id: 'c1', event_name: 'Mixed Été', event_rounds: [] }

        it('ne garde que les evenements dont le nom correspond', () => {
            setup([event, mixed], false, 'ete')
            expect(screen.getByText('Mixed Été')).toBeInTheDocument()
            expect(screen.queryByText('Interclub')).not.toBeInTheDocument()
        })

        it('le dit quand aucun evenement ne correspond, sans pretendre qu\'il n\'y en a aucun', () => {
            setup([event], false, 'zorro')
            expect(screen.getByText(/Aucun événement ne correspond à « zorro »/)).toBeInTheDocument()
            expect(screen.queryByText('Aucun événement')).not.toBeInTheDocument()
        })
    })

    /*
     * La carte d'un evenement fait 1009 px a 1280 et 343 sur un telephone, et
     * la barre laterale lui retire 207 px a partir de 1024 sans qu'aucune
     * media query le voie. Ses lignes se mettent donc en page d'apres la
     * largeur de la carte, conteneur nomme `evenement`.
     */
    describe('a toutes les largeurs', () => {
        it('fait de chaque carte d evenement un conteneur nomme', () => {
            const { container } = setup()
            expect(container.querySelector('[data-evenement]')).toHaveClass('@container/evenement')
        })

        /*
         * Le nom recevait un dixieme de la ligne : « Bo… » a 768 px et
         * « Boxes mixt… » meme a 1440. Il prend maintenant ce que le lien et
         * l'interrupteur laissent, et l'infobulle le donne en entier.
         */
        it('laisse au nom de l evenement la place que le reste lui laisse', () => {
            setup()
            const bouton = screen.getByRole('button', { name: /Interclub/ })
            expect(bouton).toHaveClass('min-w-0')
            expect(bouton).toHaveAttribute('title', "Paramètres de Interclub")
            expect(screen.getByText('Interclub')).toHaveClass('truncate')
        })

        /*
         * En dessous du seuil, une serie se lit sur trois lignes : le numero et
         * son etat avec la suppression, la frise sur toute la largeur, puis les
         * horaires, les terrains et les joueurs. Au-dessus, une seule ligne.
         */
        it('passe la ligne d une serie sur trois lignes sous le seuil, sur une au-dessus', () => {
            const { container } = setup()
            const ligne = container.querySelector('[data-ligne-serie]')
            expect(ligne).toHaveClass('flex-wrap')
            expect(ligne).toHaveClass('@min-[52rem]/evenement:flex-nowrap')
            expect(container.querySelector('[data-frise]')).toHaveClass('basis-full')
        })

        it('garde le libelle Terrains, Joueurs et les horaires dans la ligne', () => {
            setup()
            expect(screen.getByText('Terrains')).toBeInTheDocument()
            expect(screen.getByText('Joueurs')).toBeInTheDocument()
        })
    })
})
