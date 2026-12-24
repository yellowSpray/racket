import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { ChargementDuCadre } from "@/pages/embed/ChargementDuCadre"

/**
 * Le chargement d'un ecran entier : session, routes, code d'une page.
 *
 * Le cadre intégré a le sien, qui garde la hauteur de l'iframe. L'adresse se
 * lit sur `window`, parce que `AuthProvider` affiche cet écran hors du routeur.
 */
const Loading = () => {
    if (window.location.pathname.startsWith("/embed/")) return <ChargementDuCadre />

    return <ZoneDeChargement />
}

export default Loading
