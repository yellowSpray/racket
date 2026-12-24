import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

const { saveProfileChanges, refreshProfile, toastSuccess } = vi.hoisted(() => ({
    saveProfileChanges: vi.fn(),
    refreshProfile: vi.fn(),
    toastSuccess: vi.fn(),
}))

vi.mock('@/lib/saveProfileChanges', () => ({ saveProfileChanges }))
vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: vi.fn() } }))
vi.mock('@/hooks/useClub', () => ({ useClubs: () => ({ clubs: [] }) }))

const profil = { id: 'p1', club_id: 'c1', first_name: 'Ann', last_name: 'Test', email: 'ann@example.com', phone: '', role: 'user' }
vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ profile: profil, refreshProfile }),
}))

vi.mock('@/contexts/HeaderSlotContext', () => ({
    useHeaderSlot: (content: ReactNode) => content,
}))

vi.mock('@/lib/supabaseClient', () => {
    const vide = Promise.resolve({ data: [], error: null })
    const chaine = { select: () => chaine, eq: () => Object.assign(vide, { limit: () => vide }) }
    return { supabase: { from: () => chaine } }
})

import { ProfilePage } from '../ProfilePage'

/*
 * Un joueur change son mot de passe et doit pouvoir s'y fier : rien ne passe
 * en silence, ni la reussite, ni une saisie incomplete.
 */
describe('ProfilePage, le mot de passe', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        saveProfileChanges.mockResolvedValue({ ok: true, error: null, emailConfirmationSent: false })
    })

    async function ouvrir() {
        render(<ProfilePage />)
        fireEvent.click(await screen.findByRole('button', { name: 'Modifier mes informations' }))
        await screen.findByText('Modifier le profil')
    }
    const saisir = (nom: string, valeur: string) =>
        fireEvent.change(screen.getByLabelText(nom), { target: { value: valeur } })
    const enregistrer = () => fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    it('confirme que le mot de passe a change', async () => {
        await ouvrir()
        saisir('Nouveau mot de passe', 'nouveau-secret')
        saisir('Confirmer', 'nouveau-secret')
        enregistrer()

        await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Mot de passe modifié', expect.anything()))
        expect(saveProfileChanges).toHaveBeenCalledWith('p1', expect.anything(), 'nouveau-secret')
    })

    it('n annonce rien quand le mot de passe n a pas ete touche', async () => {
        await ouvrir()
        enregistrer()

        await waitFor(() => expect(refreshProfile).toHaveBeenCalled())
        expect(saveProfileChanges).toHaveBeenCalledWith('p1', expect.anything(), undefined)
        expect(toastSuccess).not.toHaveBeenCalled()
    })

    it('n annonce rien quand Supabase refuse, et garde la fenetre ouverte', async () => {
        saveProfileChanges.mockResolvedValue({ ok: false, error: 'Refus', emailConfirmationSent: false })
        await ouvrir()
        saisir('Nouveau mot de passe', 'nouveau-secret')
        saisir('Confirmer', 'nouveau-secret')
        enregistrer()

        expect(await screen.findByText('Refus')).toBeInTheDocument()
        expect(toastSuccess).not.toHaveBeenCalled()
        expect(screen.getByText('Modifier le profil')).toBeInTheDocument()
    })

    it.each([
        ['seule la confirmation est remplie', '', 'nouveau-secret', 'Remplissez aussi le champ « Nouveau mot de passe ».'],
        ['il est trop court', 'court', 'court', 'Le mot de passe doit contenir au moins 6 caractères'],
        ['la confirmation manque', 'nouveau-secret', '', 'Veuillez confirmer le mot de passe'],
        ['les deux different', 'nouveau-secret', 'nouveau-secrte', 'Les mots de passe ne correspondent pas'],
    ])('n enregistre rien et le dit quand %s', async (_, nouveau, confirmation, message) => {
        await ouvrir()
        saisir('Nouveau mot de passe', nouveau)
        saisir('Confirmer', confirmation)
        enregistrer()

        expect(await screen.findByText(message)).toBeInTheDocument()
        expect(saveProfileChanges).not.toHaveBeenCalled()
    })

    it('donne aux deux boutons la taille des autres fenetres d edition', async () => {
        await ouvrir()
        for (const nom of ['Annuler', 'Enregistrer']) {
            expect(screen.getByRole('button', { name: nom })).toHaveClass('h-10', 'px-6')
        }
    })

    it('signale un nouveau mot de passe au navigateur, dans un vrai formulaire', async () => {
        await ouvrir()
        for (const nom of ['Nouveau mot de passe', 'Confirmer']) {
            const champ = screen.getByLabelText(nom)
            expect(champ).toHaveAttribute('autocomplete', 'new-password')
            expect(champ.closest('form')).not.toBeNull()
        }
        expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    })
})

/*
 * La grille de 12 colonnes valait a toutes les tailles : a 375 px, la carte
 * des disponibilites recouvrait le crayon des informations.
 */
describe('ProfilePage, la mise en page', () => {
    async function poser() {
        const { container } = render(<ProfilePage />)
        await screen.findByText('Mon profil')
        return container
    }

    it('empile les cartes, puis les range d apres la largeur de la colonne', async () => {
        const container = await poser()

        const conteneur = container.getElementsByClassName('@container/profil')[0]
        expect(conteneur).toHaveClass('overflow-y-auto')
        expect(conteneur.firstElementChild).toHaveClass(
            'grid-cols-[minmax(0,1fr)]',
            '@min-[56rem]/profil:grid-cols-[320px_minmax(0,1fr)]',
            '@min-[80rem]/profil:grid-cols-[340px_minmax(0,1fr)_340px]',
        )
        // Une colonne fixee sans palier ferait revenir le chevauchement.
        for (const carte of container.querySelectorAll('[data-slot="card"]')) {
            expect(carte.className).not.toMatch(/(^|\s)(col|row)-(start|span)-/)
        }
    })

    it('garde des jours de 40 px de haut et borne le calendrier', async () => {
        const container = await poser()

        const calendrier = container.querySelector('[data-slot="calendar-grid"]')!.parentElement!
        expect(calendrier).toHaveClass('max-w-[480px]', '[&_[data-slot=calendar-grid]_button]:h-10')
    })

    it('nomme le bouton des disponibilites selon ce qu il fait', async () => {
        await poser()
        fireEvent.click(screen.getByRole('button', { name: 'Modifier mes disponibilités' }))

        expect(screen.getByRole('button', { name: 'Enregistrer mes disponibilités' })).toBeInTheDocument()
        expect(screen.getByLabelText('Arrivée')).toHaveAttribute('type', 'time')
        expect(screen.getByLabelText('Départ')).toHaveAttribute('type', 'time')
    })

    // Sans photo, la page montrait celle d'un inconnu.
    it('montre les initiales quand le joueur n a pas de photo', async () => {
        const container = await poser()

        expect(screen.getByText('AT')).toBeInTheDocument()
        expect(container.innerHTML).not.toContain('github.com')
    })
})
