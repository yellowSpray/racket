import { useState } from "react"
import { ViewIcon, ViewOffSlashIcon } from "hugeicons-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/**
 * Un champ de mot de passe qu'on peut relire.
 *
 * Masque, il cache aussi ce que le telephone a rempli tout seul : l'ancien mot
 * de passe enregistre passait pour celui qu'on venait de choisir.
 *
 * Montre, le champ devient du texte ordinaire. Les trois attributs de saisie
 * empechent le telephone d'y mettre une majuscule ou de le corriger.
 */
export function ChampMotDePasse({ className, disabled, ...props }: Omit<React.ComponentProps<"input">, "type">) {
    const [visible, setVisible] = useState(false)
    const Icone = visible ? ViewOffSlashIcon : ViewIcon

    return (
        <div className="relative">
            <Input
                {...props}
                type={visible ? "text" : "password"}
                disabled={disabled}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={cn("pr-11", className)}
            />
            <button
                type="button"
                disabled={disabled}
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                // Le champ garde le foyer, et le telephone son clavier.
                onMouseDown={e => e.preventDefault()}
                onClick={() => setVisible(v => !v)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
            >
                <Icone size={18} aria-hidden="true" />
            </button>
        </div>
    )
}
