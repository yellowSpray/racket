import { render, screen, within } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { RecordsCard } from '../RecordsCard'
import type { Records } from '@/lib/recordsDuJoueur'

const records: Records = {
    plusBattu: { nom: 'Bob Exemple', victoires: 5, defaites: 1 },
    beteNoire: { nom: 'Cyrille Demo', victoires: 1, defaites: 4 },
    plusLongueSuite: { victoires: 5, series: [3, 4] },
    plusBelleVictoire: { nom: 'Ann Test', elo: 940 },
}
const vides: Records = { plusBattu: null, beteNoire: null, plusLongueSuite: null, plusBelleVictoire: null }
const lignes = () => within(screen.getByRole('list', { name: 'Mes records' })).getAllByRole('listitem').map(l => l.textContent)

/* La dalle Mes records, sortie de Statistiques a la demande de Tim, le 25 decembre. */
describe('RecordsCard', () => {
    it('dit les quatre records', () => {
        render(<RecordsCard records={records} />)
        expect(lignes()).toEqual([
            'Le plus battuBob Exemple5-16 matchs',
            'Bête noireCyrille Demo1-45 matchs',
            'Plus longue suiteSéries 3 et 45victoires',
            'Plus belle victoireAnn Test940son Elo',
        ])
        expect(screen.getByText('Toutes séries')).toBeInTheDocument()
    })

    it('n ecrit que les records qui existent', () => {
        render(<RecordsCard records={{ ...vides, beteNoire: { nom: 'Cyrille Demo', victoires: 0, defaites: 1 } }} />)
        expect(lignes()).toEqual(['Bête noireCyrille Demo0-11 match'])
    })

    it.each([[[4], 1, 'Série 4', 'victoire'], [[2, 3, 4], 9, 'Séries 2 à 4', 'victoires']])(
        'nomme les series %j de la suite', (series, victoires, nom, unite) => {
            render(<RecordsCard records={{ ...vides, plusLongueSuite: { victoires, series } }} />)
            expect(lignes()).toEqual([`Plus longue suite${nom}${victoires}${unite}`])
        })

    it('montre l etat vide commun sans aucun match joue', () => {
        const { container } = render(<RecordsCard records={vides} />)
        expect(container.querySelector('[data-etat-vide]')).toHaveTextContent('Aucun match joué pour l\'instant')
    })

    it('ne dit pas vide pendant le chargement', () => {
        const { container } = render(<RecordsCard records={vides} loading />)
        expect(container.querySelector('[data-etat-vide]')).toBeNull()
    })
})
