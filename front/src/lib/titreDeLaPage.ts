/**
 * Le titre de l'onglet du navigateur, d'apres le chemin.
 *
 * Il disait « Racket Fest » sur toutes les pages : dix onglets ouverts, dix
 * fois le meme mot. Il dit desormais ou l'on est.
 *
 * LA MARQUE D'ABORD, LA PAGE ENSUITE, SEPAREES PAR UN TIRET SIMPLE :
 * « Racket Fest - Tableaux ». Choix de Tim le 17 decembre, qui ne veut pas de
 * point median. La premiere version mettait la page devant, parce que le
 * navigateur coupe la fin du titre quand les onglets se resserrent : sur une
 * barre tres chargee, c'est donc la page qui part la premiere.
 *
 * L'ESPACE NE SE DIT PAS. « Joueur » s'intercalait entre la marque et la page
 * pour l'admin qui a les deux espaces ouverts ; Tim l'a retire le 17 decembre.
 * Tableaux et Mon profil portent donc le meme titre des deux cotes.
 *
 * Les noms sont ceux de la barre laterale et des titres de page, pour que
 * l'onglet et l'ecran disent la meme chose. La serie n'a pas son numero : il
 * vient de la base, et le titre se calcule sur le seul chemin.
 */

const MARQUE = "Racket Fest"
const SEPARATEUR = " - "

const ADMIN: Record<string, string> = {
    "": "Dashboard",
    draws: "Tableaux",
    matches: "Matchs",
    players: "Joueurs",
    email: "Email",
    settings: "Réglages",
    onboarding: "Bienvenue",
    profile: "Mon profil",
}

const JOUEUR: Record<string, string> = {
    "": "Accueil",
    draws: "Tableaux",
    discover: "Découvrir",
    rankings: "Classement",
    messages: "Messages",
    settings: "Paramètres",
    profile: "Mon profil",
}

function avecMarque(...morceaux: string[]): string {
    return [MARQUE, ...morceaux].join(SEPARATEUR)
}

export function titreDeLaPage(pathname: string): string {
    const segments = pathname.split("/").filter(Boolean)
    const [espace, page = "", ...reste] = segments

    if (espace === "admin") {
        // settings/events/:eventId/rounds/new  ou  .../rounds/:roundId
        if (page === "settings" && reste[0] === "events" && reste[2] === "rounds" && reste[3]) {
            return avecMarque(reste[3] === "new" ? "Nouvelle série" : "Série")
        }
        if (reste.length === 0 && page in ADMIN) return avecMarque(ADMIN[page])
        return MARQUE
    }

    if (espace === "user") {
        if (reste.length === 0 && page in JOUEUR) return avecMarque(JOUEUR[page])
        return MARQUE
    }

    if (espace === "auth") {
        if (!page) return avecMarque("Connexion")
        if (page === "reset-password" && reste.length === 0) return avecMarque("Nouveau mot de passe")
        return MARQUE
    }

    if (espace === "events" && page === "join") return avecMarque("Invitation")

    return MARQUE
}
