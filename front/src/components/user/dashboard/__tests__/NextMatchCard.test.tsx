import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { NextMatchCard } from '../NextMatchCard'
import type { Match } from '@/types/match'

const match = {
    id: 'm', group_id: 'g1', player1_id: 'p1', player2_id: 'p5',
    match_date: '2026-12-21', match_time: '19:00:00', court_number: 'Terrain 1', winner_id: null, score: null,
    player1: { id: 'p1', first_name: 'Tim', last_name: 'Beeckman' },
    player2: { id: 'p5', first_name: 'Renaud', last_name: 'Vandenplas' },
    group: { id: 'g1', group_name: 'Box 1', round_id: 'r' },
} as Match

/*
 * Prochain match, refaite le 18 decembre sur l'ecran « Ce soir » de la
 * maquette B : l'adversaire en entier, le jour et l'heure lisibles, Absent et
 * Present a la taille du pouce.
 */
describe('NextMatchCard', () => {
    it('dit l\'adversaire en entier, plus seulement son prenom', () => {
        render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} myName="Tim Beeckman" />)
        expect(screen.getByText('Renaud Vandenplas')).toBeInTheDocument()
    })

    it('situe le match dans la serie', () => {
        render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} />)
        expect(screen.getByText('Match 4 sur 5')).toBeInTheDocument()
    })

    it('ecrit le jour en toutes lettres et l\'heure en grand', () => {
        render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} />)
        expect(screen.getByText('Lundi 21 décembre')).toBeInTheDocument()
        const heure = screen.getByText('19:00')
        expect(heure.className).toMatch(/text-\[34px\]/)
    })

    it('donne le terrain et le box', () => {
        render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} />)
        expect(screen.getByText('Terrain 1')).toBeInTheDocument()
        expect(screen.getByText('Box 1')).toBeInTheDocument()
    })

    it('offre Absent et Present a la taille du pouce', () => {
        render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} />)
        for (const nom of [/absent/i, /présent/i]) {
            expect(screen.getByRole('button', { name: nom }).className).toContain('h-12')
        }
    })

    it('garde ses etats vides', () => {
        const { container, rerender } = render(<NextMatchCard nextMatch={null} myId="p1" totalMatches={0} />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Aucun match prévu')
        rerender(<NextMatchCard nextMatch={null} myId="p1" totalMatches={5} />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Tous les matchs sont joués')
    })

    it('n\'utilise pas de tiret cadratin', () => {
        const { container } = render(<NextMatchCard nextMatch={match} myId="p1" totalMatches={5} numero={4} />)
        expect(container.textContent).not.toContain('—')
    })
})
