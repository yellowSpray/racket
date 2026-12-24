import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MyDrawCard } from '../MyDrawCard'
import type { Group } from '@/types/draw'
import type { Match } from '@/types/match'

vi.mock('@/components/admin/draws/DrawTable', () => ({
    DrawTable: ({ group, afficherTelephone, telephoneEnLien }: { group: Group; afficherTelephone?: boolean; telephoneEnLien?: boolean }) => (
        <div data-testid="tableau-complet" data-telephone={!!afficherTelephone} data-lien={!!telephoneEnLien}>{group.group_name}</div>
    ),
}))

const joueurs = [['p1', 'Tim', 'Beeckman'], ['p2', 'Cyrille', 'Broeckmans'], ['p3', 'Laurent', 'Vanzeune']]
    .map(([id, first_name, last_name]) => ({ id, first_name, last_name, phone: '', power_ranking: 500 }))
const groupe = { id: 'g1', round_id: 'r', group_name: 'Box 1', max_players: 6, created_at: '', players: joueurs } as unknown as Group

function m(id: string, a: string, b: string, gagnant: string | null): Match {
    return { id, group_id: 'g1', player1_id: a, player2_id: b, match_date: '2026-12-01', match_time: '19:00', court_number: null,
        winner_id: gagnant, score: gagnant ? (gagnant === a ? '3-0' : '0-3') : null } as Match
}
// Cyrille bat tout le monde, Tim bat Laurent.
const matchs = [m('a', 'p2', 'p1', 'p2'), m('b', 'p2', 'p3', 'p2'), m('c', 'p1', 'p3', 'p1')]

/*
 * La dalle Mon tableau, refaite le 18 decembre a la demande de Tim : le classement
 * du box et le tableau complet, visibles en meme temps.
 */
describe('MyDrawCard', () => {
    it('classe le box par points, du premier au dernier', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        const lignes = within(screen.getByRole('list', { name: /classement/i })).getAllByRole('listitem')
        expect(lignes.map(l => l.textContent)).toEqual([
            expect.stringMatching(/^1Cyrille Broeckmans\d+ pts$/),
            expect.stringMatching(/^2Tim Beeckman\d+ pts$/),
            expect.stringMatching(/^3Laurent Vanzeune\d+ pts$/),
        ])
    })

    it('distingue la ligne du joueur, en gris et en gras, pas en vert', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        const moi = screen.getByText('Tim Beeckman').closest('li')!
        expect(moi).toHaveAttribute('aria-current', 'true')
        expect(moi.className).toContain('bg-muted')
        expect(moi.className).toContain('font-semibold')
        expect(moi.className).not.toMatch(/primary/)
    })

    it('montre aussi le tableau complet du box, sans bouton a ouvrir', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        expect(screen.getByTestId('tableau-complet')).toHaveTextContent('Box 1')
        expect(screen.queryByRole('button', { name: /tableau/i })).not.toBeInTheDocument()
    })

    it('montre les numeros de son box, prets a etre appeles', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        expect(screen.getByTestId('tableau-complet')).toHaveAttribute('data-telephone', 'true')
        expect(screen.getByTestId('tableau-complet')).toHaveAttribute('data-lien', 'true')
    })

    // Le tableau garde sa largeur et defile au doigt dans sa boite, la page non.
    it('laisse le tableau complet glisser en largeur dans sa boite', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        expect(screen.getByTestId('tableau-complet').parentElement!.className).toContain('overflow-x-auto')
    })

    /*
     * Tim, le 25 decembre : sur telephone le classement et le tableau sont
     * separes, le tableau sort de la tuile et gagne ses marges. A partir de
     * 1024 px, la tuile les garde ensemble.
     */
    it('sort le tableau de la tuile du classement sur telephone', () => {
        const { container } = render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        const tuile = container.querySelector('[data-slot=card]')!
        expect(tuile).toContainElement(screen.getByRole('list', { name: /classement/i }))
        expect(tuile).not.toContainElement(screen.getByTestId('tableau-complet'))
    })

    it('garde une seule tuile sur grand ecran', () => {
        const { container } = render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        const ensemble = container.firstElementChild!
        for (const c of ['lg:border', 'lg:bg-card', 'lg:rounded-xl']) expect(ensemble.className).toContain(c)
        expect(container.querySelector('[data-slot=card]')!.className).toContain('lg:border-0')
    })

    it('intitule la tuile Classement quand le tableau n\'y est plus', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        expect(screen.getByText('Classement').className).toContain('lg:hidden')
        expect(screen.getByText('Mon tableau').className).toMatch(/hidden.*lg:inline/)
    })

    it('ne compte que les matchs de son box', () => {
        const autre = { ...m('z', 'p1', 'p2', 'p1'), group_id: 'g2' }
        render(<MyDrawCard myGroup={groupe} matches={[...matchs, autre]} myId="p1" />)
        const lignes = within(screen.getByRole('list', { name: /classement/i })).getAllByRole('listitem')
        expect(lignes[0]).toHaveTextContent('Cyrille Broeckmans')
    })

    it('montre l\'etat vide commun hors de tout box', () => {
        const { container } = render(<MyDrawCard myGroup={null} matches={[]} myId="p1" />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Vous n\'êtes dans aucun tableau')
    })

    it('garde son nom, Mon tableau, et dit le nom du box', () => {
        render(<MyDrawCard myGroup={groupe} matches={matchs} myId="p1" />)
        expect(screen.getByText('Mon tableau')).toBeInTheDocument()
        expect(screen.getAllByText('Box 1').length).toBeGreaterThan(0)
    })
})
