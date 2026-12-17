import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartIncreaseIcon } from "hugeicons-react"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { PALIERS_ELO, situerElo } from "@/lib/elo"

interface EloCardProps {
    elo?: number
    className?: string
}

/**
 * La dalle Elo, refaite le 18 decembre sur la maquette A de Tim.
 *
 * La valeur en grand, le palier en clair et la distance au rang suivant, puis
 * l'echelle des cinq paliers, trois rangs chacun : les rangs franchis prennent
 * la teinte de leur palier, le rang courant est plus haut et cerne de noir.
 * Elle etait reduite a 20 px de large sur telephone et coupee a 1440.
 *
 * Les teintes viennent de `lib/elo`, pales : le palier qualifie, il n'appelle
 * pas a agir. La regle des paliers y vit aussi.
 */
export function EloCard({ elo, className = "" }: EloCardProps) {
    const situation = elo === undefined || elo === null ? null : situerElo(elo)

    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <ChartIncreaseIcon size={16} className="text-foreground" />
                    Elo
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-5">
                {!situation ? (
                    <EtatVide icone={ChartIncreaseIcon}>Aucun Elo pour l'instant</EtatVide>
                ) : (
                    <>
                        <div className="flex items-end justify-between gap-3">
                            <span className="text-[34px] leading-[0.9] font-extrabold tracking-tight tabular-nums">
                                {elo}
                            </span>
                            <div className="flex flex-col items-end gap-1.5 text-right">
                                <span className="inline-flex items-center gap-1.5 text-[15px] font-extrabold">
                                    <span
                                        aria-hidden
                                        className="size-3 rounded-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.14)]"
                                        style={{ background: PALIERS_ELO[situation.palier].teinte }}
                                    />
                                    {situation.libelle}
                                </span>
                                {situation.suivant && (
                                    <span className="text-xs text-muted-foreground">
                                        {`${situation.pointsAvantSuivant} points avant ${situation.suivant}`}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div data-echelle-elo className="grid grid-cols-5 gap-1">
                            {PALIERS_ELO.map((p, i) => {
                                const courant = i === situation.palier
                                return (
                                    <div key={p.nom} className="grid grid-cols-3 items-end gap-0.5">
                                        {[0, 1, 2].map(r => {
                                            const franchi = i < situation.palier || (courant && r <= situation.rang)
                                            const estCourant = courant && r === situation.rang
                                            return (
                                                <span
                                                    key={r}
                                                    data-rang
                                                    data-franchi={franchi || undefined}
                                                    data-courant={estCourant || undefined}
                                                    className={`block rounded-[2px] ${
                                                        estCourant ? "h-3 shadow-[0_0_0_1.5px_var(--color-foreground)]" : "h-1.5"
                                                    } ${franchi ? "" : "bg-muted"}`}
                                                    style={franchi ? { background: p.teinte } : undefined}
                                                />
                                            )
                                        })}
                                        <span
                                            data-palier-courant={courant || undefined}
                                            className={`col-span-3 mt-1.5 truncate text-[11px] ${
                                                courant ? "font-bold text-foreground" : "text-muted-foreground"
                                            }`}
                                        >
                                            {p.nom}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    )
}
