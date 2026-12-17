import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MenuDuCompte } from '../MenuDuCompte'

const mockPathname = { value: '/admin' }
vi.mock('react-router', () => ({
  useLocation: () => ({ pathname: mockPathname.value }),
  Link: ({ children, to, ...rest }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...rest}>{children}</a>
  ),
}))

const signOut = vi.fn()

function profil(role: 'admin' | 'user' | 'superadmin' = 'admin') {
  return { id: '1', role, first_name: 'Jean', last_name: 'Dupont', avatar_url: null }
}

/*
 * Radix ouvre son menu au `pointerdown`, que jsdom ne sait pas simuler avec le
 * bon bouton. Le clavier, lui, passe : Entree sur le declencheur ouvre le menu,
 * exactement comme au doigt.
 */
function ouvrir() {
  const declencheur = screen.getByRole('button', { name: /menu du compte/i })
  fireEvent.keyDown(declencheur, { key: 'Enter' })
  return declencheur
}

describe('MenuDuCompte', () => {
  beforeEach(() => {
    signOut.mockReset()
    mockPathname.value = '/admin'
  })

  it('est un bouton de 32 px, comme les autres pastilles du header', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    const declencheur = screen.getByRole('button', { name: /menu du compte/i })
    expect(declencheur.className).toContain('size-8')
  })

  it('reste ferme tant qu\'on ne le touche pas', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('offre le profil, les reglages et la deconnexion a un admin', () => {
    render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menuitem', { name: /mon profil/i })).toHaveAttribute('href', '/admin/profile')
    expect(screen.getByRole('menuitem', { name: /réglages/i })).toHaveAttribute('href', '/admin/settings')
    expect(screen.getByRole('menuitem', { name: /quitter/i })).toBeInTheDocument()
  })

  /*
   * La barre laterale du joueur n'a pas de reglages, le menu non plus : sur
   * telephone il remplace la barre, il n'en dit pas davantage qu'elle.
   */
  it('n\'offre pas de reglages a un joueur', () => {
    mockPathname.value = '/user'
    render(<MenuDuCompte profile={profil('user')} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menuitem', { name: /mon profil/i })).toHaveAttribute('href', '/user/profile')
    expect(screen.queryByRole('menuitem', { name: /réglages/i })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /quitter/i })).toBeInTheDocument()
  })

  /*
   * Sur telephone, la bascule Admin / Joueur du header n'a pas la place d'une
   * pastille de plus : elle vit ici, en tete du menu, et mene a l'autre espace.
   */
  describe('le changement d\'espace', () => {
    it('mene un admin vers son espace joueur', () => {
      render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
      ouvrir()
      expect(screen.getByRole('menuitem', { name: /espace joueur/i })).toHaveAttribute('href', '/user')
      expect(screen.queryByRole('menuitem', { name: /espace admin/i })).not.toBeInTheDocument()
    })

    it('le ramene vers son espace admin depuis l\'espace joueur', () => {
      mockPathname.value = '/user/draws'
      render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
      ouvrir()
      expect(screen.getByRole('menuitem', { name: /espace admin/i })).toHaveAttribute('href', '/admin')
      expect(screen.queryByRole('menuitem', { name: /espace joueur/i })).not.toBeInTheDocument()
    })

    it('est offert a un superadmin', () => {
      render(<MenuDuCompte profile={profil('superadmin')} onSignOut={signOut} />)
      ouvrir()
      expect(screen.getByRole('menuitem', { name: /espace joueur/i })).toBeInTheDocument()
    })

    it('n\'est jamais offert a un joueur', () => {
      mockPathname.value = '/user'
      render(<MenuDuCompte profile={profil('user')} onSignOut={signOut} />)
      ouvrir()
      expect(screen.queryByRole('menuitem', { name: /espace/i })).not.toBeInTheDocument()
    })

    // La silhouette seule est deja celle de Mon profil.
    it('ne reprend pas le pictogramme du profil', () => {
      render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
      ouvrir()
      const espace = screen.getByRole('menuitem', { name: /espace joueur/i }).querySelector('svg')!.outerHTML
      const profilSvg = screen.getByRole('menuitem', { name: /mon profil/i }).querySelector('svg')!.outerHTML
      expect(espace).not.toBe(profilSvg)
    })

    it('vient en tete, avant le profil', () => {
      render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
      ouvrir()
      const noms = screen.getAllByRole('menuitem').map(i => i.textContent)
      expect(noms[0]).toMatch(/espace joueur/i)
    })
  })

  /*
   * Le profil et les reglages suivent l'espace affiche, pas le role : un admin
   * en vue joueur qui touchait son avatar etait renvoye cote admin.
   */
  it('garde un admin dans l\'espace joueur quand il ouvre son profil', () => {
    mockPathname.value = '/user'
    render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menuitem', { name: /mon profil/i })).toHaveAttribute('href', '/user/profile')
  })

  it('n\'offre pas les reglages du club dans l\'espace joueur', () => {
    mockPathname.value = '/user'
    render(<MenuDuCompte profile={profil('admin')} onSignOut={signOut} />)
    ouvrir()
    expect(screen.queryByRole('menuitem', { name: /réglages/i })).not.toBeInTheDocument()
  })

  it('rappelle qui est connecte en tete du menu', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menu')).toHaveTextContent('Jean Dupont')
  })

  it('deconnecte au choix de Quitter', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    fireEvent.click(screen.getByRole('menuitem', { name: /quitter/i }))
    expect(signOut).toHaveBeenCalledOnce()
  })

  // Le rouge de la barre laterale au survol de Quitter : un geste qui sort.
  it('dit la sortie avec le rouge de la barre laterale', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menuitem', { name: /quitter/i })).toHaveAttribute('data-variant', 'destructive')
  })

  // Le `bg-accent` du menu par defaut est un blanc pose sur un blanc.
  it('dit le foyer avec le gris de survol de la barre laterale', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    expect(screen.getByRole('menuitem', { name: /mon profil/i }).className).toContain('focus:bg-muted')
  })

  it('donne a chaque entree une hauteur de doigt', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    for (const item of screen.getAllByRole('menuitem')) expect(item.className).toContain('h-10')
  })

  /*
   * Sans hauteur de ligne propre, les initiales heritaient de celle de leur
   * parent : 16.5 px dans le bouton du menu, 15.7 dans le lien. Leur encre
   * tombait un pixel trop haut dans le premier et pile au centre dans le
   * second. Une ligne de la hauteur du texte se centre partout pareil.
   */
  it('centre les initiales quelle que soit la ligne du parent', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    expect(screen.getByText('JD').className).toContain('leading-none')
  })

  it('montre les initiales quand il n\'y a pas de photo', () => {
    render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    expect(screen.getByText('JD')).toBeInTheDocument()
  })

  it('n\'utilise pas de tiret cadratin', () => {
    const { container } = render(<MenuDuCompte profile={profil()} onSignOut={signOut} />)
    ouvrir()
    expect(container.ownerDocument.body.textContent).not.toContain('—')
  })
})
