import type { ReactNode } from "react"
import type { Clock01Icon } from "hugeicons-react"

/** Le type d'un pictogramme hugeicons : la bibliotheque n'exporte pas ses props. */
type Pictogramme = typeof Clock01Icon

/**
 * L'etat vide des cartes du tableau de bord joueur : un pictogramme et une
 * phrase, au centre de la carte.
 *
 * Chaque carte avait le sien, et aucun ne se ressemblait : texte en `text-xs`
 * sur Evolution et `text-sm` ailleurs, pictogramme de 28 ou 32 px, ecart de 8
 * ou 12 px, et un `py-8` qui les collait en haut de la carte, si bien qu'une
 * grande carte vide montrait sa phrase dans son premier quart. Reunis le
 * 17 decembre, a la demande de Tim.
 *
 * CENTRE DANS TOUTE LA HAUTEUR. `flex-1` quand la carte range son contenu en
 * colonne, `h-full` quand elle le pose en bloc : les deux cas existent.
 *
 * LE GRIS DU SYSTEME, PAS `text-gray-400`. Celui-ci donnait 2.5 pour 1 sur le
 * fond des cartes, sous les 4.5 demandes pour du texte. `--muted-foreground`
 * les passe depuis sa correction du 12 septembre.
 */
export function EtatVide({ icone: Icone, children }: { icone: Pictogramme; children: ReactNode }) {
    return (
        <div
            data-etat-vide
            className="flex h-full w-full flex-1 flex-col items-center justify-center gap-3 text-center"
        >
            <Icone size={28} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            <p className="text-sm text-balance text-muted-foreground">{children}</p>
        </div>
    )
}
