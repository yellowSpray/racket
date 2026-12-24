import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { texteRepond } from "@/lib/recherche"
import { useEvent } from "@/contexts/EventContext"
import { supabase } from "@/lib/supabaseClient"
import type { Event, EventRound } from "@/types/event"
import { useState } from "react"
import { useNavigate } from "react-router"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { PlusSignIcon, Delete02Icon, Calendar03Icon, Settings01Icon, DashedLine02Icon, UserGroupIcon, Clock01Icon } from "hugeicons-react"
import { EventCreateWizardDialog } from "./EventCreateWizardDialog"
import { EventInviteLink } from "./EventInviteLink"
import { useInviteLink } from "@/hooks/useInviteLink"

// — Helpers purs

function getRoundStatus(round: EventRound) {
    switch (round.status) {
        case "completed": return { label: "Terminé",  variant: "default"  as const }
        case "upcoming":  return { label: "À venir",  variant: "inactive" as const }
        default:          return { label: "En cours", variant: "active"   as const }
    }
}

function formatDate(d: string) {
    return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
}

function formatTime(t: string | undefined) {
    if (!t) return null
    const m = t.match(/(\d{2}):(\d{2})/)
    return m ? `${m[1]}:${m[2]}` : t
}

// — Sous-composant : timeline d'un round

const LINE = 20

function RoundTimeline({ round: r }: { round: EventRound }) {
    const hasDate = !!(r.start_date && r.end_date)

    const rMin     = r.start_date ? new Date(r.start_date).getTime() : 0
    const rMax     = r.deadline   ? new Date(r.deadline).getTime()
                   : r.end_date   ? new Date(r.end_date).getTime()   : 0
    const rSpan    = (rMax - rMin) || 86400000
    const toPct    = (d: string) => ((new Date(d).getTime() - rMin) / rSpan) * 100
    const todayPct = ((Date.now() - rMin) / rSpan) * 100

    const startPct    = r.start_date ? toPct(r.start_date) : null
    const endPct      = r.end_date   ? toPct(r.end_date)   : null
    const deadlinePct = r.deadline   ? toPct(r.deadline)   : null
    const showToday   = hasDate && todayPct >= 0 && todayPct <= 100

    const greenEndPct   = endPct !== null ? Math.min(endPct, todayPct) : todayPct
    const greenWidthPct = startPct !== null ? Math.max(0, greenEndPct - startPct) : 0

    if (!hasDate) {
        return (
            <div className="relative" style={{ height: 52 }}>
                <div className="absolute inset-0 flex items-center gap-2">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-[10px] text-gray-400 shrink-0">Dates non configurées</span>
                    <div className="flex-1 h-px bg-gray-200" />
                </div>
            </div>
        )
    }

    return (
        <div className="relative" style={{ height: 52 }}>
            {/* Ligne de fond */}
            <div className="absolute left-0 right-0 h-px bg-gray-200" style={{ top: LINE }} />

            {/* Segment vert : début → aujourd'hui */}
            {startPct !== null && greenWidthPct > 0 && (
                <div
                    className="absolute h-0.5 bg-emerald-400"
                    style={{ top: LINE - 0.5, left: `${startPct}%`, width: `${greenWidthPct}%` }}
                />
            )}

            {/* Dot + date début */}
            {startPct !== null && (<>
                <div
                    className="absolute w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-sm"
                    style={{ top: LINE - 6, left: `${startPct}%`, transform: "translateX(-50%)" }}
                />
                <span
                    className="absolute text-[9px] text-gray-500 whitespace-nowrap"
                    style={{ top: LINE + 9, left: `${startPct}%`, transform: "translateX(-50%)" }}
                >
                    {formatDate(r.start_date!)}
                </span>
            </>)}

            {/* Aujourd'hui */}
            {showToday && (<>
                <span
                    className="absolute text-[9px] font-bold text-emerald-600 uppercase whitespace-nowrap"
                    style={{ top: 2, left: `${todayPct}%`, transform: "translateX(-50%)" }}
                >
                    Aujourd'hui
                </span>
                <div
                    className="absolute w-3 h-3 rounded-full bg-emerald-600 border-2 border-white shadow-sm"
                    style={{ top: LINE - 6, left: `${todayPct}%`, transform: "translateX(-50%)" }}
                />
            </>)}

            {/* Dot + date fin */}
            {endPct !== null && (<>
                <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-gray-300 border border-gray-400"
                    style={{ top: LINE - 5, left: `${endPct}%`, transform: "translateX(-50%)" }}
                />
                <span
                    className="absolute text-[9px] text-gray-500 whitespace-nowrap"
                    style={{ top: LINE + 9, left: `${endPct}%`, transform: "translateX(-50%)" }}
                >
                    {formatDate(r.end_date!)}
                </span>
            </>)}

            {/* Clôture */}
            {deadlinePct !== null && (<>
                <span
                    className="absolute text-[9px] font-semibold text-red-500 uppercase whitespace-nowrap"
                    style={{ top: 2, left: `${deadlinePct}%`, transform: "translateX(-50%)" }}
                >
                    Clôture
                </span>
                <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-red-400 border-2 border-white shadow-sm"
                    style={{ top: LINE - 5, left: `${deadlinePct}%`, transform: "translateX(-50%)" }}
                />
                <span
                    className="absolute text-[9px] text-red-500 whitespace-nowrap"
                    style={{ top: LINE + 9, left: `${deadlinePct}%`, transform: "translateX(-50%)" }}
                >
                    {formatDate(r.deadline!)}
                </span>
            </>)}
        </div>
    )
}

// — Sous-composant : ligne d'un round

interface RoundRowProps {
    round: EventRound
    event: Event
    deletingRoundId: string | null
    onEdit: () => void
    onDelete: () => void
}

/*
 * LA LIGNE D'UNE SERIE SE MET EN PAGE D'APRES LA LARGEUR DE SA CARTE, conteneur
 * nomme `evenement`, et non d'apres l'ecran : la barre laterale retire 207 px a
 * la carte a partir de 1024 sans qu'aucune media query le voie.
 *
 * Au-dessus de 52rem, 832 px de carte, une seule ligne : le numero, la frise,
 * puis quatre faits a largeur fixe et la suppression. La ligne etait une
 * grille de dix fractions, et a 1024 px les heures chevauchaient deja
 * « Terrains » : une fraction ne tient pas un contenu de taille fixe. 832 est
 * la somme des largeurs fixes, 504 px, plus le plancher de la frise et ses
 * marges, 288, plus les gouttieres.
 *
 * En dessous, trois lignes. Le numero et son etat, la suppression au bout ;
 * la frise sur toute la largeur ; les horaires, les terrains, les joueurs et
 * les mouvements, qui passent a la ligne s'il le faut. Un seul JSX pour les
 * deux : l'ordre visuel change par `order`, et les faits deviennent des
 * enfants directs de la ligne par `display: contents`.
 *
 * Les classes sont ecrites en entier, jamais assemblees : Tailwind ne genere
 * que celles qu'il lit telles quelles dans les sources.
 */
function RoundRow({ round: r, deletingRoundId, onEdit, onDelete }: RoundRowProps) {
    const s = getRoundStatus(r)

    return (
        <div
            data-ligne-serie
            className="m-2 flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-3 rounded-xl px-3 py-4 transition-colors hover:bg-gray-100 @min-[52rem]/evenement:flex-nowrap @min-[52rem]/evenement:gap-x-2 @min-[52rem]/evenement:px-0"
            onClick={onEdit}
        >
            {/* Série + statut : cote a cote en dessous du seuil, empiles au-dessus */}
            <div className="order-1 flex items-center gap-2 @min-[52rem]/evenement:order-none @min-[52rem]/evenement:w-24 @min-[52rem]/evenement:shrink-0 @min-[52rem]/evenement:flex-col @min-[52rem]/evenement:gap-0.5">
                <span className="text-xs font-medium text-gray-700">Série {r.round_number}</span>
                <Badge variant={s.variant}>{s.label}</Badge>
            </div>

            {/* Timeline : ses etiquettes sont centrees sur les points des deux
                bouts, d'ou une marge de la moitie d'une date de chaque cote. */}
            <div data-frise className="order-3 basis-full px-8 @min-[52rem]/evenement:order-none @min-[52rem]/evenement:min-w-56 @min-[52rem]/evenement:flex-1 @min-[52rem]/evenement:basis-auto">
                <RoundTimeline round={r} />
            </div>

            <div className="order-4 flex basis-full flex-wrap items-center gap-x-4 gap-y-1 @min-[52rem]/evenement:contents">
                {/* Heures */}
                <div className="flex items-center gap-1 @min-[52rem]/evenement:w-28 @min-[52rem]/evenement:shrink-0 @min-[52rem]/evenement:justify-center">
                    <Clock01Icon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-xs text-gray-500">{formatTime(r.start_time) ?? <span className="text-gray-300">-</span>}</span>
                    <span className="text-xs text-gray-400">-</span>
                    <span className="text-xs text-gray-400">{formatTime(r.end_time) ?? <span className="text-gray-300">-</span>}</span>
                </div>

                {/* Terrains */}
                <div className="flex items-center gap-1 @min-[52rem]/evenement:w-24 @min-[52rem]/evenement:shrink-0 @min-[52rem]/evenement:justify-center">
                    <DashedLine02Icon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-xs text-gray-400">Terrains</span>
                    <span className="text-xs text-gray-700 font-medium">{r.number_of_courts ?? <span className="text-gray-300">-</span>}</span>
                </div>

                {/* Joueurs */}
                <div className="flex items-center gap-1 @min-[52rem]/evenement:w-24 @min-[52rem]/evenement:shrink-0 @min-[52rem]/evenement:justify-center">
                    <UserGroupIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-xs text-gray-400">Joueurs</span>
                    <span className="text-xs text-gray-700 font-medium">{r.player_count ?? 0}</span>
                </div>

                {/* Nouveaux / Désinscrits */}
                <div className="flex items-center gap-1.5 @min-[52rem]/evenement:w-16 @min-[52rem]/evenement:shrink-0 @min-[52rem]/evenement:justify-center">
                    {(r.new_player_count ?? 0) > 0 && (
                        <span className="text-xs text-emerald-600 font-medium">+{r.new_player_count}</span>
                    )}
                    {(r.removed_player_count ?? 0) > 0 && (
                        <span className="text-xs text-red-500 font-medium">-{r.removed_player_count}</span>
                    )}
                </div>
            </div>

            {/* Supprimer : au bout de la premiere ligne en dessous du seuil */}
            <div className="order-2 ml-auto flex items-center justify-center @min-[52rem]/evenement:order-none @min-[52rem]/evenement:ml-0 @min-[52rem]/evenement:w-10 @min-[52rem]/evenement:shrink-0">
                <Button
                    variant="icon" size="icon" className="border-0 h-6 w-6"
                    aria-label={`Supprimer la série ${r.round_number}`}
                    disabled={deletingRoundId === r.id}
                    onClick={(e) => { e.stopPropagation(); onDelete() }}
                >
                    <Delete02Icon className="h-3 w-3 text-red-500" />
                </Button>
            </div>
        </div>
    )
}

// — Composant principal

/**
 * @param recherche Celle du header : ne garde que les evenements dont le nom
 *   correspond. Vide, tout est affiche.
 */
export function EventsManager({ recherche = "" }: { recherche?: string } = {}) {
    const { events, loading, fetchEvents } = useEvent()
    const evenementsAffiches = events.filter(e => texteRepond(e.event_name, recherche))
    const navigate = useNavigate()
    const { getInviteUrl } = useInviteLink()

    const [eventDialogOpen, setEventDialogOpen] = useState(false)
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

    const [deletingRoundId, setDeletingRoundId] = useState<string | null>(null)

    const openEventWizard = (event: Event | null) => {
        setSelectedEvent(event)
        setEventDialogOpen(true)
    }

    /** La configuration d'une série se fait sur sa propre page, pas dans une modale. */
    const openRoundPage = (event: Event, round: EventRound | null) => {
        navigate(`/admin/settings/events/${event.id}/rounds/${round ? round.id : "new"}`)
    }

    const handleToggleAutoRenew = async (event: Event, value: boolean) => {
        await supabase.from("events").update({ auto_renew: value }).eq("id", event.id)
        await fetchEvents()
    }

    const handleDeleteRound = async (roundId: string) => {
        setDeletingRoundId(roundId)
        try {
            await supabase.from("event_rounds").delete().eq("id", roundId)
            await fetchEvents()
        } finally {
            setDeletingRoundId(null)
        }
    }

    const handleEventSuccess = async () => {
        await fetchEvents()
        setSelectedEvent(null)
    }

    const handleDeleteSuccess = async () => {
        await fetchEvents()
        setEventDialogOpen(false)
        setSelectedEvent(null)
    }

    if (loading) return <ZoneDeChargement className="min-h-64" />

    return (
        <div className="flex flex-col gap-4">
            {events.length === 0 ? (
                <div className="flex-1 flex items-center justify-center border-2 border-dashed rounded-xl py-20">
                    <div className="text-center">
                        <Calendar03Icon className="mx-auto h-12 w-12 text-gray-300" />
                        <h3 className="mt-4 text-lg font-semibold">Aucun événement</h3>
                        <p className="text-muted-foreground mt-2 text-sm">
                            Commencez par créer votre premier événement
                        </p>
                        <Button onClick={() => openEventWizard(null)} size="lg" className="mt-6">
                            <PlusSignIcon className="mr-2 h-4 w-4" />
                            Créer un événement
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Il y a des evenements, la recherche n'en garde aucun :
                        le dire, sans l'etat « Aucun evenement » qui inviterait
                        a en creer un. */}
                    {evenementsAffiches.length === 0 && (
                        <p className="py-12 text-center text-muted-foreground">
                            Aucun événement ne correspond à « {recherche.trim()} »
                        </p>
                    )}
                    {evenementsAffiches.map((event) => {
                        const rounds = event.event_rounds ?? []
                        const nextRoundNumber = rounds.length > 0
                            ? Math.max(...rounds.map(r => r.round_number)) + 1
                            : 1

                        return (
                            <div key={event.id} data-evenement className="@container/evenement border border-gray-200 rounded-lg overflow-hidden">
                                {/*
                                  * En-tete : le nom prend ce que le lien et
                                  * l'interrupteur laissent, au lieu du dixieme
                                  * de ligne qui le coupait a « Bo… » a 768 px.
                                  * Sous 32rem de carte, le lien se reduit a son
                                  * pictogramme et l'interrupteur descend sur
                                  * une seconde ligne, sinon le nom tombe a une
                                  * dizaine de lettres sur un telephone.
                                  */}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-gray-100 border-b border-gray-200 px-3 py-1.5 @min-[32rem]/evenement:flex-nowrap">
                                    <button
                                        onClick={() => openEventWizard(event)}
                                        className="group flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left"
                                        title={`Paramètres de ${event.event_name}`}
                                    >
                                        <span className="font-semibold text-sm truncate">{event.event_name}</span>
                                        <Settings01Icon className="h-3.5 w-3.5 shrink-0 text-gray-400 group-hover:text-gray-600 transition-colors" />
                                    </button>
                                    {/* Le lien appartient a l'evenement, il est donc pose sur sa ligne. */}
                                    <EventInviteLink
                                        inviteUrl={event.invite_token ? getInviteUrl(event.invite_token) : ""}
                                        eventName={event.event_name}
                                        className="size-8 shrink-0 px-0 has-[>svg]:px-0 @min-[32rem]/evenement:w-auto @min-[32rem]/evenement:px-3 @min-[32rem]/evenement:has-[>svg]:px-2.5"
                                        classeLibelle="sr-only @min-[32rem]/evenement:not-sr-only"
                                    />
                                    <label className="flex basis-full items-center gap-2 py-1 cursor-pointer select-none @min-[32rem]/evenement:basis-auto @min-[32rem]/evenement:shrink-0">
                                        <span className="text-xs text-gray-500 whitespace-nowrap">Renouvellement auto</span>
                                        <Switch
                                            checked={event.auto_renew ?? false}
                                            onCheckedChange={(v) => handleToggleAutoRenew(event, v)}
                                        />
                                    </label>
                                </div>

                                {/* Rounds */}
                                {rounds.length === 0 ? (
                                    <div className="py-3 text-center text-xs text-gray-400">Aucun round configuré</div>
                                ) : (
                                    <div className="flex flex-col divide-y divide-gray-200">
                                        {[...rounds].reverse().map((r) => (
                                            <RoundRow
                                                key={r.id}
                                                round={r}
                                                event={event}
                                                deletingRoundId={deletingRoundId}
                                                onEdit={() => openRoundPage(event, r)}
                                                onDelete={() => handleDeleteRound(r.id)}
                                            />
                                        ))}
                                    </div>
                                )}

                                {/* Créer une nouvelle série */}
                                <button
                                    onClick={() => openRoundPage(event, null)}
                                    className="w-full flex items-center justify-center gap-2 py-3 text-xs text-gray-400 border-t border-dashed border-gray-300 transition-colors hover:bg-gray-100 hover:text-gray-600"
                                >
                                    <PlusSignIcon className="h-3.5 w-3.5" />
                                    Créer la Série {nextRoundNumber}
                                </button>
                            </div>
                        )
                    })}

                    <Button onClick={() => openEventWizard(null)} variant="default" size="lg" className="w-[220px] mx-auto mt-4">
                        <PlusSignIcon size={20} />
                        Ajouter un événement
                    </Button>
                </>
            )}

            <EventCreateWizardDialog
                open={eventDialogOpen}
                onOpenChange={setEventDialogOpen}
                event={selectedEvent}
                onSuccess={handleEventSuccess}
                onDelete={handleDeleteSuccess}
            />
        </div>
    )
}
