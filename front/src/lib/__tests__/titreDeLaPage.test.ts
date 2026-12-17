import { describe, it, expect } from 'vitest'
import { titreDeLaPage } from '../titreDeLaPage'

/*
 * L'onglet disait « Racket Fest » sur toutes les pages. Il dit desormais ou
 * l'on est : la marque, puis la page, separees par un tiret simple. Choix de
 * Tim, qui ne veut pas de point median.
 */
describe('titreDeLaPage', () => {
  it.each([
    ['/admin', 'Racket Fest - Dashboard'],
    ['/admin/draws', 'Racket Fest - Tableaux'],
    ['/admin/matches', 'Racket Fest - Matchs'],
    ['/admin/players', 'Racket Fest - Joueurs'],
    ['/admin/email', 'Racket Fest - Email'],
    ['/admin/settings', 'Racket Fest - Réglages'],
    ['/admin/onboarding', 'Racket Fest - Bienvenue'],
    ['/admin/profile', 'Racket Fest - Mon profil'],
  ])('nomme les pages admin : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it('distingue la creation d\'une serie de sa configuration', () => {
    expect(titreDeLaPage('/admin/settings/events/e1/rounds/new')).toBe('Racket Fest - Nouvelle série')
    expect(titreDeLaPage('/admin/settings/events/e1/rounds/r4')).toBe('Racket Fest - Série')
  })

  /*
   * Un admin qui joue aussi a souvent les deux espaces ouverts : Tableaux et
   * Mon profil existent des deux cotes. L'espace joueur le dit.
   */
  it.each([
    ['/user', 'Racket Fest - Joueur - Accueil'],
    ['/user/draws', 'Racket Fest - Joueur - Tableaux'],
    ['/user/discover', 'Racket Fest - Joueur - Découvrir'],
    ['/user/rankings', 'Racket Fest - Joueur - Classement'],
    ['/user/messages', 'Racket Fest - Joueur - Messages'],
    ['/user/settings', 'Racket Fest - Joueur - Paramètres'],
    ['/user/profile', 'Racket Fest - Joueur - Mon profil'],
  ])('nomme les pages joueur et dit l\'espace : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it.each([
    ['/auth', 'Racket Fest - Connexion'],
    ['/auth/reset-password', 'Racket Fest - Nouveau mot de passe'],
    ['/events/join/abc', 'Racket Fest - Invitation'],
  ])('nomme les pages hors application : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it('tolere une barre oblique finale', () => {
    expect(titreDeLaPage('/admin/draws/')).toBe('Racket Fest - Tableaux')
  })

  it('garde la marque seule a la racine et sur un chemin inconnu', () => {
    expect(titreDeLaPage('/')).toBe('Racket Fest')
    expect(titreDeLaPage('/nimporte/quoi')).toBe('Racket Fest')
  })

  it('n\'utilise ni point median ni tiret cadratin', () => {
    for (const chemin of ['/admin', '/user/draws', '/auth']) {
      expect(titreDeLaPage(chemin)).not.toContain('·')
      expect(titreDeLaPage(chemin)).not.toContain('—')
    }
  })
})
