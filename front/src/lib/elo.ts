/**
 * L'Elo en paliers : cinq paliers de 400 points, trois rangs chacun, de
 * Gris I a Rouge III. Regle reprise d'`EloCard`, qui la portait seule, et
 * sortie ici le 18 decembre pour que la dalle dise aussi la distance au rang
 * suivant et dessine l'echelle.
 *
 * LES TEINTES SONT PALES. Le palier qualifie le joueur, il n'appelle pas a
 * agir : le vert de la marque, `#66DEA6`, reste celui des actions. Teintes de
 * la maquette du 17 decembre.
 */

export const PALIERS_ELO = [
    { nom: "Gris",  min: 0,    teinte: "#D4D4D4" },
    { nom: "Bleu",  min: 400,  teinte: "#BFD7F6" },
    { nom: "Vert",  min: 800,  teinte: "#BEEBD3" },
    { nom: "Ambre", min: 1200, teinte: "#F6DDA9" },
    { nom: "Rouge", min: 1600, teinte: "#F4C2C2" },
] as const

const LARGEUR_PALIER = 400
const LARGEUR_RANG = LARGEUR_PALIER / 3
const CHIFFRES = ["I", "II", "III"] as const

export interface SituationElo {
    /** Index dans `PALIERS_ELO`. */
    palier: number
    /** 0, 1 ou 2. */
    rang: number
    libelle: string
    /** Le rang suivant, ou null en Rouge III. */
    suivant: string | null
    pointsAvantSuivant: number | null
}

function libelle(palier: number, rang: number) {
    return `${PALIERS_ELO[palier].nom} ${CHIFFRES[rang]}`
}

export function situerElo(elo: number): SituationElo {
    let palier = 0
    PALIERS_ELO.forEach((p, i) => { if (elo >= p.min) palier = i })

    const dansLePalier = elo - PALIERS_ELO[palier].min
    const rang = Math.min(2, Math.floor(dansLePalier / LARGEUR_RANG))

    const dernier = palier === PALIERS_ELO.length - 1 && rang === 2
    if (dernier) {
        return { palier, rang, libelle: libelle(palier, rang), suivant: null, pointsAvantSuivant: null }
    }

    const seuil = PALIERS_ELO[palier].min + (rang + 1) * LARGEUR_RANG
    const suivant = rang < 2 ? libelle(palier, rang + 1) : libelle(palier + 1, 0)

    return {
        palier, rang, libelle: libelle(palier, rang), suivant,
        pointsAvantSuivant: Math.max(1, Math.ceil(seuil - elo)),
    }
}
