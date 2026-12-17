/**
 * Les deux espaces de l'application, et qui peut passer de l'un a l'autre.
 *
 * Un admin qui joue dans les boxes est aussi un joueur : il gere le club d'un
 * cote, il consulte ses matchs de l'autre. Les routes `/user` lui sont
 * ouvertes depuis le debut, il ne lui manquait qu'un moyen d'y aller.
 *
 * L'ESPACE AFFICHE SE LIT SUR L'URL, PAS SUR LE ROLE. Le role dit ce qu'on a le
 * droit de voir, l'URL dit ou l'on est. Lire le role envoyait un admin en vue
 * joueur vers `/admin/profile` des qu'il touchait son avatar. Aucun etat n'est
 * donc stocke : changer d'espace, c'est suivre un lien.
 *
 * Un joueur n'a qu'un espace, quelle que soit l'URL.
 */

export type Espace = "admin" | "joueur"

const RACINES: Record<Espace, string> = {
    admin: "/admin",
    joueur: "/user",
}

/** Admin et superadmin, jamais un joueur. */
export function peutChangerDEspace(role: string | undefined | null): boolean {
    return role === "admin" || role === "superadmin"
}

function dans(pathname: string, racine: string): boolean {
    return pathname === racine || pathname.startsWith(`${racine}/`)
}

export function espaceAffiche(pathname: string, role: string | undefined | null): Espace {
    if (!peutChangerDEspace(role)) return "joueur"
    if (dans(pathname, RACINES.joueur)) return "joueur"
    return "admin"
}

export function racineDeLEspace(espace: Espace): string {
    return RACINES[espace]
}
