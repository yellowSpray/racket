import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { GroupDndManager } from '../GroupDndManager'
import type { Group } from '@/types/draw'

vi.mock('@/lib/supabaseClient', () => ({ supabase: { from: vi.fn() } }))
vi.mock('@/hooks/useErrorHandler', () => ({ useErrorHandler: () => ({ handleError: vi.fn() }) }))

function groupe(n: number): Group {
    return {
        id: `g${n}`, round_id: 'r1', group_name: `Box ${n}`, max_players: 6, created_at: '2026-01-01',
        players: Array.from({ length: 6 }, (_, i) => ({
            id: `p${n}-${i}`, first_name: 'Joueur', last_name: `${n}-${i}`, power_ranking: 500,
        })),
    } as unknown as Group
}

function grille(container: HTMLElement) {
    return container.querySelector('[data-grille-des-boxes]') as HTMLElement
}

/*
 * L'etape Tableaux, en mode gestion. Demande de Tim le 17 decembre : la zone
 * s'arretait au tiers de l'ecran, bornee a 400 px, et ne posait que deux boxes
 * par rangee sur un grand ecran, en lignes de 1100 px ou le nom et le
 * classement se perdaient de vue.
 */
describe('GroupDndManager', () => {
    const props = { initialGroups: [1, 2, 3].map(groupe), eventId: 'r1', onFinish: vi.fn(), onCancel: vi.fn() }

    it('montre chaque box et ses joueurs', () => {
        render(<GroupDndManager {...props} />)
        expect(screen.getByText('Box 1')).toBeInTheDocument()
        expect(screen.getByText('Box 3')).toBeInTheDocument()
    })

    it('n\'est plus bornee a 400 px de haut', () => {
        const { container } = render(<GroupDndManager {...props} />)
        expect(grille(container).className).not.toContain('max-h-[400px]')
    })

    // La branche d'apercu de la meme etape remplit deja la hauteur ainsi.
    it('remplit la hauteur de l\'etape et defile dans sa boite', () => {
        const { container } = render(<GroupDndManager {...props} />)
        const racine = container.firstElementChild as HTMLElement
        for (const c of ['flex', 'flex-col', 'flex-1', 'min-h-0']) expect(racine.className.split(' ')).toContain(c)
        for (const c of ['flex-1', 'min-h-0', 'overflow-y-auto']) expect(grille(container).className.split(' ')).toContain(c)
    })

    /*
     * Des boxes a la largeur d'une liste de noms, et autant que la place en
     * porte : sur un grand ecran, toute la serie tient sur une ou deux
     * rangees. `min(100%, ...)` evite le debordement sur un telephone.
     */
    it('pose autant de boxes par rangee que la largeur en porte', () => {
        const { container } = render(<GroupDndManager {...props} />)
        const classes = grille(container).className
        expect(classes).toContain('grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]')
        expect(classes).not.toMatch(/lg:grid-cols-2/)
    })

    it('garde ses actions', () => {
        render(<GroupDndManager {...props} />)
        expect(screen.getByRole('button', { name: /annuler/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /terminer/i })).toBeInTheDocument()
    })
})
