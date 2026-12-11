import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ChoixDuModeDeCreation } from '../ChoixDuModeDeCreation'

function setup(mode: 'auto' | 'manual' | 'previous' = 'auto', avecSeriePrecedente = true) {
    const onChange = vi.fn()
    const { container } = render(
        <ChoixDuModeDeCreation
            mode={mode}
            onChange={onChange}
            avecSeriePrecedente={avecSeriePrecedente}
            action={<button>Valider</button>}
        />
    )
    return { onChange, container }
}

describe('ChoixDuModeDeCreation', () => {
    it('propose les trois modes et dit lequel est choisi', () => {
        setup('manual')
        expect(screen.getByRole('button', { name: /Auto/ })).toHaveAttribute('aria-pressed', 'false')
        expect(screen.getByRole('button', { name: /Manuel/ })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByRole('button', { name: /Box précédent/ })).toHaveAttribute('aria-pressed', 'false')
    })

    it('ne propose la serie precedente que si elle existe', () => {
        setup('auto', false)
        expect(screen.queryByRole('button', { name: /Box précédent/ })).not.toBeInTheDocument()
    })

    /*
     * Le mode choisi est un etat, pas une action : il se dit en gris, comme les
     * pastilles de filtre des joueurs. Seul Valider garde le vert.
     */
    it('dit le mode choisi en gris et laisse le vert a Valider', () => {
        setup('manual')
        const choisi = screen.getByRole('button', { name: /Manuel/ })
        expect(choisi).toHaveClass('bg-muted', 'text-foreground')
        expect(choisi.className).not.toMatch(/(^|\s)bg-primary/)
        expect(screen.getByRole('button', { name: /Auto/ }).className).not.toMatch(/(^|\s)bg-(primary|muted)(\s|$)/)
    })

    it('change de mode au clic', () => {
        const { onChange } = setup('auto')
        fireEvent.click(screen.getByRole('button', { name: /Manuel/ }))
        expect(onChange).toHaveBeenCalledWith('manual')
    })

    /*
     * Les trois modes font 290 px : sur un telephone il ne restait rien pour
     * Valider, coupe au bord de l'ecran. La ligne passe a la ligne et Valider
     * reste cale a droite, sur la sienne s'il le faut.
     */
    it('laisse Valider passer a la ligne, cale a droite', () => {
        const { container } = setup()
        expect(container.firstElementChild).toHaveClass('flex-wrap')
        expect(screen.getByRole('button', { name: 'Valider' }).parentElement).toHaveClass('ml-auto')
    })
})
