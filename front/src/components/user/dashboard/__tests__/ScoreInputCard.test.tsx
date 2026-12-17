import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ScoreInputCard } from '../ScoreInputCard'
import type { Match } from '@/types/match'

function m(id: string, date: string, adversaire: [string, string], gagnant: string | null, terrain = 'Terrain 1'): Match {
    return {
        id, group_id: 'g1', player1_id: 'p1', player2_id: `x${id}`, match_date: date, match_time: '19:00:00', court_number: terrain,
        winner_id: gagnant, score: gagnant ? (gagnant === 'p1' ? '3-1' : '1-3') : null,
        player1: { id: 'p1', first_name: 'Tim', last_name: 'Beeckman' },
        player2: { id: `x${id}`, first_name: adversaire[0], last_name: adversaire[1] },
        group: { id: 'g1', group_name: 'Box 1', round_id: 'r' },
    } as Match
}

const joues = [m('a', '2026-11-30', ['Cyrille', 'Broeckmans'], 'xa'), m('b', '2026-12-07', ['Laurent', 'Vanzeune'], 'p1')]
const aVenir = [m('c', '2026-12-21', ['Nicolas', 'Debusschere'], null, 'Terrain 3')]

/*
 * Mes matchs, rendue lisible sur telephone le 18 decembre. La saisie du
 * score ne change pas : seule la lecture a bouge.
 */
describe('ScoreInputCard', () => {
    it('ecrit les adversaires en entier, sans les couper', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        const nom = screen.getByText('Nicolas Debusschere')
        expect(nom.className).not.toContain('truncate')
    })

    it('ne defile plus dans sa propre boite : la liste prend sa hauteur', () => {
        const { container } = render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        expect(container.querySelector('[data-slot="scroll-area"]')).toBeNull()
    })

    it('range les matchs par date', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        const noms = screen.getAllByText(/Broeckmans|Vanzeune|Debusschere/).map(e => e.textContent)
        expect(noms).toEqual(['Cyrille Broeckmans', 'Laurent Vanzeune', 'Nicolas Debusschere'])
    })

    it('donne le terrain de chaque match', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        expect(screen.getByText('Terrain 3')).toBeInTheDocument()
    })

    // Le box est le meme pour tous les matchs de la liste : le repeter ne dit rien.
    it('ne repete plus le box sur chaque ligne', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        expect(screen.queryByText('Box 1')).not.toBeInTheDocument()
    })

    it('garde la saisie : le crayon ouvre un choix de score sur les matchs sans vainqueur', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" onSubmitScore={vi.fn()} />)
        fireEvent.click(screen.getByRole('button', { name: /saisir/i }))
        expect(screen.getAllByRole('combobox')).toHaveLength(1)
    })

    it('donne au choix du score la taille du doigt', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" onSubmitScore={vi.fn()} />)
        fireEvent.click(screen.getByRole('button', { name: /saisir/i }))
        expect(screen.getByRole('combobox').className).toContain('h-9')
    })

    /*
     * Le score porte la couleur du resultat, comme dans le tableau du box : le
     * mot Victoire ou Defaite ne se lit plus qu'au lecteur d'ecran. Le badge
     * prenait 70 px et cassait les noms au milieu du mot a 320.
     */
    it('dit le resultat par la couleur du score, le mot reste lu', () => {
        render(<ScoreInputCard upcoming={aVenir} played={joues} myId="p1" />)
        const victoire = screen.getByText('3-1').closest('[data-resultat]')!
        expect(victoire).toHaveAttribute('data-resultat', 'victoire')
        expect(victoire.className).toContain('bg-[#CDEFDD]')
        expect(screen.getByText('Victoire').className).toContain('sr-only')
        const defaite = screen.getByText('1-3').closest('[data-resultat]')!
        expect(defaite).toHaveAttribute('data-resultat', 'defaite')
        expect(screen.getByText('Défaite').className).toContain('sr-only')
    })

    it('garde son etat vide', () => {
        const { container } = render(<ScoreInputCard upcoming={[]} played={[]} myId="p1" />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Aucun match programmé')
    })
})
