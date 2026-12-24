import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChartIcon } from "hugeicons-react"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import type { Resultat } from "@/lib/resultatsDuJoueur"

export interface UserStats {
    total: number
    wins: number
    losses: number
    ratio: number
}

interface UserStatsCardProps {
    stats: UserStats
    /** Le numero de la serie affichee, ou null sans serie. */
    serie: number | null
    /** Un resultat par match du joueur, dans l'ordre du calendrier. */
    resultats: Resultat[]
    /** Ses derniers matchs joues, toutes series, le plus recent a la fin. */
    derniers?: Exclude<Resultat, "a-jouer">[]
    className?: string
}

/*
 * Le langage des resultats du tableau de box : un fond plein dit un resultat
 * acquis, vert clair pour une victoire, neutre pour une defaite ; un contour
 * dit qu'on attend. Memes teintes que la maquette du 17 decembre.
 */
const SEGMENT: Record<Resultat, string> = {
    victoire: "bg-[#CDEFDD] shadow-[inset_0_0_0_1px_#A9DFC3]",
    defaite: "bg-[#D9D9D9]",
    "a-jouer": "shadow-[inset_0_0_0_1px_#BDBDBD]",
}

/**
 * La dalle Statistiques, refaite le 18 decembre sur le bas de la maquette A
 * de Tim : les matchs de la serie en barre, puis les quatre chiffres. L'Elo,
 * qui partageait la maquette, vit dans sa propre dalle, `EloCard`.
 *
 * Les chiffres ne sont plus colores en vert, rouge et bleu : ce sont des
 * quantites, pas des alertes. Deux pastilles reprennent la teinte des
 * segments pour lier les victoires et les defaites a la barre.
 *
 * Dessous, depuis le 25 decembre, la forme du moment : les derniers matchs,
 * toutes series confondues, victoires en haut et defaites en bas.
 */
export function UserStatsCard({ stats, serie, resultats, derniers = [], className = "" }: UserStatsCardProps) {
    const joues = resultats.filter(r => r !== "a-jouer").length

    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <BarChartIcon size={16} className="text-foreground" />
                    Statistiques
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-5">
                {stats.total === 0 ? (
                    <EtatVide icone={BarChartIcon}>Aucun match dans cette série</EtatVide>
                ) : (
                    <>
                        <div>
                            <div className="mb-2 flex justify-between gap-3 text-xs text-muted-foreground">
                                <span>{serie !== null ? `Série ${serie}` : "Série"}</span>
                                <span>{`${joues} match${joues > 1 ? "s" : ""} joué${joues > 1 ? "s" : ""} sur ${resultats.length}`}</span>
                            </div>
                            <div className="grid auto-cols-fr grid-flow-col gap-[3px]">
                                {resultats.map((r, i) => (
                                    <span key={i} data-resultat={r} className={`block h-2 rounded-[2px] ${SEGMENT[r]}`} />
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-[repeat(4,auto)] justify-between gap-1.5">
                            <Chiffre valeur={stats.wins} nom="Victoires" pastille={SEGMENT.victoire} />
                            <Chiffre valeur={stats.losses} nom="Défaites" pastille={SEGMENT.defaite} />
                            <Chiffre valeur={`${stats.ratio} %`} nom="Ratio" />
                            <Chiffre valeur={stats.total} nom="Matchs" />
                        </div>
                    </>
                )}
                {derniers.length > 0 && <FormeDuMoment derniers={derniers} />}
            </CardContent>
        </Card>
    )
}

function FormeDuMoment({ derniers }: { derniers: Exclude<Resultat, "a-jouer">[] }) {
    const n = derniers.length
    const victoires = derniers.filter(r => r === "victoire").length
    const enMots = derniers.map(r => (r === "victoire" ? "victoire" : "défaite")).join(", ")

    return (
        <div className="border-t border-border pt-5">
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold">{n > 1 ? `Mes ${n} derniers matchs` : "Mon dernier match"}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{`${victoires} victoire${victoires > 1 ? "s" : ""}`}</span>
            </div>
            <div role="img" aria-label={`Du plus ancien au dernier : ${enMots}`} className="grid auto-cols-fr grid-flow-col gap-1">
                {derniers.map((r, i) => (
                    <span key={i} className="flex h-14 flex-col">
                        <span
                            data-dernier={r}
                            className={`block h-[26px] rounded-[3px] ${SEGMENT[r]} ${r === "defaite" ? "mt-auto" : ""}`}
                        />
                    </span>
                ))}
            </div>
            {n > 1 && (
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>Le plus ancien</span>
                    <span>Le dernier</span>
                </div>
            )}
        </div>
    )
}

function Chiffre({ valeur, nom, pastille }: { valeur: number | string; nom: string; pastille?: string }) {
    return (
        <div>
            <span className="block whitespace-nowrap text-[22px] leading-tight font-extrabold tabular-nums">{valeur}</span>
            <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
                {pastille && <span aria-hidden className={`size-2 rounded-[2px] ${pastille}`} />}
                {nom}
            </span>
        </div>
    )
}
