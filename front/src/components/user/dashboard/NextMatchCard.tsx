import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Clock01Icon, Location01Icon, LayoutTable02Icon, CheckmarkCircle02Icon, CancelCircleIcon } from "hugeicons-react"
import type { Match } from "@/types/match"

interface NextMatchCardProps {
    nextMatch: Match | null
    myId: string
    totalMatches: number
    /** La place du match dans la serie du joueur, a partir de 1. */
    numero?: number
    className?: string
    myAvatarUrl?: string
    myName?: string
}

function getInitials(firstName?: string, lastName?: string): string {
    return `${(firstName?.[0] ?? "").toUpperCase()}${(lastName?.[0] ?? "").toUpperCase()}`
}

function getPlayerInfo(match: Match, myId: string) {
    const isPlayer1 = match.player1_id === myId
    const me = isPlayer1 ? match.player1 : match.player2
    const opponent = isPlayer1 ? match.player2 : match.player1
    return { me, opponent }
}

/** « Lundi 21 décembre » : le jour se lit sans calendrier. */
function jourEnLettres(date: string): string {
    const texte = new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    return texte.charAt(0).toUpperCase() + texte.slice(1)
}

/**
 * Prochain match, refaite le 18 decembre sur l'ecran « Ce soir » de la
 * maquette B choisie par Tim.
 *
 * Ce qui a change et pourquoi : l'adversaire en entier, il etait reduit a son
 * prenom et se coupait ; le jour en toutes lettres et l'heure en 34 px, ils
 * etaient en 10 px dans trois tuiles grises ; Absent et Present a 48 px de
 * haut, la taille du pouce. Les deux boutons n'ont toujours pas d'action
 * branchee : la presence est un chantier a part.
 */
export function NextMatchCard({ nextMatch, myId, totalMatches, numero, className = "", myAvatarUrl, myName }: NextMatchCardProps) {
    return (
        <Card className={`${className} flex flex-col`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                    <Clock01Icon size={16} className="text-foreground" />
                    Prochain match
                    {nextMatch && numero && (
                        <span className="ml-auto text-xs font-normal text-muted-foreground">
                            {`Match ${numero} sur ${totalMatches}`}
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
                {nextMatch ? (
                    <NextMatchDetail match={nextMatch} myId={myId} myAvatarUrl={myAvatarUrl} myName={myName} />
                ) : (
                    <EtatVide icone={Clock01Icon}>
                        {totalMatches === 0 ? "Aucun match prévu" : "Tous les matchs sont joués"}
                    </EtatVide>
                )}
            </CardContent>
        </Card>
    )
}

function Joueur({ initiales, nom, avatar, moi }: { initiales: string; nom: string; avatar?: string | null; moi?: boolean }) {
    return (
        <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <Avatar className={`size-14 ${moi ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""}`}>
                <AvatarImage src={avatar ?? undefined} alt={nom} />
                <AvatarFallback className="bg-muted text-base font-bold text-foreground">{initiales}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{nom}</span>
        </div>
    )
}

function NextMatchDetail({ match, myId, myAvatarUrl, myName }: { match: Match; myId: string; myAvatarUrl?: string; myName?: string }) {
    const { me, opponent } = getPlayerInfo(match, myId)

    const monPrenom = myName?.split(" ")[0] ?? me?.first_name ?? "Moi"
    const mesInitiales = myName
        ? getInitials(myName.split(" ")[0], myName.split(" ")[1])
        : getInitials(me?.first_name, me?.last_name)
    const adversaire = opponent ? `${opponent.first_name} ${opponent.last_name}`.trim() : "Adversaire"

    return (
        <div className="flex flex-1 flex-col gap-4">
            <div className="flex items-start gap-2">
                <Joueur initiales={mesInitiales} nom={monPrenom} avatar={myAvatarUrl ?? me?.avatar_url} moi />
                <span className="mt-5 shrink-0 text-xs text-muted-foreground">contre</span>
                <Joueur initiales={getInitials(opponent?.first_name, opponent?.last_name)} nom={adversaire} avatar={opponent?.avatar_url} />
            </div>

            <div className="h-px bg-border" />

            <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm">{jourEnLettres(match.match_date)}</p>
                    {match.match_time && (
                        <p className="text-[34px] leading-none font-extrabold tracking-tight tabular-nums">
                            {match.match_time.slice(0, 5)}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {match.court_number && (
                        <span className="inline-flex h-7 items-center gap-1.5 rounded-md bg-muted px-2 text-sm">
                            <Location01Icon size={14} aria-hidden />
                            {match.court_number}
                        </span>
                    )}
                    {match.group?.group_name && (
                        <span className="inline-flex h-7 items-center gap-1.5 rounded-md bg-muted px-2 text-sm">
                            <LayoutTable02Icon size={14} aria-hidden />
                            {match.group.group_name}
                        </span>
                    )}
                </div>
            </div>

            <div className="mt-auto flex gap-2">
                <Button variant="outline" className="h-12 flex-1 gap-1.5 text-sm">
                    <CancelCircleIcon size={16} />
                    Absent
                </Button>
                <Button variant="default" className="h-12 flex-1 gap-1.5 text-sm">
                    <CheckmarkCircle02Icon size={16} />
                    Présent
                </Button>
            </div>
        </div>
    )
}
