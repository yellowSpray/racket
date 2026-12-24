import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChampionIcon } from "hugeicons-react"
import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import type { Bilan, Records } from "@/lib/recordsDuJoueur"

interface RecordsCardProps {
    records: Records
    loading?: boolean
    className?: string
}

interface Ligne {
    nom: string
    detail: string
    valeur: string | number
    unite: string
}

const pluriel = (n: number, mot: string) => `${mot}${n > 1 ? "s" : ""}`

/** « Série 4 », « Séries 3 et 4 », « Séries 2 à 4 ». */
function nomDesSeries(series: number[]): string {
    if (series.length === 0) return ""
    if (series.length === 1) return `Série ${series[0]}`
    return `Séries ${series[0]} ${series.length === 2 ? "et" : "à"} ${series[series.length - 1]}`
}

function ligneDeBilan(nom: string, b: Bilan): Ligne {
    const total = b.victoires + b.defaites
    return { nom, detail: b.nom, valeur: `${b.victoires}-${b.defaites}`, unite: `${total} ${pluriel(total, "match")}` }
}

function enLignes({ plusBattu, beteNoire, plusLongueSuite, plusBelleVictoire }: Records): Ligne[] {
    const lignes: Ligne[] = []
    if (plusBattu) lignes.push(ligneDeBilan("Le plus battu", plusBattu))
    if (beteNoire) lignes.push(ligneDeBilan("Bête noire", beteNoire))
    if (plusLongueSuite) lignes.push({
        nom: "Plus longue suite",
        detail: nomDesSeries(plusLongueSuite.series),
        valeur: plusLongueSuite.victoires,
        unite: pluriel(plusLongueSuite.victoires, "victoire"),
    })
    if (plusBelleVictoire) lignes.push({
        nom: "Plus belle victoire", detail: plusBelleVictoire.nom, valeur: plusBelleVictoire.elo, unite: "son Elo",
    })
    return lignes
}

/**
 * La dalle Mes records, sur la maquette F de Tim, le 25 decembre. Elle vivait
 * au bas de Statistiques dans la maquette ; il l'a voulue a part, la dalle
 * prenait presque un ecran de telephone a elle seule.
 *
 * Un record qui n'existe pas encore ne s'ecrit pas.
 */
export function RecordsCard({ records, loading = false, className = "" }: RecordsCardProps) {
    const lignes = enLignes(records)

    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <ChampionIcon size={16} className="text-foreground" />
                    Mes records
                    <span className="ml-auto text-xs font-normal text-muted-foreground">Toutes séries</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
                {lignes.length > 0 ? (
                    <ul aria-label="Mes records" className="flex flex-col">
                        {lignes.map(l => (
                            <li key={l.nom} className="flex min-h-14 items-center gap-3 border-b border-border last:border-b-0">
                                <div className="min-w-0 flex-1">
                                    <span className="block text-xs text-muted-foreground">{l.nom}</span>
                                    <span className="block text-sm leading-snug font-semibold break-words">{l.detail}</span>
                                </div>
                                <div className="shrink-0 text-right">
                                    <span className="block text-xl leading-tight font-extrabold tabular-nums">{l.valeur}</span>
                                    <span className="block text-xs text-muted-foreground">{l.unite}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : loading ? (
                    <ZoneDeChargement petite />
                ) : (
                    <EtatVide icone={ChampionIcon}>Aucun match joué pour l'instant</EtatVide>
                )}
            </CardContent>
        </Card>
    )
}
