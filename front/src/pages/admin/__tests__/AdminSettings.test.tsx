import { render, screen, fireEvent, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactNode } from 'react'
import { AdminSettings } from '../AdminSettings'

/*
 * Le slot gauche est rendu en tete de la colonne de contenu, c'est la ligne du
 * titre. Le slot des actions est dans le header. Chacun est enveloppe dans un
 * temoin pour qu'un test puisse dire ou un controle a atterri.
 */
vi.mock('@/contexts/HeaderSlotContext', () => ({
    useHeaderSlot: (content: ReactNode) => <div data-testid="ligne-titre">{content}</div>,
    useHeaderActions: (content: ReactNode) => <div data-testid="header-actions">{content}</div>,
}))

const recherche = { valeur: '' }
vi.mock('@/contexts/RechercheContext', () => ({
    useRechercheDeLaPage: () => recherche.valeur,
}))

const eventsProps = vi.fn()
vi.mock('@/components/admin/settings/EventsManager', () => ({
    EventsManager: (props: { recherche?: string }) => { eventsProps(props); return <div data-testid="events" /> },
}))
vi.mock('@/components/admin/settings/SettingsManager', () => ({ SettingsManager: () => null }))

const usersProps = vi.fn()
vi.mock('@/components/admin/settings/UsersManager', () => ({
    UsersManager: (props: { globalFilter?: string }) => { usersProps(props); return <div data-testid="users" /> },
}))

describe('AdminSettings', () => {
    beforeEach(() => {
        eventsProps.mockClear()
        usersProps.mockClear()
        recherche.valeur = ''
    })

    it('filtre les evenements avec la recherche du header', () => {
        recherche.valeur = 'mixed'
        render(<AdminSettings />)
        expect(eventsProps).toHaveBeenLastCalledWith(expect.objectContaining({ recherche: 'mixed' }))
    })

    /*
     * Les utilisateurs avaient leur propre champ, pose dans la ligne de titre :
     * deux recherches a l'ecran, dont une seule agissait. Le header s'en charge.
     */
    it('filtre les utilisateurs avec la recherche du header, sans second champ', () => {
        recherche.valeur = 'dupont'
        render(<AdminSettings />)
        fireEvent.mouseDown(screen.getByRole('tab', { name: 'Utilisateurs' }))
        expect(usersProps).toHaveBeenLastCalledWith(expect.objectContaining({ globalFilter: 'dupont' }))
        expect(screen.queryByPlaceholderText(/Rechercher par nom ou email/)).not.toBeInTheDocument()
    })

    /*
     * Les onglets et l'ajout de membre vivaient dans le header, seul ecran dans
     * ce cas. Sous 640 px ils portaient le header a 584 px pour 375, et
     * au-dessus ils ecrasaient le fil d'Ariane jusqu'a « C… > Boxe… > S ». Le
     * header porte ce qui vaut pour toute l'application, la ligne du titre ce
     * qui vaut pour la page.
     */
    it('pose les onglets sur la ligne du titre, pas dans le header', () => {
        render(<AdminSettings />)
        const ligne = screen.getByTestId('ligne-titre')
        expect(within(ligne).getByRole('tablist')).toBeInTheDocument()
        expect(within(ligne).getByRole('tab', { name: 'Utilisateurs' })).toBeInTheDocument()
        expect(screen.queryByTestId('header-actions')).not.toBeInTheDocument()
    })

    it("pose l'ajout de membre sur la ligne du titre, sous l'onglet Utilisateurs seulement", () => {
        render(<AdminSettings />)
        expect(screen.queryByRole('button', { name: 'Ajouter un membre' })).not.toBeInTheDocument()
        fireEvent.mouseDown(screen.getByRole('tab', { name: 'Utilisateurs' }))
        const ligne = screen.getByTestId('ligne-titre')
        fireEvent.click(within(ligne).getByRole('button', { name: 'Ajouter un membre' }))
        expect(usersProps).toHaveBeenLastCalledWith(expect.objectContaining({ inviteOpen: true }))
    })

    /*
     * La barre laterale appelle cette page Reglages. Son titre disait
     * Parametres, le nom de son deuxieme onglet, si bien que « Parametres »
     * s'affichait deux fois a quelques pixels d'intervalle.
     */
    it('porte le titre de son entree de menu, Reglages', () => {
        render(<AdminSettings />)
        expect(screen.getByRole('heading', { name: 'Réglages' })).toBeInTheDocument()
    })
})
