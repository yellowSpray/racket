import { Button } from "@/components/ui/button"
import { ArrowLeftRightIcon, Delete02Icon } from "hugeicons-react"
import { ACTION_DE_PAGE, ACTION_ROUGE } from "@/lib/actionPage"

interface ActionsDesGroupesProps {
    /** Nombre de groupes de la serie, annonce a gauche. */
    nombre: number
    onGerer: () => void
    onSupprimer: () => void
    /** Pendant un enregistrement : la suppression attend. */
    desactive?: boolean
}

/**
 * Le compte des groupes et leurs deux actions, en tete de la section Tableaux.
 *
 * Gabarit des actions de page, comme sur les tableaux, les joueurs et les
 * matchs : pictogramme seul sous 640 px, libelle au-dessus, contour neutre au
 * repos. Les deux boutons et le compte faisaient 410 px : sur un telephone le
 * compte passait sur trois lignes et Supprimer sortait de l'ecran.
 *
 * Supprimer prend le rouge au survol seulement, c'est la seule action
 * irreversible de la section.
 */
export function ActionsDesGroupes({ nombre, onGerer, onSupprimer, desactive }: ActionsDesGroupesProps) {
    const pluriel = nombre > 1
    return (
        <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
                {nombre} groupe{pluriel ? "s" : ""} créé{pluriel ? "s" : ""}
            </p>
            <div className="flex shrink-0 gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onGerer}
                    aria-label="Gérer les groupes"
                    title="Gérer les groupes"
                    className={ACTION_DE_PAGE}
                >
                    <ArrowLeftRightIcon size={16} strokeWidth={2} />
                    <span className="sr-only sm:not-sr-only">Gérer les groupes</span>
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onSupprimer}
                    disabled={desactive}
                    aria-label="Supprimer les groupes"
                    title="Supprimer les groupes"
                    className={`${ACTION_DE_PAGE} ${ACTION_ROUGE}`}
                >
                    <Delete02Icon size={16} strokeWidth={2} />
                    <span className="sr-only sm:not-sr-only">Supprimer</span>
                </Button>
            </div>
        </div>
    )
}
