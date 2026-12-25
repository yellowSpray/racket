/** D'où vient l'ensemble des inscrits affiché pour une série. */
export type RegistrationSource = "round" | "groups" | "event"

export interface RegistrationSources {
    /** Lignes `event_players` rattachées à cette série (round_id = série). */
    roundRegistrations: string[]
    /** Joueurs déjà placés dans les tableaux de cette série. */
    ownGroupMembers: string[]
    /** Les inscrits à l'événement, lignes `event_players` sans série. */
    eventRegistrations: string[]
}

export interface ResolvedRegistrations {
    ids: Set<string>
    source: RegistrationSource
    /**
     * Vrai quand l'ensemble affiché n'existe pas encore comme lignes rattachées
     * à la série. Il faut alors l'écrire, sinon retirer un joueur ne
     * supprimerait rien et il reviendrait au rechargement.
     */
    needsMaterialization: boolean
}

/**
 * Qui joue une série, par ordre de préférence des sources.
 *
 * 1. Les inscriptions rattachées à la série : la liste composée pour elle.
 * 2. Les tableaux de la série, s'ils existent déjà. Cas des séries composées
 *    avant que les inscriptions ne soient rattachées à une série.
 * 3. LES INSCRITS DE L'ÉVÉNEMENT, pour une série neuve. Un joueur s'inscrit à
 *    l'événement, qui continue de série en série, et il en part une fois :
 *    règle de Tim du 25 décembre.
 *
 * La troisième source était les tableaux de la série précédente. Un nouvel
 * inscrit n'arrivait donc jamais, et un joueur parti revenait. Les inscriptions
 * à l'événement avaient été écartées parce qu'elles mélangeaient deux
 * événements ; la migration 43 les a remises d'aplomb.
 */
export function resolveRegisteredIds(sources: RegistrationSources): ResolvedRegistrations {
    const pick = (): { ids: string[]; source: RegistrationSource } => {
        if (sources.roundRegistrations.length > 0) {
            return { ids: sources.roundRegistrations, source: "round" }
        }
        if (sources.ownGroupMembers.length > 0) {
            return { ids: sources.ownGroupMembers, source: "groups" }
        }
        return { ids: sources.eventRegistrations, source: "event" }
    }

    const { ids, source } = pick()
    const unique = new Set(ids)

    return {
        ids: unique,
        source,
        needsMaterialization: source !== "round" && unique.size > 0,
    }
}
