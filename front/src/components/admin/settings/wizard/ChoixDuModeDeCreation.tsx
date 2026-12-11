import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { SparklesIcon, Settings01Icon, Award01Icon } from "hugeicons-react"

export type ModeDeCreation = "auto" | "manual" | "previous"

interface ChoixDuModeDeCreationProps {
    mode: ModeDeCreation
    onChange: (mode: ModeDeCreation) => void
    /** Le mode « Box précédent » n'existe que si la serie en a une. */
    avecSeriePrecedente: boolean
    /** Le bouton de validation du mode choisi, cale a droite. */
    action?: ReactNode
}

/**
 * Le choix du mode de creation des groupes, et la validation de ce mode.
 *
 * La ligne passe a la ligne : les trois modes font 290 px, et sur un telephone
 * il ne restait rien pour Valider, coupe au bord de l'ecran. Valider reste cale
 * a droite, sur sa propre ligne s'il le faut.
 *
 * Chaque mode dit s'il est choisi par `aria-pressed` : trois boutons dont un
 * seul est vert ne disaient rien a un lecteur d'ecran.
 *
 * Le mode choisi est un etat, pas une action : il se dit par un gris plein et
 * un texte noir, comme les pastilles de filtre des joueurs, et non par le vert
 * de la marque, que seul Valider garde.
 */
export function ChoixDuModeDeCreation({ mode, onChange, avecSeriePrecedente, action }: ChoixDuModeDeCreationProps) {
    const bouton = (valeur: ModeDeCreation, libelle: string, icone: ReactNode) => (
        <Button
            type="button"
            variant="outline"
            size="sm"
            className={mode === valeur ? "bg-muted text-foreground" : undefined}
            aria-pressed={mode === valeur}
            onClick={() => onChange(valeur)}
        >
            {icone}
            {libelle}
        </Button>
    )

    return (
        <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-2">
                {bouton("auto", "Auto", <SparklesIcon className="h-4 w-4" />)}
                {bouton("manual", "Manuel", <Settings01Icon className="h-4 w-4" />)}
                {avecSeriePrecedente && bouton("previous", "Box précédent", <Award01Icon className="h-4 w-4" />)}
            </div>
            {action && <div className="ml-auto">{action}</div>}
        </div>
    )
}
