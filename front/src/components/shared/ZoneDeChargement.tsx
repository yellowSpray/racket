import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/**
 * L'etat de chargement d'une page, d'une carte ou d'un dialogue : l'anneau au
 * centre de la place disponible, sans texte ni squelette. Decide par Tim le
 * 24 decembre, a la place des squelettes et des « Chargement... ».
 *
 * `petite` pour une carte ou un dialogue. Une zone dont le parent n'a pas de
 * hauteur la recoit par `className`.
 */
export function ZoneDeChargement({ petite = false, className }: { petite?: boolean; className?: string }) {
    return (
        <div className={cn("flex h-full w-full flex-1 items-center justify-center", className)}>
            <Spinner className={cn("text-muted-foreground", petite ? "size-6" : "size-8")} />
        </div>
    )
}
