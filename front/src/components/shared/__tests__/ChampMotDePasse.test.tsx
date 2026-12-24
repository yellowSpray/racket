import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ChampMotDePasse } from '../ChampMotDePasse'

function poser(props = {}) {
    render(
        <>
            <label htmlFor="mdp">Mot de passe</label>
            <ChampMotDePasse id="mdp" autoComplete="new-password" {...props} />
        </>,
    )
    return screen.getByLabelText('Mot de passe')
}

describe('ChampMotDePasse', () => {
    it('masque la saisie, et la montre sur demande', () => {
        const champ = poser()
        expect(champ).toHaveAttribute('type', 'password')

        fireEvent.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }))
        expect(champ).toHaveAttribute('type', 'text')

        fireEvent.click(screen.getByRole('button', { name: 'Masquer le mot de passe' }))
        expect(champ).toHaveAttribute('type', 'password')
    })

    // Sans `type="button"`, l'oeil enverrait le formulaire.
    it('n envoie pas le formulaire', () => {
        const envoyer = vi.fn(e => e.preventDefault())
        render(<form onSubmit={envoyer}><ChampMotDePasse id="x" /></form>)

        fireEvent.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }))
        expect(envoyer).not.toHaveBeenCalled()
    })

    // Montre, le champ devient du texte : un telephone y mettrait une majuscule.
    it('empeche le telephone de corriger la saisie visible', () => {
        const champ = poser()
        expect(champ).toHaveAttribute('autocapitalize', 'none')
        expect(champ).toHaveAttribute('autocorrect', 'off')
        expect(champ).toHaveAttribute('spellcheck', 'false')
    })

    it('dit au navigateur ce qu il attend, et suit l etat desactive', () => {
        const champ = poser({ disabled: true })
        expect(champ).toHaveAttribute('autocomplete', 'new-password')
        expect(screen.getByRole('button', { name: 'Afficher le mot de passe' })).toBeDisabled()
    })
})
