import { render, screen } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import Loading from '../Loading'

describe('Loading', () => {
  it('renders without crashing', () => {
    render(<Loading />)
  })

  it('renders with status role', () => {
    render(<Loading />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('dit le chargement en francais au lecteur d ecran', () => {
    render(<Loading />)
    expect(screen.getByRole('status', { name: 'Chargement' })).toBeInTheDocument()
  })

  it('montre un spinner seul, ni squelette ni texte', () => {
    const { container } = render(<Loading />)
    expect(container.querySelector('.animate-pulse')).toBeNull()
    expect(container.textContent).toBe('')
  })
})

/*
 * Le meme ecran sert a l'authentification et au chargement des pages. Sur le
 * site d'un club, il montrait la coquille de l'application, en-tete et barre
 * laterale, avant les tableaux.
 */
describe('Loading, dans le cadre integre', () => {
  afterEach(() => window.history.pushState({}, '', '/'))

  it('montre l ecran du cadre, qui garde sa hauteur', () => {
    window.history.pushState({}, '', '/embed/tableaux/jeton')
    const { container } = render(<Loading />)

    expect(container.firstElementChild).toHaveClass('min-h-screen', 'bg-white')
  })
})
