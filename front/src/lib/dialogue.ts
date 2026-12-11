/**
 * Le gabarit commun des dialogues, a poser sur `DialogContent`.
 *
 * LA PISTE DE LA GRILLE SE RETRECIT SOUS SON CONTENU. `DialogContent` est une
 * grille a une piste, et une piste `auto` prend la largeur minimale de ce
 * qu'elle contient : un bloc de code sans retour a la ligne ou un fil d'etapes
 * l'elargissait au-dela du dialogue, qui coupait alors son contenu a droite.
 * `minmax(0, 1fr)` la borne au dialogue, et c'est le contenu large qui defile
 * dans sa propre boite.
 *
 * LA HAUTEUR EST BORNEE A L'ECRAN, le reste defile. A 320 x 568 le dialogue
 * de score depassait de 24 px en haut, a 375 x 667 celui de l'integration de
 * 31 px, sans moyen d'atteindre leur titre. `dvh` et non `vh` : sur un
 * telephone, la barre d'adresse qui apparait et disparait ne fait pas sauter
 * le bas du dialogue sous l'ecran.
 *
 * Pas dans `components/ui/dialog.tsx` : les fichiers shadcn ne s'editent pas a
 * la main.
 */
export const DIALOGUE = "grid-cols-[minmax(0,1fr)] max-h-[calc(100dvh-2rem)] overflow-y-auto"
