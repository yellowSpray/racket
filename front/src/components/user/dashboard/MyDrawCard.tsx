import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { LayoutTable02Icon } from "hugeicons-react"
import { DrawTable } from "@/components/admin/draws/DrawTable"
import type { Group } from "@/types/draw"
import type { Match } from "@/types/match"
import type { ScoringSource } from "@/lib/effectiveRules"

interface MyDrawCardProps {
    myGroup: Group | null
    matches: Match[]
    scoringRules?: ScoringSource
    className?: string
}

export function MyDrawCard({ myGroup, matches, scoringRules, className }: MyDrawCardProps) {
    const groupMatches = myGroup
        ? matches.filter(m => m.group_id === myGroup.id)
        : []

    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <LayoutTable02Icon size={16} className="text-foreground" />
                    Mon tableau
                    {myGroup && (
                        <span className="text-xs text-muted-foreground font-normal ml-1">
                            {myGroup.group_name}
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 h-full">
                {myGroup ? (
                    <DrawTable
                        group={myGroup}
                        matches={groupMatches}
                        scoringRules={scoringRules}
                    />
                ) : (
                    <EtatVide icone={LayoutTable02Icon}>Vous n'êtes dans aucun tableau</EtatVide>
                )}
            </CardContent>
        </Card>
    )
}
