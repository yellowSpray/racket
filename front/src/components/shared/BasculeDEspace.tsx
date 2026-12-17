import { Link, useLocation } from "react-router"
import { UserIcon, UserShield01Icon } from "hugeicons-react"
import { espaceAffiche, peutChangerDEspace, racineDeLEspace, type Espace } from "@/lib/espace"

/**
 * La bascule Admin / Joueur du header, a cote de l'avatar.
 *
 * Un admin qui joue dans les boxes a deux espaces. La bascule ne s'affiche que
 * pour lui : un joueur n'en a qu'un, et ne la voit jamais.
 *
 * DEUX LIENS ET NON DES ONGLETS. On change d'espace, donc de page, de barre
 * laterale et d'URL : c'est de la navigation. L'espace courant se lit sur l'URL
 * et porte `aria-current`, il n'y a aucun etat a tenir.
 *
 * LA FORME EST CELLE DES ONGLETS DES REGLAGES, pastille grise et fond clair
 * sous l'espace courant. Pas de vert : il reste la couleur des actions.
 *
 * TROIS FORMES SELON LA LARGEUR, mesurees dans le harnais :
 *
 *   sous 640       rien ici, la bascule vit dans le menu de l'avatar
 *   640 a 1279     deux pictogrammes, le nom en `sr-only` et en infobulle
 *   1280 et plus   les deux noms
 *
 * Le fil d'Ariane demande 387 px pour un evenement au nom de 17 lettres. Avec
 * les deux noms, la pastille fait 137 px et le fil serait coupe jusqu'a 1280.
 * Reduite a ses pictogrammes elle en fait 60, et le fil tient a partir de 768,
 * a 1024 aussi depuis que le champ de recherche y est passe de 192 a 160.
 * Entre 640 et 767 un nom long se coupe, « Mixed » tient des 670.
 *
 * Les pictogrammes : une silhouette avec un bouclier, une silhouette seule. La
 * raquette a ete essayee et ecartee : a 15 px, a cote du champ de recherche,
 * elle se lisait comme une loupe.
 */

const ENTREES: { espace: Espace; libelle: string; Icone: typeof UserShield01Icon }[] = [
    { espace: "admin", libelle: "Admin", Icone: UserShield01Icon },
    { espace: "joueur", libelle: "Joueur", Icone: UserIcon },
]

export function BasculeDEspace({ role }: { role: string | undefined | null }) {
    const { pathname } = useLocation()
    if (!peutChangerDEspace(role)) return null

    const courant = espaceAffiche(pathname, role)

    return (
        <nav
            data-bascule-espace
            aria-label="Changer d'espace"
            className="hidden h-8 shrink-0 items-center rounded-full bg-muted p-[3px] sm:flex"
        >
            {ENTREES.map(({ espace, libelle, Icone }) => {
                const actif = espace === courant
                return (
                    <Link
                        key={espace}
                        to={racineDeLEspace(espace)}
                        title={libelle}
                        aria-current={actif ? "page" : undefined}
                        className={`grid h-full min-w-[26px] place-items-center rounded-full px-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:px-3 ${
                            actif
                                ? "bg-background text-foreground shadow-sm"
                                : "text-foreground/70 hover:text-foreground"
                        }`}
                    >
                        <Icone size={15} strokeWidth={2} aria-hidden className="xl:hidden" />
                        <span data-libelle className="sr-only xl:not-sr-only">{libelle}</span>
                    </Link>
                )
            })}
        </nav>
    )
}
