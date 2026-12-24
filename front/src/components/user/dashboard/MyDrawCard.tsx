import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { LayoutTable02Icon } from "hugeicons-react"
import { DrawTable } from "@/components/admin/draws/DrawTable"
import { calculateGroupStandings } from "@/lib/rankingEngine"
import { DEFAULT_SCORE_POINTS, type ScoringSource } from "@/lib/effectiveRules"
import type { Group } from "@/types/draw"
import type { Match } from "@/types/match"

interface MyDrawCardProps {
    myGroup: Group | null
    matches: Match[]
    myId: string
    scoringRules?: ScoringSource
    className?: string
}

const BAREME_PAR_DEFAUT: ScoringSource = { score_points: [...DEFAULT_SCORE_POINTS] }

/**
 * La dalle Mon tableau : le classement du box, puis le tableau complet.
 *
 * Refaite le 18 decembre a la demande de Tim, qui voulait les deux en meme
 * temps : le classement se lit d'un coup d'oeil, le tableau dit qui a battu
 * qui et quand on joue. Le classement vient de `calculateGroupStandings`, la
 * meme regle que le tableau, donc les deux ne se contredisent jamais.
 *
 * SUR TELEPHONE, DEUX BLOCS, a la demande de Tim le 25 decembre : la tuile ne
 * porte que le classement, et le tableau en sort pour prendre toute la largeur
 * de l'ecran. A partir de 1024 px, ou la page devient une grille, l'ensemble
 * prend le cadre de la tuile et la tuile perd le sien : rien n'y change.
 *
 * LE TABLEAU GARDE SA FORME ET GLISSE DANS SA BOITE. `DrawTable` reduit
 * d'abord sa taille pour tenir, jusqu'a son plancher ; au-dela, il defile au
 * doigt sans emmener la page.
 *
 * La ligne du joueur se dit par le gris plein et la graisse, comme tout etat
 * courant de l'application : le vert reste celui des actions.
 */
export function MyDrawCard({ myGroup, matches, myId, scoringRules, className = "" }: MyDrawCardProps) {
    const matchsDuBox = useMemo(
        () => (myGroup ? matches.filter(m => m.group_id === myGroup.id) : []),
        [matches, myGroup]
    )

    const classement = useMemo(() => {
        if (!myGroup) return []
        return calculateGroupStandings(
            matchsDuBox, myGroup.id, myGroup.group_name,
            myGroup.players ?? [], scoringRules ?? BAREME_PAR_DEFAUT
        ).standings
    }, [matchsDuBox, myGroup, scoringRules])

    return (
        <div className={`${className} flex flex-col gap-4 lg:gap-5 lg:rounded-xl lg:border lg:bg-card lg:py-6`}>
            <Card className="lg:border-0 lg:py-0">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                        <LayoutTable02Icon size={16} className="text-foreground" />
                        {myGroup && <span className="lg:hidden">Classement</span>}
                        <span className={myGroup ? "hidden lg:inline" : undefined}>Mon tableau</span>
                        {myGroup && (
                            <span className="ml-auto text-xs font-normal text-muted-foreground">
                                {myGroup.group_name}
                            </span>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                    {!myGroup ? (
                        <EtatVide icone={LayoutTable02Icon}>Vous n'êtes dans aucun tableau</EtatVide>
                    ) : (
                        <ol aria-label="Classement du box" className="flex flex-col">
                            {classement.map(ligne => {
                                const moi = ligne.playerId === myId
                                return (
                                    <li
                                        key={ligne.playerId}
                                        aria-current={moi ? "true" : undefined}
                                        className={`flex min-h-11 items-center gap-3 border-b border-border px-2 text-sm last:border-b-0 ${
                                            moi ? "rounded-md border-transparent bg-muted font-semibold" : ""
                                        }`}
                                    >
                                        <span className="w-4 shrink-0 text-center text-muted-foreground tabular-nums">{ligne.rank}</span>
                                        <span className="min-w-0 flex-1 truncate">{ligne.playerName}</span>
                                        <span className="shrink-0 tabular-nums">
                                            <span className="font-bold">{ligne.points}</span>
                                            <span className="text-xs font-normal text-muted-foreground"> pts</span>
                                        </span>
                                    </li>
                                )
                            })}
                        </ol>
                    )}
                </CardContent>
            </Card>
            {myGroup && (
                <div className="overflow-x-auto max-lg:[&_*]:[scrollbar-width:none] lg:mx-5 lg:px-1 lg:pb-1">
                    <DrawTable group={myGroup} matches={matchsDuBox} scoringRules={scoringRules} afficherTelephone telephoneEnLien />
                </div>
            )}
        </div>
    )
}
