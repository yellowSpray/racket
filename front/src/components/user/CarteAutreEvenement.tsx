import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar03Icon, UserGroupIcon } from "hugeicons-react"
import { plageDeDates } from "@/lib/plageDeDates"
import type { DiscoverableEvent } from "@/types/visitor"

/*
 * Un contour dit qu'on attend, un fond plein que c'est acquis : la regle du
 * tableau de box. Pale et non plein, un statut renseigne et n'alerte pas.
 */
const STATUTS = {
    pending: { libelle: "En attente", variant: "warningOutline" },
    approved: { libelle: "Acceptée", variant: "successSoft" },
    rejected: { libelle: "Refusée", variant: "unpaidSoft" },
} as const

/** Un evenement d'un autre club, avec l'etat de la demande du joueur. */
export function CarteAutreEvenement({ event, onDemander }: { event: DiscoverableEvent; onDemander: () => void }) {
    const { club_name, region, visitor_fee } = event.clubs
    const etat = event.my_request_status
    const statut = etat && etat !== "cancelled" ? STATUTS[etat] : null
    const inscrits = event.player_count ?? 0

    return (
        <Card className="gap-3.5 px-4 py-4 md:px-6 md:py-6">
            <div>
                <div className="flex items-start justify-between gap-3">
                    <h4 className="min-w-0 font-bold leading-snug break-words">{event.event_name}</h4>
                    {statut && <Badge variant={statut.variant}>{statut.libelle}</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{[club_name, region].filter(Boolean).join(", ")}</p>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Calendar03Icon size={14} aria-hidden />
                    <span>{plageDeDates(event.start_date, event.end_date)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <UserGroupIcon size={14} aria-hidden />
                    <span>{`${inscrits} inscrit${inscrits > 1 ? "s" : ""}`}</span>
                </span>
                {visitor_fee > 0 && <span className="whitespace-nowrap">{`Frais visiteur : ${visitor_fee} €`}</span>}
            </div>

            {etat !== "pending" && etat !== "approved" && (
                <Button
                    variant={etat === "rejected" ? "outline" : "default"}
                    size="lg"
                    className="mt-auto w-full sm:w-fit"
                    onClick={onDemander}
                >
                    {etat === "rejected" ? "Relancer la demande" : "Demander à rejoindre"}
                </Button>
            )}
        </Card>
    )
}
