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

  it('has accessible loading label', () => {
    render(<Loading />)
    expect(screen.getByLabelText('Loading')).toBeInTheDocument()
  })

  it('renders inside a full-height section', () => {
    const { container } = render(<Loading />)
    const section = container.querySelector('section')
    expect(section).toBeInTheDocument()
    expect(section).toHaveClass('h-lvh')
  })

  it('renders skeleton blocks', () => {
    const { container } = render(<Loading />)
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons.length).toBeGreaterThan(0)
  })
})

/*
 * Le meme ecran sert a l'authentification et au chargement des pages. Sur le
 * site d'un club, il montrait la coquille de l'application, en-tete et barre
 * laterale, avant les tableaux.
 */
describe('Loading, dans le cadre integre', () => {
  afterEach(() => window.history.pushState({}, '', '/'))

  it('montre le spinner du cadre, pas la coquille de l application', () => {
    window.history.pushState({}, '', '/embed/tableaux/jeton')
    const { container } = render(<Loading />)

    expect(screen.getByRole('status', { name: 'Chargement' })).toBeInTheDocument()
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull()
  })
})
