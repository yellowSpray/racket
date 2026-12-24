import { PageSkeleton } from "@/components/shared/skeletons/PageSkeleton"
import { ChargementDuCadre } from "@/pages/embed/ChargementDuCadre"

/**
 * Composant de chargement plein écran (auth, routes, suspense).
 * Pour les skeletons spécifiques aux pages, utiliser les composants dans skeletons/.
 *
 * Le cadre intégré a le sien : il vit dans le site d'un club, la coquille de
 * l'application n'a rien à y faire. L'adresse se lit sur `window`, parce que
 * `AuthProvider` affiche cet écran hors du routeur.
 */
const Loading = () => {
    if (window.location.pathname.startsWith("/embed/")) return <ChargementDuCadre />

    return <PageSkeleton />
}

export default Loading
