/**
 * Le titre d'une etape d'un assistant, a poser sur `StepperTitle`.
 *
 * Sous 640 px, chaque etape se reduit a son numero et seule l'etape en cours
 * garde son titre : quatre ou cinq etapes titrees font de 380 a 660 px, plus
 * qu'un telephone, et le fil emportait le bouton Suivant hors du cadre. On sait
 * ou l'on est sans lire cinq mots qui ne tiennent pas.
 *
 * `StepperTitle` porte `data-state` : active, completed ou inactive.
 */
export const TITRE_ETAPE = "max-sm:hidden max-sm:data-[state=active]:block"
