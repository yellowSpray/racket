/**
 * La grille des tableaux de box, partagee par l'admin et le joueur.
 *
 * Sortie de `AdminDraws` le 17 decembre : la page joueur avait garde la grille
 * d'avant le 12 novembre, une, deux puis trois colonnes selon l'ecran, sans
 * plancher. Les deux pages montrent le meme `DrawTable` ; elles le rangent
 * desormais de la meme facon, et ne peuvent plus diverger.
 *
 * Le cadre integre, `EmbedDraws`, partage les paliers mais pas les pistes : voir
 * `GRILLE_DU_CADRE_INTEGRE` plus bas.
 *
 * DES PISTES A LA TAILLE D'UN TABLEAU, et autant que la colonne en porte.
 *
 * Un tableau de box mesure **519 px au minimum**, somme des planchers de ses
 * huit colonnes, et ne descend pas plus bas. En fractions, trois colonnes a
 * 1440 donnaient des pistes de 374 ; `useFitToWidth` reduisait alors le
 * tableau a 72 % puis s'arretait a son plancher de 0.6, et le reste partait en
 * barre de defilement. Rapetisse **et** coupe.
 *
 * Le nombre de pistes est fixe par palier, et non par `auto-fill`. `auto-fill`
 * comptait avec la taille **maximale** de la piste, alors 532 : quatre
 * tableaux lui demandaient 2200 px, et a 2175 il tombait a trois colonnes
 * alors que quatre tenaient a 526. Les paliers comptent avec le **plancher**,
 * 519, et 24 de gouttiere :
 *
 *   colonne      pistes
 *   < 1062         1      2 x 519 + 24
 *   1062-1604      2      3 x 519 + 48
 *   1605-2147      3      4 x 519 + 72
 *   >= 2148        4      plafond, decide le 12 novembre
 *
 * Container query et non `md:` ou `lg:` : la largeur qui compte est celle de
 * la colonne, qui depend de la barre laterale et de la barre de defilement,
 * pas de l'ecran.
 *
 * Le plancher est la taille du tableau sur desktop, le reste de la largeur
 * l'elargit : pistes en `1fr`, gouttiere fixe a 24. Decide le 12 novembre, et
 * ca retourne l'arbitrage du 14 septembre qui plafonnait le tableau a 532. Un
 * espace vide entre les colonnes se lisait moins bien qu'un tableau plus
 * large. Le `min(100%, 519px)` de la piste unique evite le debordement sous
 * 519.
 *
 * Les classes sont ecrites en entier, Tailwind ne lit que ce qu'il voit.
 */

/** Le conteneur que la grille interroge. Il enveloppe la grille, pas l'inverse. */
export const CONTENEUR_DES_TABLEAUX = "@container/tableaux"

export const GRILLE_DES_TABLEAUX =
    "grid gap-6 grid-cols-[minmax(min(100%,519px),1fr)] @min-[1062px]/tableaux:grid-cols-[repeat(2,minmax(519px,1fr))] @min-[1605px]/tableaux:grid-cols-[repeat(3,minmax(519px,1fr))] @min-[2148px]/tableaux:grid-cols-[repeat(4,minmax(519px,1fr))]"

/**
 * La grille du cadre integre, decidee le 24 decembre.
 *
 * Le cadre se pose sur n'importe quel site public, sans connaitre la largeur
 * qu'on lui donne. Il compte donc ses colonnes comme l'admin, sur sa propre
 * largeur, mais **plafonne chaque tableau a 700 px** : sur un site de 1000 px,
 * un tableau seul en `1fr` s'etirait d'un bord a l'autre, pour des cases qui
 * portent trois caracteres.
 *
 * Le plafond est aussi ce qui permet de centrer. Des pistes en `1fr` prennent
 * toute la place et rendent `justify-center` sans effet ; or tout est centre
 * dans le cadre, le logo du club, le titre, la navigation entre series.
 *
 * La gouttiere est a 16 et non 24, le cadre n'a pas les marges d'une page. Les
 * seuils restent ceux de l'admin : ils comptent 24, donc ils passent a 16.
 */
export const GRILLE_DU_CADRE_INTEGRE =
    "grid justify-center gap-4 grid-cols-[minmax(min(100%,519px),700px)] @min-[1062px]/tableaux:grid-cols-[repeat(2,minmax(519px,700px))] @min-[1605px]/tableaux:grid-cols-[repeat(3,minmax(519px,700px))] @min-[2148px]/tableaux:grid-cols-[repeat(4,minmax(519px,700px))]"
