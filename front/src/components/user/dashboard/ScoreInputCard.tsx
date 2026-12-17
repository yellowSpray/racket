import React, { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TaskEdit01Icon, Location01Icon, PencilEdit01Icon, Tick02Icon, Cancel01Icon } from "hugeicons-react"
import { getOpponentName, getMatchResult, getMyScore } from "@/lib/matchUtils"
import type { Match } from "@/types/match"

interface ScoreInputCardProps {
    upcoming: Match[]
    played: Match[]
    myId: string
    className?: string
    onSubmitScore?: (matchId: string, playerId: string, score: string) => Promise<"confirmed" | "pending" | "conflict" | false>
}

const SCORE_OPTIONS = ["3-0", "3-1", "3-2", "2-3", "1-3", "0-3", "ABS"]

export function ScoreInputCard({ upcoming, played, myId, className, onSubmitScore }: ScoreInputCardProps) {
    const total = upcoming.length + played.length
    const [editMode, setEditMode] = useState(false)
    const [pendingScores, setPendingScores] = useState<Map<string, string>>(new Map())
    const [saving, setSaving] = useState(false)

    const needsInput = upcoming.filter(m => !m.pending_score_p1 && !m.pending_score_p2).length

    const handleScoreChange = (matchId: string, score: string) => {
        setPendingScores(prev => {
            const next = new Map(prev)
            if (score) next.set(matchId, score)
            else next.delete(matchId)
            return next
        })
    }

    const handleSave = async () => {
        if (!onSubmitScore || pendingScores.size === 0) return
        setSaving(true)

        for (const [matchId, score] of pendingScores.entries()) {
            await onSubmitScore(matchId, myId, score)
        }

        setPendingScores(new Map())
        setEditMode(false)
        setSaving(false)
    }

    const handleCancel = () => {
        setPendingScores(new Map())
        setEditMode(false)
    }

    // Tous les matchs triés par date
    const allMatches = [...upcoming, ...played]
        .sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime())

    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <TaskEdit01Icon size={16} className="text-foreground" />
                    Mes matchs
                    {needsInput > 0 && !editMode && (
                        <span className="flex items-center justify-center size-5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                            +{needsInput}
                        </span>
                    )}
                    <div className="flex items-center gap-2 ml-auto">
                        {onSubmitScore && (
                            editMode ? (
                                <div className="flex items-center gap-1">
                                    <Button variant="icon" size="icon" onClick={handleCancel} disabled={saving} aria-label="Annuler la saisie" title="Annuler la saisie">
                                        <Cancel01Icon />
                                    </Button>
                                    <Button size="icon" onClick={handleSave} disabled={saving || pendingScores.size === 0} aria-label="Enregistrer les scores" title="Enregistrer les scores">
                                        <Tick02Icon />
                                    </Button>
                                </div>
                            ) : (
                                <Button variant="icon" size="icon" onClick={() => setEditMode(true)} aria-label="Saisir un score" title="Saisir un score">
                                    <PencilEdit01Icon />
                                </Button>
                            )
                        )}
                    </div>
                </CardTitle>
            </CardHeader>
            {/*
              * LA LISTE PREND SA HAUTEUR, elle ne defile plus dans sa boite.
              * Une serie compte cinq matchs : sur telephone, c'est l'ecran du
              * carrousel qui defile, et une seconde zone de defilement dans
              * la premiere se manipulait mal au doigt. Lisible sur telephone
              * depuis le 18 decembre ; la saisie, elle, n'a pas change.
              */}
            <CardContent className="flex flex-1 flex-col">
                {total === 0 ? (
                    <EtatVide icone={TaskEdit01Icon}>Aucun match programmé</EtatVide>
                ) : (
                    <div className="flex flex-col">
                        {allMatches.map((match, index) => (
                            <React.Fragment key={match.id}>
                                <MatchRow
                                    match={match}
                                    myId={myId}
                                    editMode={editMode}
                                    pendingScore={pendingScores.get(match.id)}
                                    onScoreChange={handleScoreChange}
                                />
                                {index < allMatches.length - 1 && (
                                    <span className="block h-px bg-border" />
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

function getPendingStatus(match: Match, myId: string): { label: string; variant: "pending" | "active" | "inactive" } | null {
    const isPlayer1 = match.player1_id === myId
    const myPending = isPlayer1 ? match.pending_score_p1 : match.pending_score_p2
    const otherPending = isPlayer1 ? match.pending_score_p2 : match.pending_score_p1

    if (myPending && otherPending && myPending !== otherPending) {
        return { label: "Conflit", variant: "inactive" }
    }
    if (myPending && !otherPending) {
        return { label: "Envoyé", variant: "pending" }
    }
    if (!myPending && otherPending) {
        return { label: "À confirmer", variant: "active" }
    }
    return null
}

function getMyPendingScore(match: Match, myId: string): string | null {
    const isPlayer1 = match.player1_id === myId
    const pending = isPlayer1 ? match.pending_score_p1 : match.pending_score_p2
    if (!pending) return null
    if (isPlayer1) return pending
    const parts = pending.split("-")
    if (parts.length !== 2) return pending
    return `${parts[1]}-${parts[0]}`
}

function MatchRow({ match, myId, editMode, pendingScore, onScoreChange }: {
    match: Match
    myId: string
    editMode?: boolean
    pendingScore?: string
    onScoreChange?: (matchId: string, score: string) => void
}) {
    const opponent = getOpponentName(match, myId)
    const result = getMatchResult(match, myId)
    const score = getMyScore(match, myId)
    const pendingStatus = getPendingStatus(match, myId)
    const myPendingScore = getMyPendingScore(match, myId)
    const isValidated = !!match.winner_id
    const hasPending = match.pending_score_p1 || match.pending_score_p2

    /*
     * L'adversaire en entier, sur deux lignes s'il le faut : il etait coupe a
     * « vs Nicolas Debussc… ». Le box disparait de la ligne, il est le meme
     * pour tous les matchs de la liste. Le jour en 18 px, il etait en 14.
     */
    return (
        <div className="flex min-h-16 items-center gap-3 py-2.5">
            <span className="flex w-10 shrink-0 flex-col text-center leading-tight">
                <span className="text-lg font-bold text-foreground tabular-nums">
                    {new Date(match.match_date).getDate()}
                </span>
                <span className="text-xs text-muted-foreground">
                    {new Date(match.match_date).toLocaleDateString("fr-FR", { month: "short" })}
                </span>
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug break-words">{opponent}</p>
                {match.court_number && (
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Location01Icon size={12} aria-hidden />
                        {match.court_number}
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
                {editMode && !isValidated ? (
                    <select
                        value={pendingScore ?? ""}
                        onChange={e => onScoreChange?.(match.id, e.target.value)}
                        aria-label={`Score contre ${opponent}`}
                        className="h-9 rounded-md border bg-background px-2 text-sm"
                    >
                        <option value="">-</option>
                        {SCORE_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                ) : hasPending && !isValidated ? (
                    <>
                        {myPendingScore && (
                            <span className="text-xs xl:text-sm font-mono text-muted-foreground">{myPendingScore}</span>
                        )}
                        {pendingStatus && (
                            <Badge variant={pendingStatus.variant}>{pendingStatus.label}</Badge>
                        )}
                    </>
                ) : match.score?.includes("ABS") ? (
                    <Badge variant="pending">Forfait</Badge>
                ) : (
                    /*
                     * Le score porte la couleur du resultat, comme dans le
                     * tableau du box : fond vert clair pour une victoire,
                     * neutre pour une defaite. Le mot ne se lit plus qu'au
                     * lecteur d'ecran : le badge prenait 70 px et cassait les
                     * noms au milieu du mot a 320.
                     */
                    score && result ? (
                        <span
                            data-resultat={result.variant === "active" ? "victoire" : "defaite"}
                            className={`inline-flex h-7 items-center rounded-md px-2 font-mono text-sm font-semibold ${
                                result.variant === "active" ? "bg-[#CDEFDD] shadow-[inset_0_0_0_1px_#A9DFC3]" : "bg-muted"
                            }`}
                        >
                            {score}
                            <span className="sr-only">{result.label}</span>
                        </span>
                    ) : result ? (
                        <Badge variant={result.variant}>{result.label}</Badge>
                    ) : (
                        <Badge variant="inactive" className="text-xs">en attente</Badge>
                    )
                )}
            </div>
        </div>
    )
}
