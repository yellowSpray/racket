import type { Ref } from "react"
import { Spinner } from "@/components/ui/spinner"

/**
 * Le chargement du cadre integre : un spinner au centre, rien d'autre.
 *
 * Il sert aux trois attentes qui se suivent, la session, le code de la page
 * et les tableaux : le visiteur n'en voit qu'une.
 *
 * `min-h-screen` garde au cadre la hauteur qu'il a deja. Au changement de
 * serie, une ligne de chargement le repliait, et la page du club sautait.
 *
 * Le spinner se centre dans les 800 premiers pixels, la hauteur de depart de
 * l'iframe : au milieu d'un cadre de 3000 px, il tomberait hors de l'ecran.
 */
export function ChargementDuCadre({ ref }: { ref?: Ref<HTMLDivElement> }) {
    return (
        <div ref={ref} className="min-h-screen bg-white">
            <div className="flex h-[min(100vh,800px)] items-center justify-center">
                <Spinner aria-label="Chargement" className="size-8 text-muted-foreground" />
            </div>
        </div>
    )
}
