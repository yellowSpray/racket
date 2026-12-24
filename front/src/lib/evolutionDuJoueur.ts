import { buildPlayerHistory } from "@/lib/playerBoxHistory"

/** Le passage du joueur dans le box d'une serie. */
export interface PassageEnBox {
    round_id: string
    round_number: number
    start_date: string
    event_name: string
    group_name: string
}

/** Un match du joueur qui a un vainqueur. */
export interface MatchJoue {
    round_id: string
    player1_id: string
    player2_id: string
    winner_id: string | null
    score: string | null
}

export interface EtapeDEvolution {
    /** L'identifiant de la serie. */
    id: string
    serie: number
    event_name: string
    start_date: string
    wins: number
    losses: number
    total: number
    anecdote?: string
}

/** Son propre forfait ne compte pas, la regle de la dalle Statistiques. */
function estMonForfait(m: MatchJoue, joueurId: string): boolean {
    if (!m.score) return false
    return (m.score.startsWith("ABS") && m.player1_id === joueurId)
        || (m.score.endsWith("ABS") && m.player2_id === joueurId)
}

/**
 * Le parcours du joueur, serie par serie, de la plus ancienne a la plus
 * recente : ses victoires, ses defaites et le fait marquant de chacune.
 *
 * Une serie compte des qu'elle a commence, meme sans score saisi. Montee et
 * Descente disent un changement de box, le sens qu'elles ont partout ailleurs
 * dans l'application, et non un pourcentage de victoires.
 *
 * @param aujourdhui - date du jour, AAAA-MM-JJ
 */
export function evolutionDuJoueur(
    passages: PassageEnBox[], matchs: MatchJoue[], joueurId: string, aujourdhui: string,
): EtapeDEvolution[] {
    const commencees = passages
        .filter(p => p.start_date <= aujourdhui)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
    // Deja tries : le tri stable de `buildPlayerHistory` garde le meme ordre.
    const mouvements = buildPlayerHistory(commencees).map(h => h.movement)

    const etapes: EtapeDEvolution[] = commencees.map(p => {
        const comptes = matchs.filter(m => m.round_id === p.round_id && m.winner_id && !estMonForfait(m, joueurId))
        const wins = comptes.filter(m => m.winner_id === joueurId).length
        return {
            id: p.round_id,
            serie: p.round_number,
            event_name: p.event_name,
            start_date: p.start_date,
            wins,
            losses: comptes.length - wins,
            total: comptes.length,
        }
    })

    const meilleur = Math.max(0, ...etapes.map(e => e.wins))
    const faitMarquant = (e: EtapeDEvolution, i: number): string | undefined => {
        if (i === 0) return "Première série"
        if (e.total > 0 && e.losses === 0) return "Invaincu"
        if (mouvements[i] === "up") return "Montée"
        if (mouvements[i] === "down") return "Descente"
        if (e.wins > 0 && e.wins === meilleur) return "Meilleure série"
        if (e.wins > etapes[i - 1].wins) return "En progression"
        return undefined
    }

    return etapes.map((e, i) => ({ ...e, anecdote: faitMarquant(e, i) }))
}
