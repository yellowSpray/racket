import { useEvent } from "@/contexts/EventContext"

/**
 * Le titre des pages de tableaux, admin comme joueur : « Mixed - Série 4 ».
 *
 * Demande de Tim le 17 decembre, a la place de « Tableaux ». L'evenement et la
 * serie sont ceux du fil d'Ariane, lus dans `EventContext` : changer de serie
 * dans le fil change le titre, sans rien a ecouter de plus.
 *
 * Le tiret simple et non un point median, comme dans le titre de l'onglet.
 * Sans serie, l'evenement seul ; sans evenement, « Tableaux ».
 *
 * IL SE COUPE PLUTOT QUE DE DEBORDER. La ligne du titre passe a la ligne quand
 * elle manque de place, et un nom long y aurait renvoye les actions. Avec une
 * base nulle, le titre ne reclame rien au moment du partage : il prend ce que
 * les actions laissent, et l'infobulle le donne en entier.
 *
 * SEUL LE NOM DE L'EVENEMENT SE COUPE. C'est la serie qui change d'une semaine
 * a l'autre : coupe en bloc, le titre perdait « Série 4 » en premier, mesure a
 * 375 px sur un nom de 44 lettres. `whitespace-pre` garde l'espace de tete du
 * morceau de serie, qu'un element flexible avalerait.
 */
export function TitreDeSerie() {
    const { currentEvent, currentRound } = useEvent()

    if (!currentEvent) {
        return <h3 className="min-w-0 flex-1 basis-0 truncate text-lg font-semibold">Tableaux</h3>
    }

    const serie = currentRound ? ` - Série ${currentRound.round_number}` : ""

    return (
        <h3
            title={`${currentEvent.event_name}${serie}`}
            className="flex min-w-0 flex-1 basis-0 text-lg font-semibold"
        >
            <span data-evenement className="min-w-0 truncate">{currentEvent.event_name}</span>
            {serie && <span data-serie className="shrink-0 whitespace-pre">{serie}</span>}
        </h3>
    )
}
