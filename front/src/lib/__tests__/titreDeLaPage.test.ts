import { describe, it, expect } from 'vitest'
import { titreDeLaPage } from '../titreDeLaPage'

/*
 * L'onglet disait « Racket Fest » sur toutes les pages. Il dit desormais ou
 * l'on est, la page d'abord : quand les onglets se resserrent, le navigateur
 * coupe la fin du titre, et c'est la marque qui doit partir, pas la page.
 */
describe('titreDeLaPage', () => {
  it.each([
    ['/admin', 'Dashboard · Racket Fest'],
    ['/admin/draws', 'Tableaux · Racket Fest'],
    ['/admin/matches', 'Matchs · Racket Fest'],
    ['/admin/players', 'Joueurs · Racket Fest'],
    ['/admin/email', 'Email · Racket Fest'],
    ['/admin/settings', 'Réglages · Racket Fest'],
    ['/admin/onboarding', 'Bienvenue · Racket Fest'],
    ['/admin/profile', 'Mon profil · Racket Fest'],
  ])('nomme les pages admin : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it('distingue la creation d\'une serie de sa configuration', () => {
    expect(titreDeLaPage('/admin/settings/events/e1/rounds/new')).toBe('Nouvelle série · Racket Fest')
    expect(titreDeLaPage('/admin/settings/events/e1/rounds/r4')).toBe('Série · Racket Fest')
  })

  /*
   * Un admin qui joue aussi a souvent les deux espaces ouverts : Tableaux et
   * Mon profil existent des deux cotes. L'espace joueur le dit.
   */
  it.each([
    ['/user', 'Accueil · Joueur · Racket Fest'],
    ['/user/draws', 'Tableaux · Joueur · Racket Fest'],
    ['/user/discover', 'Découvrir · Joueur · Racket Fest'],
    ['/user/rankings', 'Classement · Joueur · Racket Fest'],
    ['/user/messages', 'Messages · Joueur · Racket Fest'],
    ['/user/settings', 'Paramètres · Joueur · Racket Fest'],
    ['/user/profile', 'Mon profil · Joueur · Racket Fest'],
  ])('nomme les pages joueur et dit l\'espace : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it.each([
    ['/auth', 'Connexion · Racket Fest'],
    ['/auth/reset-password', 'Nouveau mot de passe · Racket Fest'],
    ['/events/join/abc', 'Invitation · Racket Fest'],
  ])('nomme les pages hors application : %s', (chemin, titre) => {
    expect(titreDeLaPage(chemin)).toBe(titre)
  })

  it('tolere une barre oblique finale', () => {
    expect(titreDeLaPage('/admin/draws/')).toBe('Tableaux · Racket Fest')
  })

  it('garde la marque seule a la racine et sur un chemin inconnu', () => {
    expect(titreDeLaPage('/')).toBe('Racket Fest')
    expect(titreDeLaPage('/nimporte/quoi')).toBe('Racket Fest')
  })

  it('n\'utilise pas de tiret cadratin', () => {
    expect(titreDeLaPage('/admin')).not.toContain('—')
  })
})
