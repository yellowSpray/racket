import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { UserStatsCard } from '../UserStatsCard'

const stats = { total: 5, wins: 2, losses: 1, ratio: 67 }
const resultats = ['victoire', 'victoire', 'defaite', 'a-jouer', 'a-jouer'] as const

/*
 * La dalle Statistiques, refaite le 18 decembre sur le bas de la maquette A :
 * les matchs de la serie en barre (plein = joue, contour = a jouer), puis les
 * quatre chiffres. L'Elo vit dans sa propre dalle.
 */
describe('UserStatsCard', () => {
    it('dit la serie et combien de matchs sont joues', () => {
        render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} />)
        expect(screen.getByText('Série 4')).toBeInTheDocument()
        expect(screen.getByText('3 matchs joués sur 5')).toBeInTheDocument()
    })

    it('dessine un segment par match, dans l\'etat de son resultat', () => {
        const { container } = render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} />)
        const segments = [...container.querySelectorAll('[data-resultat]')].map(s => s.getAttribute('data-resultat'))
        expect(segments).toEqual(['victoire', 'victoire', 'defaite', 'a-jouer', 'a-jouer'])
    })

    it('donne les quatre chiffres', () => {
        render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} />)
        for (const [valeur, nom] of [['2', 'Victoires'], ['1', 'Défaites'], ['67 %', 'Ratio'], ['5', 'Matchs']]) {
            expect(screen.getByText(valeur)).toBeInTheDocument()
            expect(screen.getByText(nom)).toBeInTheDocument()
        }
    })

    it('accorde au singulier un seul match joue', () => {
        render(<UserStatsCard stats={{ total: 5, wins: 1, losses: 0, ratio: 100 }} serie={4} resultats={['victoire', 'a-jouer', 'a-jouer', 'a-jouer', 'a-jouer']} />)
        expect(screen.getByText('1 match joué sur 5')).toBeInTheDocument()
    })

    it('montre l\'etat vide commun sans match dans la serie', () => {
        const { container } = render(<UserStatsCard stats={{ total: 0, wins: 0, losses: 0, ratio: 0 }} serie={4} resultats={[]} />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Aucun match dans cette série')
    })

    const derniers = ['victoire', 'victoire', 'defaite', 'victoire'] as const

    it('montre les derniers matchs, victoires et defaites', () => {
        const { container } = render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} derniers={[...derniers]} />)
        expect(screen.getByText('Mes 4 derniers matchs')).toBeInTheDocument()
        expect(screen.getByText('3 victoires')).toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'Du plus ancien au dernier : victoire, victoire, défaite, victoire' })).toBeInTheDocument()
        expect([...container.querySelectorAll('[data-dernier]')].map(e => e.getAttribute('data-dernier'))).toEqual([...derniers])
    })

    it('accorde un seul match et une seule victoire', () => {
        render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} derniers={['victoire']} />)
        expect(screen.getByText('Mon dernier match')).toBeInTheDocument()
        expect(screen.getByText('1 victoire')).toBeInTheDocument()
    })

    it('n\'annonce pas de derniers matchs tant qu\'aucun n\'est joue', () => {
        render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} />)
        expect(screen.queryByText(/dernier/)).not.toBeInTheDocument()
    })

    it('garde les derniers matchs quand le joueur n\'est pas dans la serie affichee', () => {
        render(<UserStatsCard stats={{ total: 0, wins: 0, losses: 0, ratio: 0 }} serie={4} resultats={[]} derniers={[...derniers]} />)
        expect(screen.getByText('Aucun match dans cette série')).toBeInTheDocument()
        expect(screen.getByText('Mes 4 derniers matchs')).toBeInTheDocument()
    })

    it('n\'utilise pas de tiret cadratin', () => {
        const { container } = render(<UserStatsCard stats={stats} serie={4} resultats={[...resultats]} />)
        expect(container.textContent).not.toContain('—')
    })
})
