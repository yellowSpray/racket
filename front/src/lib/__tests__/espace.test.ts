import { describe, it, expect } from 'vitest'
import { espaceAffiche, peutChangerDEspace, racineDeLEspace } from '../espace'

/*
 * Un admin qui joue dans les boxes a deux espaces, celui qu'il gere et celui
 * ou il joue. L'espace affiche se lit sur l'URL, jamais sur le role : c'est
 * l'URL qui dit ou l'on est, le role ne dit que ce qu'on a le droit de voir.
 */
describe('peutChangerDEspace', () => {
  it('est reserve aux admins et aux superadmins', () => {
    expect(peutChangerDEspace('admin')).toBe(true)
    expect(peutChangerDEspace('superadmin')).toBe(true)
  })

  it('n\'est jamais offert a un joueur', () => {
    expect(peutChangerDEspace('user')).toBe(false)
  })

  it('n\'est pas offert sans role connu', () => {
    expect(peutChangerDEspace(undefined)).toBe(false)
    expect(peutChangerDEspace('')).toBe(false)
  })
})

describe('espaceAffiche', () => {
  it('lit l\'espace joueur sur /user et ses sous-pages', () => {
    expect(espaceAffiche('/user', 'admin')).toBe('joueur')
    expect(espaceAffiche('/user/draws', 'admin')).toBe('joueur')
  })

  it('lit l\'espace admin sur /admin et ses sous-pages', () => {
    expect(espaceAffiche('/admin', 'admin')).toBe('admin')
    expect(espaceAffiche('/admin/settings/events/e1/rounds/new', 'superadmin')).toBe('admin')
  })

  // `/username` n'est pas `/user` : on compare des segments, pas des prefixes.
  it('ne se laisse pas tromper par un chemin qui commence pareil', () => {
    expect(espaceAffiche('/username', 'admin')).toBe('admin')
    expect(espaceAffiche('/administration', 'user')).toBe('joueur')
  })

  it('retombe sur le role hors des deux espaces', () => {
    expect(espaceAffiche('/events/join/abc', 'admin')).toBe('admin')
    expect(espaceAffiche('/events/join/abc', 'superadmin')).toBe('admin')
    expect(espaceAffiche('/events/join/abc', 'user')).toBe('joueur')
  })

  // Un joueur n'a qu'un espace, quelle que soit l'URL.
  it('garde un joueur dans son espace', () => {
    expect(espaceAffiche('/admin', 'user')).toBe('joueur')
  })
})

describe('racineDeLEspace', () => {
  it('donne la racine de chaque espace', () => {
    expect(racineDeLEspace('admin')).toBe('/admin')
    expect(racineDeLEspace('joueur')).toBe('/user')
  })
})
