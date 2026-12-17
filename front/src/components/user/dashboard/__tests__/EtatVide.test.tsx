import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Clock01Icon } from 'hugeicons-react'
import { EtatVide } from '../EtatVide'

vi.mock('@/hooks/usePlayerHistory', () => ({
    usePlayerHistory: () => ({ history: [], loading: false, fetchHistory: vi.fn() }),
}))
vi.mock('@/components/admin/draws/DrawTable', () => ({ DrawTable: () => null }))

import { NextMatchCard } from '../NextMatchCard'
import { EvolutionCard } from '../EvolutionCard'
import { ScoreInputCard } from '../ScoreInputCard'
import { MyDrawCard } from '../MyDrawCard'

/*
 * L'etat vide des cartes du tableau de bord joueur. Chaque carte avait le sien :
 * texte en `text-xs` ou `text-sm`, pictogramme de 28 ou 32 px, ecart de 8 ou
 * 12 px, colle en haut de la carte. Demande de Tim le 17 decembre : centre
 * verticalement, a la meme taille partout.
 */
describe('EtatVide', () => {
    it('dit le message', () => {
        render(<EtatVide icone={Clock01Icon}>Aucun match prévu</EtatVide>)
        expect(screen.getByText('Aucun match prévu')).toBeInTheDocument()
    })

    it('se centre dans toute la hauteur de sa carte', () => {
        const { container } = render(<EtatVide icone={Clock01Icon}>Vide</EtatVide>)
        const boite = container.querySelector('[data-etat-vide]')!
        for (const c of ['flex', 'flex-col', 'flex-1', 'h-full', 'items-center', 'justify-center']) {
            expect(boite.className.split(' ')).toContain(c)
        }
        // Le `py-8` le collait en haut de la carte.
        expect(boite.className).not.toMatch(/py-8/)
    })

    it('pose un pictogramme de 28 px, decoratif', () => {
        const { container } = render(<EtatVide icone={Clock01Icon}>Vide</EtatVide>)
        const svg = container.querySelector('svg')!
        expect(svg).toHaveAttribute('width', '28')
        expect(svg).toHaveAttribute('aria-hidden', 'true')
    })

    /*
     * `text-gray-400` donnait 2.5 pour 1 sur le fond des cartes, sous les 4.5
     * demandes pour du texte : le gris de `--muted-foreground`, corrige a
     * `#6E6E6E` le 12 septembre, les passe.
     */
    it('ecrit en text-sm, dans le gris lisible du systeme', () => {
        render(<EtatVide icone={Clock01Icon}>Vide</EtatVide>)
        const texte = screen.getByText('Vide')
        expect(texte.className).toContain('text-sm')
        expect(texte.className).toContain('text-muted-foreground')
        expect(texte.className).not.toMatch(/gray-400/)
    })
})

describe('les cartes du tableau de bord joueur, vides', () => {
    function etats(container: HTMLElement) {
        return container.querySelectorAll('[data-etat-vide]')
    }

    it('Prochain match', () => {
        const { container } = render(<NextMatchCard nextMatch={null} myId="p1" totalMatches={0} />)
        expect(etats(container)).toHaveLength(1)
        expect(etats(container)[0]).toHaveTextContent('Aucun match prévu')
    })

    it('Évolution', () => {
        const { container } = render(<EvolutionCard profileId="p1" />)
        expect(etats(container)).toHaveLength(1)
        expect(etats(container)[0]).toHaveTextContent('Aucune série jouée pour l\'instant')
    })

    it('Mes matchs', () => {
        const { container } = render(<ScoreInputCard upcoming={[]} played={[]} myId="p1" />)
        expect(etats(container)).toHaveLength(1)
        expect(etats(container)[0]).toHaveTextContent('Aucun match programmé')
    })

    it('Mon tableau', () => {
        const { container } = render(<MyDrawCard myGroup={null} matches={[]} scoringRules={null as never} />)
        expect(etats(container)).toHaveLength(1)
        expect(etats(container)[0]).toHaveTextContent('Vous n\'êtes dans aucun tableau')
    })
})
