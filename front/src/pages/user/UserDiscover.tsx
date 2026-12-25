import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useEvent } from "@/contexts/EventContext"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { useDiscoverEvents } from "@/hooks/useDiscoverEvents"
import { useVisitorRequests } from "@/hooks/useVisitorRequests"
import { useClubConfig } from "@/hooks/useClubConfig"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Toggle } from "@/components/ui/toggle"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { Search01Icon, Cancel01Icon, Calendar03Icon } from "hugeicons-react"
import { VisitorRequestDialog } from "@/components/user/VisitorRequestDialog"
import { CarteAutreEvenement } from "@/components/user/CarteAutreEvenement"
import { EtatVide } from "@/components/user/dashboard/EtatVide"
import { EventInfoCard } from "@/components/user/dashboard/EventInfoCard"
import { prochainEvenement } from "@/lib/prochainEvenement"
import type { DiscoverableEvent } from "@/types/visitor"

/*
 * Une vue defile en hauteur, sans barre dessinee sur telephone. Elle deborde
 * de la gouttiere et la reprend en retrait : la ligne des filtres peut ainsi
 * glisser jusqu'au bord de l'ecran. `relative` retient les textes `sr-only`,
 * comme les ecrans de l'accueil.
 */
const VUE = "relative -mx-4 flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-4 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden sm:-mx-8 sm:px-8"

/** L'etat choisi se dit en gris, le vert reste aux actions. 40 px au doigt. */
const FILTRE = "h-10 shrink-0 rounded-full px-4 shadow-none data-[state=on]:border-muted data-[state=on]:bg-muted data-[state=on]:font-bold data-[state=on]:text-foreground hover:bg-muted hover:text-foreground sm:h-8 sm:px-3"

function valeursDe(events: DiscoverableEvent[], cle: "country" | "region"): string[] {
    return [...new Set(events.map(e => e.clubs[cle]).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "fr"))
}

function basculer(choix: Set<string>, valeur: string): Set<string> {
    const suite = new Set(choix)
    if (!suite.delete(valeur)) suite.add(valeur)
    return suite
}

/**
 * La page Evenements du joueur, ex-Decouvrir.
 *
 * DEUX VUES ET UNE BASCULE, demande de Tim le 25 decembre : l'evenement ou l'on
 * est inscrit, et la recherche d'autres evenements. Les deux tenaient cote a
 * cote, et sur telephone la seconde se cachait sous la premiere. La bascule a
 * la forme des onglets des Reglages, sur sa propre ligne sous 640 px.
 *
 * LES FILTRES GLISSENT AU DOIGT sur telephone. Chaque region poussait la ligne,
 * et la page debordait de 369 px a 320. Au-dessus de 640, ils passent a la
 * ligne.
 */
export function UserDiscover() {
    const { profile } = useAuth()
    const { currentEvent, events: evenementsDuClub, loading: clubEnCours } = useEvent()
    const { events, loading, error, fetchDiscoverableEvents } = useDiscoverEvents()
    const { createRequest } = useVisitorRequests()
    const { clubConfig, fetchClubConfig } = useClubConfig()
    const [search, setSearch] = useState("")
    const [pays, setPays] = useState<Set<string>>(new Set())
    const [regions, setRegions] = useState<Set<string>>(new Set())
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedEvent, setSelectedEvent] = useState<DiscoverableEvent | null>(null)

    useEffect(() => { fetchDiscoverableEvents() }, [fetchDiscoverableEvents])
    useEffect(() => {
        if (profile?.club_id) fetchClubConfig(profile.club_id)
    }, [profile?.club_id, fetchClubConfig])

    const autre = useMemo(() => prochainEvenement(evenementsDuClub, currentEvent?.id), [evenementsDuClub, currentEvent?.id])
    const paysPresents = useMemo(() => valeursDe(events, "country"), [events])
    const regionsPresentes = useMemo(() => valeursDe(events, "region"), [events])

    const visibles = events.filter(e => {
        const q = search.trim().toLowerCase()
        if (q && !e.event_name.toLowerCase().includes(q) && !e.clubs.club_name.toLowerCase().includes(q)) return false
        if (pays.size > 0 && !pays.has(e.clubs.country ?? "")) return false
        return regions.size === 0 || regions.has(e.clubs.region ?? "")
    })

    const titre = useHeaderSlot(
        <>
            <h3 className="text-lg font-semibold">Événements</h3>
            <TabsList className="h-10 w-full rounded-full sm:h-8 sm:w-fit">
                <TabsTrigger value="mien" className="sm:px-3">Mon événement</TabsTrigger>
                <TabsTrigger value="autres" className="sm:px-3">Autres événements</TabsTrigger>
            </TabsList>
        </>
    )

    return (
        <Tabs defaultValue="mien" className="@container/evenements min-h-0 flex-1">
            {titre}

            <TabsContent value="mien" className={VUE}>
                {clubEnCours ? (
                    <ZoneDeChargement />
                ) : (
                    <EventInfoCard
                        event={currentEvent}
                        autre={autre}
                        clubConfig={clubConfig}
                        profileId={profile?.id ?? ""}
                    />
                )}
            </TabsContent>

            <TabsContent value="autres" className={VUE}>
                {loading && events.length === 0 ? (
                    <ZoneDeChargement />
                ) : error ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                        <p className="text-sm text-balance text-muted-foreground">Les événements des autres clubs n'ont pas pu être chargés</p>
                        <Button variant="outline" size="lg" onClick={() => fetchDiscoverableEvents()}>Réessayer</Button>
                    </div>
                ) : events.length === 0 ? (
                    <EtatVide icone={Calendar03Icon}>Aucun événement ouvert dans les autres clubs pour l'instant</EtatVide>
                ) : (
                    <>
                        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
                            <div className="relative w-full shrink-0 sm:w-64">
                                <Search01Icon size={16} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="search"
                                    aria-label="Rechercher un événement ou un club"
                                    placeholder="Événement ou club"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="h-10 rounded-full pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        aria-label="Effacer la recherche"
                                        onClick={() => setSearch("")}
                                        className="absolute right-0 top-0 grid size-10 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        <Cancel01Icon size={16} />
                                    </button>
                                )}
                            </div>

                            {paysPresents.length + regionsPresentes.length > 0 && (
                                <div
                                    role="group"
                                    aria-label="Filtrer par pays et région"
                                    className="-mx-4 flex shrink-0 items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:min-w-0 sm:shrink sm:flex-wrap sm:overflow-visible sm:px-0"
                                >
                                    {paysPresents.map(p => (
                                        <Toggle key={p} variant="outline" pressed={pays.has(p)} onPressedChange={() => setPays(basculer(pays, p))} className={FILTRE}>{p}</Toggle>
                                    ))}
                                    {paysPresents.length > 0 && regionsPresentes.length > 0 && <span aria-hidden className="h-6 w-px shrink-0 bg-border" />}
                                    {regionsPresentes.map(r => (
                                        <Toggle key={r} variant="outline" pressed={regions.has(r)} onPressedChange={() => setRegions(basculer(regions, r))} className={FILTRE}>{r}</Toggle>
                                    ))}
                                </div>
                            )}
                        </div>

                        {visibles.length === 0 ? (
                            <EtatVide icone={Search01Icon}>Aucun événement ne correspond à la recherche</EtatVide>
                        ) : (
                            <div className="grid gap-4 @min-[40rem]/evenements:grid-cols-2 @min-[68rem]/evenements:grid-cols-3 @min-[100rem]/evenements:grid-cols-4">
                                {visibles.map(e => (
                                    <CarteAutreEvenement
                                        key={e.id}
                                        event={e}
                                        onDemander={() => { setSelectedEvent(e); setDialogOpen(true) }}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </TabsContent>

            <VisitorRequestDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                event={selectedEvent}
                onSubmit={async (eventId, message) => {
                    const result = await createRequest(eventId, message)
                    if (result.success) fetchDiscoverableEvents()
                    return result
                }}
            />
        </Tabs>
    )
}
