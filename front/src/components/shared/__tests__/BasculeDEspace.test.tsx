import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { BasculeDEspace } from '../BasculeDEspace'

const mockPathname = { value: '/admin' }
vi.mock('react-router', () => ({
  useLocation: () => ({ pathname: mockPathname.value }),
  Link: ({ children, to, ...rest }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...rest}>{children}</a>
  ),
}))

function bascule() {
  return screen.getByRole('navigation', { name: /changer d'espace/i })
}

describe('BasculeDEspace', () => {
  beforeEach(() => { mockPathname.value = '/admin' })

  it('offre les deux espaces a un admin', () => {
    render(<BasculeDEspace role="admin" />)
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'Joueur' })).toHaveAttribute('href', '/user')
  })

  it('les offre aussi a un superadmin', () => {
    render(<BasculeDEspace role="superadmin" />)
    expect(bascule()).toBeInTheDocument()
  })

  it('n\'existe pas pour un joueur', () => {
    const { container } = render(<BasculeDEspace role="user" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('dit l\'espace admin sur les pages admin', () => {
    mockPathname.value = '/admin/draws'
    render(<BasculeDEspace role="admin" />)
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Joueur' })).not.toHaveAttribute('aria-current')
  })

  it('dit l\'espace joueur sur les pages joueur', () => {
    mockPathname.value = '/user/draws'
    render(<BasculeDEspace role="admin" />)
    expect(screen.getByRole('link', { name: 'Joueur' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Admin' })).not.toHaveAttribute('aria-current')
  })

  /*
   * Sur telephone la bascule vit dans le menu de l'avatar : le header n'a pas
   * la place d'une pastille de plus a cote de ses quatre pastilles.
   */
  it('quitte le header sur telephone', () => {
    render(<BasculeDEspace role="admin" />)
    expect(bascule().className).toMatch(/(^| )hidden( |$)/)
    expect(bascule().className).toContain('sm:flex')
  })

  // La forme des onglets des Reglages, que Tim a donnee pour modele.
  it('prend la forme de pastille des onglets des Reglages', () => {
    render(<BasculeDEspace role="admin" />)
    expect(bascule().className).toContain('rounded-full')
    expect(bascule().className).toContain('bg-muted')
    expect(bascule().className).toContain('h-8')
  })

  it('dit l\'espace courant par le fond clair des onglets, pas par le vert', () => {
    render(<BasculeDEspace role="admin" />)
    const actif = screen.getByRole('link', { name: 'Admin' })
    expect(actif.className).toContain('bg-background')
    expect(actif.className).toContain('shadow-sm')
    expect(actif.className).not.toMatch(/bg-primary/)
  })

  /*
   * Le fil d'Ariane a besoin de sa place jusqu'a 1280 px : en dessous, chaque
   * espace se reduit a son pictogramme, et son nom reste dans l'arbre
   * d'accessibilite et dans l'infobulle.
   */
  it('reduit chaque espace a son pictogramme sous 1280 px', () => {
    render(<BasculeDEspace role="admin" />)
    for (const nom of ['Admin', 'Joueur']) {
      const lien = screen.getByRole('link', { name: nom })
      expect(lien).toHaveAttribute('title', nom)
      expect(lien.querySelector('svg')!.getAttribute('class')).toContain('xl:hidden')
      expect(lien.querySelector('[data-libelle]')!.className).toContain('sr-only')
      expect(lien.querySelector('[data-libelle]')!.className).toContain('xl:not-sr-only')
    }
  })

  it('n\'utilise pas de tiret cadratin', () => {
    const { container } = render(<BasculeDEspace role="admin" />)
    expect(container.textContent).not.toContain('—')
  })
})
