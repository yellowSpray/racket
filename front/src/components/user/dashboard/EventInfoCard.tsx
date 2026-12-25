import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar03Icon } from "hugeicons-react"
import { toast } from "sonner"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { useEventRegistration } from "@/hooks/useEventRegistration"
import { plageDeDates } from "@/lib/plageDeDates"
import { seriesDeLEvenement } from "@/lib/seriesDeLEvenement"
import type { Event, EventRound } from "@/types/event"
import type { ClubConfig } from "@/types/settings"

interface EventInfoCardProps {
    event: Event | null
    /** Un autre evenement du club qui va commencer, s'il y en a un. */
    autre: { event: Event; round: EventRound } | null
    clubConfig: ClubConfig | null
    profileId: string
}

function getClubInitials(name: string): string {
    return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
}

const CARTE = "gap-4 px-4 py-4 md:px-6 md:py-6"

function LigneDeSerie({ round }: { round: EventRound }) {
    return (
        <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="shrink-0 text-muted-foreground">{`Série ${round.round_number}`}</span>
            <span className="text-right font-semibold">{plageDeDates(round.start_date, round.end_date)}</span>
        </div>
    )
}

/**
 * La vue « Mon événement » : celui ou l'on joue, et un autre du club s'il s'en
 * prepare un. Refaite le 25 decembre sur la maquette choisie par Tim.
 *
 * Le logo du club occupait les deux cinquiemes de la hauteur, et rien ne disait
 * si l'on etait inscrit sinon le libelle du bouton. Un badge le dit.
 *
 * ON S'INSCRIT A L'EVENEMENT, pas a une serie : le bouton reste la entre deux
 * series, et la carte ne suit pas le fil d'Ariane, qui peut montrer une serie
 * passee. Elle montre la serie en cours et la suivante des qu'elle existe.
 *
 * DEUX CAS SE DISENT EN UNE PHRASE, parce que l'inscription et la serie en cours
 * n'y vont pas ensemble : un joueur parti finit ses matchs, un nouvel inscrit
 * attend la prochaine serie.
 *
 * SE DESINSCRIRE N'EST PAS VERT : un geste rare et lourd, le contour suffit.
 */
export function EventInfoCard({ event, autre, clubConfig, profileId }: EventInfoCardProps) {
    const { actuelle, suivante } = seriesDeLEvenement(event?.event_rounds)
    const { isRegistered, joueLaSerie, loading, register, unregister } = useEventRegistration(event?.id, actuelle?.id, profileId)
    const enCours = !loading && actuelle?.status === "active" ? actuelle : null
    const partiEnSerie = !!enCours && !isRegistered && joueLaSerie
    const suite = !enCours || isRegistered === joueLaSerie
        ? null
        : joueLaSerie
            ? `Les matchs de la série ${enCours.round_number} restent à jouer, la suivante se fera sans vous.`
            : `La série ${enCours.round_number} est déjà lancée, vos matchs commencent à la suivante.`
    const club = clubConfig?.club_name

    async function changer() {
        const fait = await (isRegistered ? unregister() : register())
        if (!fait) toast.error(isRegistered ? "La désinscription n'a pas été enregistrée" : "L'inscription n'a pas été enregistrée")
    }

    if (!event && !autre) {
        return <EtatVide icone={Calendar03Icon}>Aucun événement dans le club pour l'instant</EtatVide>
    }

    return (
        <div className="grid items-start gap-4 @min-[40rem]/evenements:grid-cols-[repeat(2,minmax(0,30rem))] md:gap-6">
            {event && (
                <Card className={CARTE}>
                    <h4 className="flex items-center gap-2 text-sm leading-none font-semibold">
                        <Calendar03Icon size={16} aria-hidden />
                        Événement actuel
                    </h4>
                    <div className="flex items-center gap-3">
                        <span aria-hidden className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-base font-bold">
                            {clubConfig?.logo_url
                                ? <img src={clubConfig.logo_url} alt="" className="size-full object-contain p-1" />
                                : club ? getClubInitials(club) : null}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="font-bold leading-snug break-words">{event.event_name}</p>
                            {club && <p className="text-sm text-muted-foreground">{club}</p>}
                        </div>
                        {isRegistered && <Badge variant="successSoft">Inscrit</Badge>}
                        {partiEnSerie && <Badge variant="neutral">Désinscrit</Badge>}
                    </div>
                    {(actuelle || suite) && (
                        <div className="flex flex-col gap-2 border-t border-border pt-4">
                            {actuelle && <LigneDeSerie round={actuelle} />}
                            {suivante && <LigneDeSerie round={suivante} />}
                            {suite && <p data-suite className="text-sm text-muted-foreground text-pretty">{suite}</p>}
                        </div>
                    )}
                    <Button
                        variant={isRegistered || loading ? "outline" : "default"}
                        size="lg"
                        className="w-full"
                        onClick={changer}
                        disabled={loading}
                    >
                        {isRegistered ? "Se désinscrire" : "S'inscrire"}
                    </Button>
                </Card>
            )}

            {autre && (
                <Card className={CARTE}>
                    <h4 className="text-sm leading-none font-semibold">Autre événement du club</h4>
                    <div>
                        <p className="font-bold leading-snug break-words">{autre.event.event_name}</p>
                        {club && <p className="text-sm text-muted-foreground">{club}</p>}
                    </div>
                    <div className="border-t border-border pt-4">
                        <LigneDeSerie round={autre.round} />
                    </div>
                </Card>
            )}
        </div>
    )
}
