/**
 * Le titre d'une etape d'un assistant, a poser sur `StepperTitle`.
 *
 * Sous 640 px, chaque etape se reduit a son numero et seule l'etape en cours
 * garde son titre : quatre ou cinq etapes titrees font de 380 a 660 px, plus
 * qu'un telephone, et le fil emportait le bouton Suivant hors du cadre. On sait
 * ou l'on est sans lire cinq mots qui ne tiennent pas.
 *
 * L'etape en cours se lit sur le declencheur qui precede le titre,
 * `aria-selected`, et non sur `data-state` : le stepper marque « completed »
 * une etape terminee meme quand on y revient. En modification, ou toutes les
 * etapes sont terminees, aucun titre ne s'affichait.
 */
export const TITRE_ETAPE = "max-sm:hidden max-sm:[[aria-selected=true]~&]:block"
