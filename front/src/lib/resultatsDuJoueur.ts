import type { Match } from "@/types/match"

export type Resultat = "victoire" | "defaite" | "a-jouer"

/**
 * Un resultat par match du joueur, dans l'ordre du calendrier : la barre de la
 * serie sur la dalle Statistiques. Un match sans vainqueur est a jouer, qu'il
 * soit futur ou passe sans score saisi.
 */
export function resultatsDuJoueur(matchs: Match[], joueurId: string): Resultat[] {
    return matchs
        .filter(m => m.player1_id === joueurId || m.player2_id === joueurId)
        .sort((a, b) => a.match_date.localeCompare(b.match_date) || (a.match_time ?? "").localeCompare(b.match_time ?? ""))
        .map(m => (!m.winner_id ? "a-jouer" : m.winner_id === joueurId ? "victoire" : "defaite"))
}
