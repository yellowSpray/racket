import type { Ref } from "react"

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
 *
 * L'anneau est dessine ici, Hugeicons n'en a pas. Choisi par Tim le
 * 24 decembre pour le cadre seul ; l'application garde `Spinner`.
 */
export function ChargementDuCadre({ ref }: { ref?: Ref<HTMLDivElement> }) {
    return (
        <div ref={ref} className="min-h-screen bg-white">
            <div className="flex h-[min(100vh,800px)] items-center justify-center">
                <svg
                    role="status"
                    aria-label="Chargement"
                    viewBox="0 0 24 24"
                    fill="none"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    className="size-8 animate-spin"
                >
                    <circle cx="12" cy="12" r="9.5" className="stroke-border" />
                    <path d="M12 2.5A9.5 9.5 0 0 1 21.5 12" className="stroke-muted-foreground" />
                </svg>
            </div>
        </div>
    )
}
