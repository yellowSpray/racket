import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactNode } from 'react'
import { UserDraws } from '../UserDraws'
import { CONTENEUR_DES_TABLEAUX, GRILLE_DES_TABLEAUX } from '@/lib/grilleDesTableaux'
import { BARRE_MASQUEE_TELEPHONE } from '@/lib/scrollArea'

vi.mock('@/contexts/HeaderSlotContext', () => ({
    useHeaderSlot: (content: ReactNode) => content,
}))

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ profile: { id: 'p1', club_id: 'c1' } }),
}))

/*
 * Deux evenements, et dans le premier une serie 3 active alors que le fil
 * d'Ariane a choisi la serie 2 : la page doit montrer celle du fil.
 */
const r2 = { id: 'r2', event_id: 'e1', round_number: 2, status: 'completed' }
const r3 = { id: 'r3', event_id: 'e1', round_number: 3, status: 'active' }
const evenements = [
    { id: 'e1', event_name: 'Mixed', event_rounds: [r2, r3] },
    { id: 'e2', event_name: 'Test', event_rounds: [{ id: 'r9', event_id: 'e2', round_number: 1, status: 'active' }] },
]
const fil = { evenement: evenements[0] as unknown, serie: r2 as unknown }
vi.mock('@/contexts/EventContext', () => ({
    useEvent: () => ({ currentEvent: fil.evenement, currentRound: fil.serie, events: fil.evenement ? evenements : [] }),
}))

const chargement = { groupes: false }
const fetchGroupsByRound = vi.fn()
const fetchMatchesByRound = vi.fn()
vi.mock('@/hooks/useGroups', () => ({
    useGroups: () => ({
        groups: [{ id: 'g1', round_id: 'r2', group_name: 'Box 1', max_players: 6, created_at: '2026-01-01', players: [] }],
        loading: chargement.groupes,
        fetchGroupsByRound,
    }),
}))
vi.mock('@/hooks/useMatches', () => ({
    useMatches: () => ({ matches: [], loading: false, fetchMatchesByRound }),
}))

const useEffectiveRules = vi.fn(() => ({ scoring: { score_points: [] } }))
vi.mock('@/hooks/useEffectiveRules', () => ({
    useEffectiveRules: (...a: unknown[]) => useEffectiveRules(...(a as [])),
}))

const fetchClubConfig = vi.fn()
vi.mock('@/hooks/useClubConfig', () => ({
    useClubConfig: () => ({ clubConfig: { club_name: 'Castle Club' }, fetchClubConfig }),
}))

vi.mock('@/components/admin/draws/DrawTable', () => ({
    DrawTable: ({ group, afficherTelephone, telephoneEnLien }: { group: { group_name: string }; afficherTelephone?: boolean; telephoneEnLien?: boolean }) => (
        <div data-testid="tableau" data-telephone={!!afficherTelephone} data-lien={!!telephoneEnLien}>{group.group_name}</div>
    ),
}))

describe('UserDraws', () => {
    beforeEach(() => {
        fil.evenement = evenements[0]
        fil.serie = r2
        chargement.groupes = false
        fetchGroupsByRound.mockClear()
        fetchMatchesByRound.mockClear()
        useEffectiveRules.mockClear()
        fetchClubConfig.mockClear()
    })

    /*
     * Le fil d'Ariane du header choisit l'evenement et la serie, sur toutes
     * les pages. Le second selecteur pose sur la ligne du titre en faisait un
     * doublon, et un doublon qui ne lui obeissait pas.
     */
    it('n\'offre plus de choix d\'evenement sur la page', () => {
        render(<UserDraws />)
        expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
        expect(screen.queryByText('Choisir un événement')).not.toBeInTheDocument()
    })

    it('montre la serie choisie dans le fil d\'Ariane, pas la serie active', () => {
        render(<UserDraws />)
        expect(fetchGroupsByRound).toHaveBeenCalledWith('r2')
        expect(fetchMatchesByRound).toHaveBeenCalledWith('r2')
        expect(fetchGroupsByRound).not.toHaveBeenCalledWith('r3')
    })

    it('suit le fil d\'Ariane quand il change de serie', () => {
        const { rerender } = render(<UserDraws />)
        fil.serie = r3
        rerender(<UserDraws />)
        expect(fetchGroupsByRound).toHaveBeenLastCalledWith('r3')
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Mixed - Série 3')
    })

    it('applique le bareme de l\'evenement du fil d\'Ariane', () => {
        render(<UserDraws />)
        expect(useEffectiveRules).toHaveBeenCalledWith('e1', 'c1')
    })

    /*
     * Le titre dit l'evenement et la serie du fil d'Ariane, comme cote admin.
     * Le nom du club n'est plus le titre : le premier segment du fil le porte,
     * et la page n'interroge plus la configuration du club pour lui.
     */
    it('s\'intitule par l\'evenement et la serie, sans le nom du club', () => {
        render(<UserDraws />)
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Mixed - Série 2')
        expect(screen.queryByText('Castle Club')).not.toBeInTheDocument()
        expect(fetchClubConfig).not.toHaveBeenCalled()
    })

    it('affiche les tableaux de la serie', () => {
        render(<UserDraws />)
        expect(screen.getByTestId('tableau')).toHaveTextContent('Box 1')
    })

    /*
     * La meme grille que l'admin, par paliers sur la largeur de la colonne.
     * Le joueur avait garde une, deux puis trois colonnes selon l'ecran.
     */
    it('range les tableaux dans la grille de l\'admin', () => {
        render(<UserDraws />)
        const grille = screen.getByTestId('tableau').parentElement!
        expect(grille.className).toBe(GRILLE_DES_TABLEAUX)
        expect(grille.parentElement!.className).toBe(CONTENEUR_DES_TABLEAUX)
        expect(grille.className).not.toMatch(/(^| )(lg|xl):grid-cols/)
    })

    // On defile au doigt : la barre et sa reserve rendent 12 px aux tableaux.
    it('masque la barre de defilement sur telephone, comme l\'admin', () => {
        const { container } = render(<UserDraws />)
        const zone = container.querySelector('[data-slot="scroll-area"]')!
        for (const c of BARRE_MASQUEE_TELEPHONE.split(' ')) expect(zone.className).toContain(c)
    })

    it('dit quand il n\'y a aucun evenement', () => {
        fil.evenement = null
        fil.serie = null
        render(<UserDraws />)
        expect(screen.getByText('Aucun événement en cours')).toBeInTheDocument()
    })

    it('n\'utilise pas de tiret cadratin', () => {
        const { container } = render(<UserDraws />)
        expect(container.textContent).not.toContain('—')
    })

    // Connecte, un joueur doit pouvoir joindre ses adversaires.
    it('montre les numeros, prets a etre appeles', () => {
        render(<UserDraws />)
        const tableau = screen.getByTestId('tableau')
        expect(tableau).toHaveAttribute('data-telephone', 'true')
        expect(tableau).toHaveAttribute('data-lien', 'true')
    })

    it('charge avec un spinner seul, a la place des tableaux', () => {
        chargement.groupes = true
        render(<UserDraws />)

        expect(screen.getByRole('status', { name: 'Chargement' })).toBeInTheDocument()
        expect(screen.queryByText(/Chargement/)).not.toBeInTheDocument()
        expect(screen.queryByTestId('tableau')).not.toBeInTheDocument()
    })
})
