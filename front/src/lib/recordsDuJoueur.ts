import type { Resultat } from "@/lib/resultatsDuJoueur"

export interface Adversaire {
    id: string
    nom: string
    elo: number | null
}

/** Un match termine du joueur, toutes series confondues. */
export interface MatchPasse {
    id: string
    player1_id: string
    player2_id: string
    winner_id: string | null
    score: string | null
    match_date: string
    match_time: string | null
    /** Le numero de la serie, ou null si elle n'est pas connue. */
    serie: number | null
    /** null quand la fiche de l'adversaire n'est pas lisible. */
    adversaire: Adversaire | null
}

export interface Bilan {
    nom: string
    victoires: number
    defaites: number
}

export interface Records {
    plusBattu: Bilan | null
    beteNoire: Bilan | null
    plusLongueSuite: { victoires: number; series: number[] } | null
    plusBelleVictoire: { nom: string; elo: number } | null
}

/**
 * Les matchs vraiment joues, du plus ancien au plus recent. Un forfait donne un
 * vainqueur et des points, mais personne n'a battu personne.
 */
function matchsJoues(matchs: MatchPasse[]): MatchPasse[] {
    return matchs
        .filter(m => m.winner_id && !m.score?.includes("ABS") && m.score !== "WO")
        .sort((a, b) =>
            a.match_date.localeCompare(b.match_date) || (a.match_time ?? "").localeCompare(b.match_time ?? ""))
}

/** Les derniers resultats du joueur, le plus recent a la fin. */
export function derniersResultats(matchs: MatchPasse[], joueurId: string, combien: number): Exclude<Resultat, "a-jouer">[] {
    return matchsJoues(matchs)
        .slice(-combien)
        .map(m => (m.winner_id === joueurId ? "victoire" : "defaite"))
}

/**
 * Les records du joueur, toutes series confondues.
 *
 * A egalite de victoires, le plus battu est celui qui a pris le moins de
 * matchs, puis le plus recent ; meme regle, inversee, pour la bete noire. La
 * plus belle victoire se mesure a l'Elo d'aujourd'hui, pas a celui du jour du
 * match, qu'il faudrait reconstituer.
 */
export function recordsDuJoueur(matchs: MatchPasse[], joueurId: string): Records {
    const bilans = new Map<string, Bilan>()
    let plusBelleVictoire: Records["plusBelleVictoire"] = null
    let plusLongueSuite: Records["plusLongueSuite"] = null
    let suite: { victoires: number; series: number[] } = { victoires: 0, series: [] }

    for (const m of matchsJoues(matchs)) {
        const gagne = m.winner_id === joueurId

        if (gagne) {
            const nouvelle = m.serie !== null && !suite.series.includes(m.serie)
            suite = { victoires: suite.victoires + 1, series: nouvelle ? [...suite.series, m.serie!] : suite.series }
            if (suite.victoires >= (plusLongueSuite?.victoires ?? 0)) plusLongueSuite = suite
        } else {
            suite = { victoires: 0, series: [] }
        }

        const a = m.adversaire
        if (!a) continue
        const bilan = bilans.get(a.id) ?? { nom: a.nom, victoires: 0, defaites: 0 }
        // Retire puis remis : l'ordre de la table suit le dernier match joue.
        bilans.delete(a.id)
        bilans.set(a.id, {
            ...bilan,
            victoires: bilan.victoires + (gagne ? 1 : 0),
            defaites: bilan.defaites + (gagne ? 0 : 1),
        })
        if (gagne && a.elo !== null && a.elo >= (plusBelleVictoire?.elo ?? 0)) {
            plusBelleVictoire = { nom: a.nom, elo: a.elo }
        }
    }

    // Du plus recent au plus ancien : le tri, stable, garde le plus recent devant.
    const recents = [...bilans.values()].reverse()
    const premier = (cle: "victoires" | "defaites", autre: "victoires" | "defaites") =>
        recents.filter(b => b[cle] > 0).sort((x, y) => y[cle] - x[cle] || x[autre] - y[autre])[0] ?? null

    return {
        plusBattu: premier("victoires", "defaites"),
        beteNoire: premier("defaites", "victoires"),
        plusLongueSuite,
        plusBelleVictoire,
    }
}
