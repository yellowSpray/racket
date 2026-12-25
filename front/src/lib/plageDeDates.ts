/**
 * « 11 janv. au 2 mars », ou en version longue « 11 janvier au 2 mars 2027 ».
 *
 * Midi et non minuit : une date seule se lit en temps universel, et tombait la
 * veille a l'ouest de Greenwich.
 */
export function plageDeDates(debut: string, fin: string, { longue = false }: { longue?: boolean } = {}): string {
    const jour = (date: string, annee: boolean) =>
        new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: longue ? "long" : "short",
            year: annee ? "numeric" : undefined,
        })
    if (debut === fin) return jour(fin, longue)
    const memeAnnee = debut.slice(0, 4) === fin.slice(0, 4)
    return `${jour(debut, longue && !memeAnnee)} au ${jour(fin, longue)}`
}
