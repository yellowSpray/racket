import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { EmbedDrawsDialog } from '../EmbedDrawsDialog'

function setup() {
    return render(
        <EmbedDrawsDialog open onOpenChange={vi.fn()} embedToken="abc123" eventName="Interclub" roundNumber={3} />
    )
}

describe('EmbedDrawsDialog', () => {
    it('propose le code a coller sur le site du club', () => {
        setup()
        expect(screen.getByText('Intégrer les tableaux')).toBeInTheDocument()
        expect(screen.getByText(/<iframe src=/)).toBeInTheDocument()
    })

    /*
     * Le bloc de code, sans retour a la ligne, elargissait la piste du dialogue
     * a 690 px : l'interrupteur de chaque option sortait du cadre, meme a
     * 1440. A 375 x 667, le dialogue depassait aussi l'ecran de 31 px en haut.
     */
    it('borne le dialogue a la largeur et a la hauteur de l ecran', () => {
        setup()
        expect(screen.getByRole('dialog')).toHaveClass('grid-cols-[minmax(0,1fr)]', 'max-h-[calc(100dvh-2rem)]', 'overflow-y-auto')
    })

    // A 320 px, « Copier le lien seul » sortait du dialogue de 23 px.
    it('laisse les deux boutons de copie passer a la ligne', () => {
        setup()
        expect(screen.getByRole('button', { name: /Copier le code/ }).parentElement).toHaveClass('flex-wrap')
    })
})
