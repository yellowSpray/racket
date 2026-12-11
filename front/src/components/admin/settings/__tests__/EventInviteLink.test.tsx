import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { EventInviteLink } from '../EventInviteLink'

const writeText = vi.fn(() => Promise.resolve())

describe('EventInviteLink', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        Object.assign(navigator, { clipboard: { writeText } })
    })

    it('ne s affiche pas sans lien', () => {
        // Un club ferme aux visiteurs n'a pas de lien a partager.
        const { container } = render(<EventInviteLink inviteUrl="" eventName="Mixed" />)

        expect(container).toBeEmptyDOMElement()
    })

    it('nomme l evenement auquel le lien appartient', () => {
        render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" />)

        expect(screen.getByRole('button', { name: /Mixed/ })).toBeInTheDocument()
    })

    it('copie le lien et le confirme', async () => {
        render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" />)

        fireEvent.click(screen.getByRole('button'))

        expect(writeText).toHaveBeenCalledWith('https://ef.test/i/abc')
        await waitFor(() => expect(screen.getByText('Copié')).toBeInTheDocument())
    })

    /*
     * Le header n'a pas la place d'un bouton libelle. Le geste reste le meme,
     * seul l'habillage change : c'est pour ca que ce mode vit ici plutot que
     * dans un second composant qui dupliquerait la copie et sa confirmation.
     */
    describe('en pastille ronde, pour le header', () => {
        it('se passe de libelle sans perdre son nom accessible', () => {
            render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" iconOnly />)

            expect(screen.getByRole('button', { name: /Mixed/ })).toBeInTheDocument()
            expect(screen.queryByText(/Lien d'invitation/)).not.toBeInTheDocument()
        })

        it('copie aussi', async () => {
            render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" iconOnly />)

            fireEvent.click(screen.getByRole('button'))

            expect(writeText).toHaveBeenCalledWith('https://ef.test/i/abc')
            await waitFor(() =>
                expect(screen.getByRole('button', { name: /copié/i })).toBeInTheDocument(),
            )
        })

        // Un filet de 1 px, comme les autres pastilles de la barre du haut.
        it('porte le filet fin des pastilles du header', () => {
            render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" iconOnly />)

            const bouton = screen.getByRole('button')
            expect(bouton.className).toContain('border')
            expect(bouton.className).not.toContain('border-2')
        })
    })

    /*
     * Sur la ligne d'un evenement, la place depend de la largeur de sa carte,
     * que seule une container query voit. Le libelle reste dans le bouton et
     * c'est l'appelant qui decide quand il se voit : un seul bouton, donc une
     * seule copie et une seule confirmation, quelle que soit la largeur.
     */
    describe('avec un libelle que l appelant peut masquer', () => {
        it('habille le libelle de la classe recue sans toucher au nom accessible', () => {
            render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" classeLibelle="sr-only" />)

            expect(screen.getByText("Lien d'invitation")).toHaveClass('sr-only')
            expect(screen.getByRole('button', { name: /Mixed/ })).toBeInTheDocument()
        })

        it('habille de meme la confirmation', async () => {
            render(<EventInviteLink inviteUrl="https://ef.test/i/abc" eventName="Mixed" classeLibelle="sr-only" />)

            fireEvent.click(screen.getByRole('button'))

            await waitFor(() => expect(screen.getByText('Copié')).toHaveClass('sr-only'))
        })
    })
})
