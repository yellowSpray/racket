import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DrawTable } from '../DrawTable'
import type { Group, GroupPlayer } from '@/types/draw'
import type { Match } from '@/types/match'
import type { ScoringRules } from '@/types/settings'

const defaultRules: ScoringRules = {
  id: 'r1',
  club_id: 'c1',
  score_points: [
    { score: '3-0', winner_points: 5, loser_points: 0 },
    { score: '3-1', winner_points: 4, loser_points: 1 },
    { score: '3-2', winner_points: 3, loser_points: 2 },

    { score: 'ABS', winner_points: 3, loser_points: -1 },
  ],
}

const makePlayer = (overrides: Partial<GroupPlayer> = {}): GroupPlayer => ({
  id: 'p1',
  first_name: 'Alice',
  last_name: 'Martin',
  phone: '0612345678',
  power_ranking: 5,
  ...overrides,
})

const makeMatch = (overrides: Partial<Match> = {}): Match => ({
  id: 'm1',
  group_id: 'g1',
  player1_id: 'p1',
  player2_id: 'p2',
  match_date: '2026-03-05',
  match_time: '19:30:00+00',
  court_number: 'Terrain 1',
  winner_id: null,
  score: null,
  ...overrides,
})

const makeGroup = (overrides: Partial<Group> = {}): Group => ({
  id: 'g1',
  round_id: 'r1',
  group_name: 'Groupe A',
  max_players: 4,
  created_at: '2026-01-01',
  players: [],
  ...overrides,
})

describe('DrawTable', () => {
  /*
   * Le tableau distingue desormais un match a venir d'un match dont l'heure est
   * passee sans resultat. Les tests qui verifient l'affichage d'une date et
   * d'une heure doivent donc fixer l'horloge : sinon leur resultat change le
   * jour ou la date du jeu d'essai devient passee, et ils se sont mis a echouer
   * tout seuls le jour ou le 5 mars 2026 est tombe dans le passe.
   *
   * `toFake: ['Date']` et pas les minuteries : React et la bibliotheque de test
   * s'en servent, les remplacer casserait le rendu.
   */
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-03-01T09:00'))
  })

  afterEach(() => { vi.useRealTimers() })

  it('renders without crashing with an empty group', () => {
    render(<DrawTable group={makeGroup()} />)
  })

  it('laisse le tableau defiler plutot que de le rogner', () => {
    // Une box de six joueurs fait environ 430 pixels de large : elle deborde
    // sur telephone et sur un petit ecran. Avec overflow-hidden, les
    // dernieres colonnes etaient coupees sans que rien ne l'indique.
    const { container } = render(<DrawTable group={makeGroup({ max_players: 6 })} />)

    const cadre = container.querySelector('[data-draw-table]')!
    expect(cadre.className).toContain('overflow-x-auto')
    expect(cadre.className).not.toContain('overflow-hidden')
  })

  /*
   * Une box de six joueurs fait huit colonnes. Sur telephone, la largeur
   * incompressible depassait celle de l'ecran et chaque box defilait
   * horizontalement. On recupere les pixels sur les marges, les planchers de
   * largeur et la longueur du libelle de date, sans toucher a la grille.
   */
  describe('sur petit ecran', () => {
    const deuxJoueurs = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]

    it('propose une date courte a cote de la date longue', () => {
      const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', match_date: '2026-03-05' })]
      render(<DrawTable group={makeGroup({ players: deuxJoueurs, max_players: 2 })} matches={matches} />)

      const courte = screen.getAllByText('05/03')[0]
      const longue = screen.getAllByText('05-mars')[0]

      expect(courte.className).toContain('sm:hidden')
      expect(longue.className).toContain('hidden')
      expect(longue.className).toContain('sm:inline')
    })

    it('reduit les marges interieures des cellules', () => {
      const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', match_date: '2026-03-05' })]
      render(<DrawTable group={makeGroup({ players: deuxJoueurs, max_players: 2 })} matches={matches} />)

      const cellule = screen.getAllByText('05-mars')[0].closest('td')!

      expect(cellule.className).toContain('p-1')
      expect(cellule.className).toContain('sm:p-2')
    })

    it('abaisse le plancher de largeur des colonnes', () => {
      const { container } = render(<DrawTable group={makeGroup({ group_name: 'Box 1', max_players: 6 })} />)

      const entetes = Array.from(container.querySelectorAll('th'))
      const nom = entetes[0]
      const lettre = entetes[1]
      const total = entetes[entetes.length - 1]

      expect(nom.className).toContain('min-w-20')
      expect(nom.className).toContain('sm:min-w-24')
      expect(lettre.className).toContain('min-w-9')
      expect(lettre.className).toContain('sm:min-w-12')
      expect(total.className).toContain('min-w-9')
      expect(total.className).toContain('sm:min-w-12')
    })

    /*
     * `truncate` pose white-space: nowrap : dans un tableau en disposition
     * automatique, la colonne prend alors la largeur du nom le plus long et ne
     * tronque jamais. Sans plafond, un seul nom long elargit la colonne, donc
     * le tableau, donc le facteur de reduction de tous les autres. Mesure a
     * l'appui : « Jean-Christophe Vandenplas-Martin » faisait passer la largeur
     * naturelle de la box de 466 a 605 px et la reduisait a 88 % sur un ecran
     * de bureau ou elle tenait sans reduction.
     */
    it('borne la colonne des noms au lieu de la laisser s etaler', () => {
      render(<DrawTable group={makeGroup({ players: deuxJoueurs, max_players: 2 })} />)

      const cellule = screen.getByText('Alice A').closest('td')!
      const contenu = cellule.querySelector('div')!

      expect(contenu.className).toContain('max-w-40')
      expect(contenu.className).not.toContain('w-[5.5rem]')
    })

    /*
     * LE NOM COMPLET A TOUTES LES LARGEURS. L'abreviation « R. Vandenplas » des
     * petits ecrans rendait une quarantaine de pixels a la grille, mais au prix
     * de la seule colonne qui porte une information non repetable : une date se
     * devine, un prenom non. `useFitToWidth` rend ces pixels autrement, en
     * reduisant tout proportionnellement plutot qu'en mutilant une colonne.
     */
    it('ecrit le nom en entier, sans abreger le prenom', () => {
      const players = [makePlayer({ id: 'p1', first_name: 'Renaud', last_name: 'Vandenplas' })]
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)

      expect(screen.getByText('Renaud Vandenplas')).toBeInTheDocument()
      expect(screen.queryByText('R. Vandenplas')).toBeNull()
    })

    it('se contente du prenom quand le joueur n a pas de nom', () => {
      const players = [makePlayer({ id: 'p1', first_name: 'Renaud', last_name: '' })]
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)
      expect(screen.getByText('Renaud')).toBeInTheDocument()
    })

    /*
     * Plus de lettre de reperage en tete de rangee. Les rangees suivent l'ordre
     * des colonnes, la premiere est A, et la case hachuree de la diagonale
     * situe la ligne a elle seule. Ces 24 px reviennent au nom.
     */
    it('ne repete plus la lettre de rangee devant le nom', () => {
      const players = [makePlayer({ id: 'p1', first_name: 'Renaud', last_name: 'Vandenplas' })]
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)

      const cellule = screen.getByText('Renaud Vandenplas').closest('td')!
      expect(cellule.textContent!.trim()).toBe('Renaud Vandenplas')
    })

    it('reduit le tableau plutot que de le faire defiler', () => {
      /*
       * Passe une certaine etroitesse, les colonnes ne retrecissent plus. Les
       * anciens tableaux du club etaient des images, qui se redimensionnent :
       * on reproduit ce comportement avec zoom, pilote par useFitToWidth.
       */
      const { container } = render(<DrawTable group={makeGroup({ max_players: 6 })} />)

      const cadre = container.querySelector('[data-draw-table]') as HTMLElement

      // jsdom ne mesure rien, le facteur vaut donc 1 : ce qui compte ici est
      // que le cadre soit bien pilote.
      expect(cadre.style.zoom).toBe('1')
    })

    it('raccourcit le libelle de la colonne des points', () => {
      const { container } = render(<DrawTable group={makeGroup({ max_players: 6 })} />)

      const total = Array.from(container.querySelectorAll('th')).pop()!
      const court = total.querySelector('.sm\\:hidden')!
      const long = total.querySelector('.hidden')!

      expect(court.textContent).toBe('Pts')
      expect(long.textContent).toBe('Total')
    })
  })

  it('displays the group name in the header', () => {
    render(<DrawTable group={makeGroup({ group_name: 'Groupe B' })} />)
    expect(screen.getByText('Groupe B')).toBeInTheDocument()
  })

  it('displays column letters for max_players slots', () => {
    render(<DrawTable group={makeGroup({ max_players: 4 })} />)
    const letterAs = screen.getAllByText('A')
    expect(letterAs.length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('B').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('C').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('D').length).toBeGreaterThanOrEqual(1)
  })

  it('displays Total column header', () => {
    render(<DrawTable group={makeGroup()} />)
    expect(screen.getByText('Total')).toBeInTheDocument()
  })

  /*
   * Le nom seul. Le telephone tenait sur une seconde ligne sous chaque nom,
   * dans une colonne bornee a 5.5rem sur telephone : il etait tronque une fois
   * sur deux, et personne n'appelle un joueur depuis un tableau de resultats.
   * La fiche joueur, elle, le porte en entier.
   */
  it('affiche le nom du joueur, et pas son telephone', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin', phone: '0611111111' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Dupont', phone: '0622222222' }),
    ]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)
    expect(screen.getByText('Alice Martin')).toBeInTheDocument()
    expect(screen.getByText('Bob Dupont')).toBeInTheDocument()
    expect(screen.queryByText('0611111111')).not.toBeInTheDocument()
    expect(screen.queryByText('0622222222')).not.toBeInTheDocument()
  })

  /*
   * Cote admin, le numero revient sous le nom, sur demande de l'appelant.
   * L'organisateur s'en sert pour joindre un joueur et l'exporte en PDF. Les
   * pages joueur aussi, depuis le 24 decembre. Le cadre public, jamais.
   */
  describe('afficherTelephone', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin', phone: '0611111111' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Dupont', phone: '+32 470 12 34 56' }),
    ]

    it('affiche le numero de chaque joueur sous son nom', () => {
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone />)
      expect(screen.getByText('0611111111')).toBeInTheDocument()
      expect(screen.getByText('+32 470 12 34 56')).toBeInTheDocument()
    })

    it('place le numero dans la cellule du nom, apres lui', () => {
      const { container } = render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone />)
      const cellule = container.querySelector('tbody tr td')!
      expect(cellule.textContent).toBe('Alice Martin0611111111')
    })

    it('ne tronque jamais le numero', () => {
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone />)
      const numero = screen.getByText('0611111111')
      expect(numero.className).not.toMatch(/truncate/)
      expect(numero.className).toMatch(/whitespace-nowrap/)
    })

    it('laisse le numero hors du bouton qui ouvre la fiche', () => {
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone onSelectPlayer={vi.fn()} />)
      expect(screen.getByRole('button', { name: 'Alice Martin' })).toBeInTheDocument()
    })

    /*
     * Un joueur sans numero garde sa seconde ligne, vide : sinon sa rangee
     * serait moins haute que les autres et la grille se decalerait.
     */
    it('garde une ligne vide pour un joueur sans numero', () => {
      const sansNumero = [makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin', phone: '' })]
      const { container } = render(<DrawTable group={makeGroup({ players: sansNumero, max_players: 1 })} afficherTelephone />)
      const ligne = container.querySelector('[data-telephone]')
      expect(ligne).toBeInTheDocument()
      expect(ligne!.textContent?.trim()).toBe('')
    })

    // Cote joueur, le numero s'appelle d'un doigt, espaces et points retires.
    it('fait du numero un lien d appel quand l appelant le demande', () => {
      render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone telephoneEnLien />)
      const lien = screen.getByRole('link', { name: 'Appeler Bob Dupont au +32 470 12 34 56' })
      expect(lien).toHaveAttribute('href', 'tel:+32470123456')
      expect(lien).toHaveTextContent('+32 470 12 34 56')
    })

    it('laisse le numero en texte sans cette demande, et sans numero pas de lien', () => {
      const { rerender } = render(<DrawTable group={makeGroup({ players, max_players: 2 })} afficherTelephone />)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()

      const sansNumero = [makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin', phone: '' })]
      rerender(<DrawTable group={makeGroup({ players: sansNumero, max_players: 1 })} afficherTelephone telephoneEnLien />)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })

    it('n\'ecrit rien sur une place libre', () => {
      const { container } = render(<DrawTable group={makeGroup({ players: [], max_players: 2 })} afficherTelephone />)
      expect(container.querySelector('[data-telephone]')).not.toBeInTheDocument()
    })
  })

  it('shows 0 in Total column for existing players', () => {
    const players = [makePlayer()]
    render(<DrawTable group={makeGroup({ players, max_players: 1 })} />)
    expect(screen.getByText('0')).toBeInTheDocument()
  })

  /*
   * Une place libre n'ecrit rien, ni nom ni total : sa rangee et sa colonne
   * sont grises, ce qui le dit deja. « Place libre » ou un tiret occupaient la
   * place d'une information sans en etre une.
   */
  it('n\'ecrit rien sur une place libre', () => {
    const { container } = render(<DrawTable group={makeGroup({ players: [], max_players: 2 })} />)
    const lignes = container.querySelectorAll('tbody tr')
    for (const ligne of lignes) {
      const cellules = ligne.querySelectorAll('td')
      const nom = cellules[0]
      const total = cellules[cellules.length - 1]
      // Rien du tout, pas meme la lettre : la rangee grise le dit deja.
      expect(nom.textContent!.trim()).toBe('')
      expect(total.textContent).toBe('')
      expect(total.className).toContain('bg-neutral-soft')
    }
  })

  it('respects max_players for number of slots', () => {
    render(<DrawTable group={makeGroup({ players: [], max_players: 3 })} />)
    expect(screen.getAllByText('A').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('B').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('C').length).toBeGreaterThanOrEqual(1)
  })

  it('uses group max_players for slot count', () => {
    render(<DrawTable group={makeGroup({ players: [], max_players: 6 })} />)
    expect(screen.getAllByText('F').length).toBeGreaterThanOrEqual(1)
  })

  it('expands slots when players exceed max_players', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'A', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'B', last_name: 'B' }),
      makePlayer({ id: 'p3', first_name: 'C', last_name: 'C' }),
    ]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)
    expect(screen.getAllByText('C').length).toBeGreaterThanOrEqual(1)
  })

  it('renders match cells with placeholder content when no matches provided', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} />)
    expect(screen.getAllByText('--:--').length).toBeGreaterThanOrEqual(1)
  })

  it('displays formatted date and time when match data is provided', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]
    const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', match_date: '2026-03-05', match_time: '19:30:00+00' })]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} />)
    expect(screen.getAllByText('05-mars').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('19:30').length).toBeGreaterThanOrEqual(1)
  })

  it('displays score when match has been played', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]
    const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', score: '3 - 1' })]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} />)
    expect(screen.getAllByText('3 - 1').length).toBeGreaterThanOrEqual(1)
  })

  it('finds match regardless of player1/player2 order', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]
    // Match stored with reversed player order
    const matches = [makeMatch({ player1_id: 'p2', player2_id: 'p1', match_date: '2026-04-10', match_time: '20:00:00+00' })]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} />)
    expect(screen.getAllByText('10-avr.').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('20:00').length).toBeGreaterThanOrEqual(1)
  })

  it('shows placeholder when match has no score yet', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'A' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'B' }),
    ]
    const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', score: null })]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} />)
    expect(screen.queryByText('3 - 1')).not.toBeInTheDocument()
  })

  // --- Scoring / Total column ---

  it('displays calculated points in Total column when scoringRules provided', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Dupont' }),
    ]
    const matches = [
      makeMatch({ player1_id: 'p1', player2_id: 'p2', winner_id: 'p1', score: '3-1' }),
    ]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} scoringRules={defaultRules} />)
    // Alice: 4 pts (3-1 win), Bob: 1 pt (3-1 loss)
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  /*
   * Le gagnant se dit par une pastille verte, le perdant par une pastille
   * neutre. Le texte vert d'avant se confondait avec la colonne des totaux,
   * elle aussi verte, et ne disait rien a qui ne compare pas les deux cases.
   */
  it('distingue la case du gagnant de celle du perdant', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Dupont' }),
    ]
    const matches = [makeMatch({ player1_id: 'p1', player2_id: 'p2', winner_id: 'p1', score: '3-1' })]
    const { container } = render(
      <DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} scoringRules={defaultRules} />,
    )
    const tons = [...container.querySelectorAll('[data-pastille-resultat]')]
      .map(e => e.getAttribute('data-pastille-resultat'))
    expect(tons).toContain('gagne')
    expect(tons).toContain('perdu')
  })

  it('highlights winner score in match cell', () => {
    const players = [
      makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin' }),
      makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Dupont' }),
    ]
    const matches = [
      makeMatch({ player1_id: 'p1', player2_id: 'p2', winner_id: 'p1', score: '3-1' }),
    ]
    render(<DrawTable group={makeGroup({ players, max_players: 2 })} matches={matches} scoringRules={defaultRules} />)
    // Score should be displayed in the cells
    expect(screen.getAllByText('3-1').length).toBeGreaterThanOrEqual(1)
  })

  // --- Ouverture de la fiche joueur ---

  describe('onSelectPlayer', () => {
    const players = [makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin' })]

    it('ouvre la fiche au clic sur le nom', () => {
      const onSelectPlayer = vi.fn()
      render(
        <DrawTable group={makeGroup({ players, max_players: 1 })} onSelectPlayer={onSelectPlayer} />
      )

      fireEvent.click(screen.getByRole('button', { name: /Alice Martin/ }))

      expect(onSelectPlayer).toHaveBeenCalledWith(players[0])
    })

    it('ouvre la fiche au clavier', () => {
      const onSelectPlayer = vi.fn()
      render(
        <DrawTable group={makeGroup({ players, max_players: 1 })} onSelectPlayer={onSelectPlayer} />
      )

      fireEvent.keyDown(screen.getByRole('button', { name: /Alice Martin/ }), { key: 'Enter' })

      expect(onSelectPlayer).toHaveBeenCalledTimes(1)
    })

    it('laisse le nom inerte sans callback', () => {
      // Les pages joueur reutilisent cette table en lecture seule : pas de
      // curseur main ni de role bouton trompeur.
      render(<DrawTable group={makeGroup({ players, max_players: 1 })} />)

      expect(screen.queryByRole('button', { name: /Alice Martin/ })).not.toBeInTheDocument()
    })

    it('ne rend pas cliquable une place vide', () => {
      const onSelectPlayer = vi.fn()
      render(
        <DrawTable group={makeGroup({ players, max_players: 3 })} onSelectPlayer={onSelectPlayer} />
      )

      // Une seule place occupee, donc un seul nom actionnable
      expect(screen.getAllByRole('button', { name: /Martin/ })).toHaveLength(1)
    })
  })

  /*
   * Un match dont l'heure est passee et dont personne n'a saisi le score.
   * Ces cases sont les seules du tableau qui demandent une action, et rien ne
   * les distinguait d'un match a venir : elles affichaient une date et une
   * heure comme les autres.
   *
   * Le meme ambre que le forfait, parce que c'est le meme message pour qui lit
   * le tableau, « il s'est passe quelque chose ici ». Mais aucun point n'est
   * accorde : `calculateGroupStandings` ignore les matchs sans vainqueur.
   */
  describe('match non joue', () => {
    const deuxJoueurs = makeGroup({
      players: [
        makePlayer({ id: 'p1', first_name: 'Alice', last_name: 'Martin' }),
        makePlayer({ id: 'p2', first_name: 'Bob', last_name: 'Durand' }),
      ],
    })

    const aVingtHeures = makeMatch({ match_date: '2026-03-05', match_time: '19:30:00+00' })

    /** L'horloge est deja fixee par le describe parent, on la deplace. */
    const a = (moment: string) => vi.setSystemTime(new Date(moment))

    it('affiche la date tant que le delai n est pas passe', () => {
      a('2026-03-05T20:59')
      render(<DrawTable group={deuxJoueurs} matches={[aVingtHeures]} scoringRules={defaultRules} />)

      expect(screen.getAllByText(/05\/03|5 mars/i).length).toBeGreaterThan(0)
    })

    it('remplace la date par un tiret ambre une fois le delai passe', () => {
      a('2026-03-05T21:01')
      const { container } = render(
        <DrawTable group={deuxJoueurs} matches={[aVingtHeures]} scoringRules={defaultRules} />,
      )

      /*
       * Contour et non fond plein : c'est la regle du dashboard, un fond dit
       * qu'un resultat est acquis, un contour qu'on attend encore. Un forfait
       * enregistre garde l'ambre plein, il rapporte des points.
       */
      const ambres = container.querySelectorAll('[data-pastille-resultat="nonJoue"]')
      expect(ambres.length).toBeGreaterThan(0)
      expect([...ambres].every(n => n.textContent === '-')).toBe(true)
      expect(container.querySelector('[data-pastille-resultat="absence"]')).toBeNull()
    })

    it('n accorde aucun point', () => {
      a('2026-03-05T21:01')
      render(<DrawTable group={deuxJoueurs} matches={[aVingtHeures]} scoringRules={defaultRules} />)

      const lignes = screen.getAllByText(/Martin|Durand/)[0].closest('tr')!
      const cellules = lignes.querySelectorAll('td')
      expect(cellules[cellules.length - 1].textContent).toBe('0')
    })

    it('laisse un score saisi tranquille', () => {
      a('2026-03-30T12:00')
      render(
        <DrawTable
          group={deuxJoueurs}
          matches={[makeMatch({ score: '3-1', winner_id: 'p1' })]}
          scoringRules={defaultRules}
        />,
      )

      expect(screen.getAllByText('3-1').length).toBeGreaterThan(0)
    })
  })
})
