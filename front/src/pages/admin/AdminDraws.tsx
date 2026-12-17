import { DrawSkeleton } from "@/components/shared/skeletons/DrawSkeleton"
import { TitreDeSerie } from "@/components/shared/TitreDeSerie"
import { useEvent } from "@/contexts/EventContext"
import { useAuth } from "@/contexts/AuthContext"
import { useGroups } from "@/hooks/useGroups"
import { useMatches } from "@/hooks/useMatches"
import { useEffectiveRules } from "@/hooks/useEffectiveRules"
import { usePlayers } from "@/contexts/PlayersContext"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { useRechercheDeLaPage } from "@/contexts/RechercheContext"
import { groupesAvecJoueur } from "@/lib/recherche"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useNavigate } from "react-router"
import { Settings01Icon, PencilEdit02Icon } from "hugeicons-react"
import { Button } from "@/components/ui/button"
import { DrawTable } from "@/components/admin/draws/DrawTable"
import { MatchScoreDialog } from "@/components/admin/draws/MatchScoreDialog"
import { PlayerInfoDialog } from "@/components/admin/draws/PlayerInfoDialog"
import { EmbedDrawsDialog } from "@/components/admin/draws/EmbedDrawsDialog"
import { ActionsDesTableaux } from "@/components/admin/draws/ActionsDesTableaux"
import { normalizeScoreForDb, computeWinnerId } from "@/lib/matchScore"
import { ScrollArea } from "@/components/ui/scroll-area"
import { sortPlayersByEarliestDates } from "@/lib/matchScheduler"
import type { Match } from "@/types/match"
import type { GroupPlayer } from "@/types/draw"
import { exportTablesToPdfLazy } from "@/lib/exportPdfLazy"
import { BLOC_DEFILANT, BARRE_MASQUEE_TELEPHONE } from "@/lib/scrollArea"

export function AdminDraws () {

    const { currentEvent, currentRound } = useEvent()
    const { profile } = useAuth()
    const { groups, loading, fetchGroupsByRound } = useGroups()
    const { matches, fetchMatchesByRound, updateMatchResults, error: matchError } = useMatches()

    // La recherche du header ne garde que les tableaux ou joue le joueur cherche.
    const recherche = useRechercheDeLaPage()
    const groupesAffiches = useMemo(() => groupesAvecJoueur(groups, recherche), [groups, recherche])

    // Saisie du score depuis une case du tableau
    const [selectedCell, setSelectedCell] = useState<{ match: Match; rowPlayer: GroupPlayer; opponent: GroupPlayer } | null>(null)
    const [savingScore, setSavingScore] = useState(false)

    // Fiche d'un joueur, ouverte depuis son nom dans la première colonne
    const [selectedPlayer, setSelectedPlayer] = useState<GroupPlayer | null>(null)

    /** Le dialog renvoie le score vu du joueur de la ligne ; la base le stocke player1-player2. */
    const handleSaveScore = async (matchId: string, orientedScore: string) => {
        const match = matches.find(m => m.id === matchId)
        const rowPlayerId = selectedCell?.rowPlayer.id
        if (!match || !rowPlayerId) return

        setSavingScore(true)
        try {
            const dbScore = normalizeScoreForDb(orientedScore, match.player1_id === rowPlayerId)
            const winnerId = computeWinnerId(dbScore, match.player1_id, match.player2_id)
            await updateMatchResults([{ matchId, winnerId, score: dbScore }])
            setSelectedCell(null)
        } finally {
            setSavingScore(false)
        }
    }

    /**
     * Retire le résultat d'un match : il redevient à jouer.
     *
     * Le vainqueur part avec le score, sans quoi la base garderait un gagnant
     * pour une rencontre sans résultat, et l'Elo continuerait de le compter.
     */
    const handleClearScore = async (matchId: string) => {
        setSavingScore(true)
        try {
            await updateMatchResults([{ matchId, winnerId: null, score: null }])
            setSelectedCell(null)
        } finally {
            setSavingScore(false)
        }
    }

    // Le bareme suit l'evenement affiche, et retombe sur le club a defaut.
    const { scoring } = useEffectiveRules(currentEvent?.id ?? null, profile?.club_id ?? null)
    const { players } = usePlayers()
    const [displayMode, setDisplayMode] = useState<"score" | "points">("score")
    const [embedOpen, setEmbedOpen] = useState(false)

    /*
     * Fiche complète du joueur sélectionné. Elle peut manquer : un joueur retiré
     * de la série reste visible dans un tableau déjà généré, mais sort du
     * contexte des joueurs. Le dialog sait fonctionner sans.
     */
    const selectedPlayerDetails = useMemo(
        () => players.find(p => p.id === selectedPlayer?.id) ?? null,
        [players, selectedPlayer],
    )

    const playerAbsences = useMemo(() => {
        const map = new Map<string, string[]>()
        for (const p of players) {
            if (p.unavailable.length > 0) map.set(p.id, p.unavailable)
        }
        return map
    }, [players])
    const navigate = useNavigate()
    const tablesRef = useRef<HTMLDivElement>(null)

    const handleExportPdf = useCallback(async () => {
        if (!tablesRef.current) return
        const toastId = toast.loading("Génération du PDF en cours...")
        try {
            // Le moteur PDF n'est telecharge qu'ici, au premier clic.
            await exportTablesToPdfLazy(tablesRef.current, "tableaux.pdf")
            toast.success("PDF téléchargé", { id: toastId })
        } catch (err) {
            console.error("Export PDF error:", err)
            toast.error("Échec de l'export PDF", { id: toastId })
        }
    }, [])

    /*
     * Les actions vivent sur la ligne du titre, pas dans le header.
     *
     * Elles y etaient en pastilles sans libelle, entre le fil d'Ariane et la
     * recherche : trois pictogrammes qu'il fallait survoler pour savoir ce
     * qu'ils font, et qui appartiennent a cet ecran seul alors que le header
     * porte ce qui vaut pour toute l'application.
     */
    const headerPortal = useHeaderSlot(
        <>
            {/* L'evenement et la serie du fil d'Ariane, plus « Tableaux ». */}
            <TitreDeSerie />

            <ActionsDesTableaux
                displayMode={displayMode}
                onToggleDisplay={() => setDisplayMode(prev => prev === "score" ? "points" : "score")}
                onEmbed={() => setEmbedOpen(true)}
                onExportPdf={handleExportPdf}
                peutExporter={groups.length > 0}
            />
        </>
    )

    // charger les groups, matchs et config club quand l'event change
    useEffect(() => {
        if(currentRound) {
            fetchGroupsByRound(currentRound.id)
            fetchMatchesByRound(currentRound.id)
        }
    }, [currentRound, fetchGroupsByRound, fetchMatchesByRound])

    if(loading) {
        return <DrawSkeleton />
    }

    if(!currentEvent) {
        return (
            <>
                {headerPortal}
                <div className="h-full flex flex-col">
                    <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-lg">
                        <PencilEdit02Icon className="h-12 w-12 text-gray-300" />
                        <h3 className="mt-4 text-lg font-semibold">Aucun tableau créé</h3>
                        <p className="text-gray-500 mt-3">
                            Créez un événement depuis les paramètres pour commencer
                        </p>
                        <Button className="mt-6" size="lg" variant="outline" onClick={() => navigate("/admin/settings")}>
                            <Settings01Icon className="mr-2 h-4 w-4" />
                            Aller aux paramètres
                        </Button>
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
        {headerPortal}
        <div className="flex flex-col h-full min-h-0">
            {matchError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                    {matchError}
                </div>
            )}

            {/* Tableaux */}
            {groups.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <PencilEdit02Icon className="mx-auto h-12 w-12 text-gray-300" />
                    <h3 className="mt-4 text-lg font-semibold">Aucun tableau créé</h3>
                    <p className="text-gray-500 mt-2">
                        Créez des tableaux depuis les paramètres de l'événement
                    </p>
                    <Button className="mt-4" variant="outline" size="lg" onClick={() => navigate("/admin/settings")}>
                        <Settings01Icon className="mr-2 h-4 w-4" />
                        Aller aux paramètres
                    </Button>
                </div>
            ) : groupesAffiches.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <h3 className="text-lg font-semibold">Aucun joueur ne correspond à « {recherche.trim()} »</h3>
                    <p className="text-muted-foreground mt-2">
                        La recherche porte sur les joueurs des tableaux de cette série.
                    </p>
                </div>
            ) : (
                /*
                 * `display: block` impose au conteneur interne de Radix.
                  *
                 * ScrollArea enveloppe ses enfants dans un div en
                 * `display: table; min-width: 100%`. Une boite de table se
                 * dimensionne sur son contenu : la grille cessait donc d'etre
                 * bornee par la colonne, son `min(100%, 519px)` se resolvait
                 * sur une largeur indefinie, et la piste grandissait jusqu'a
                 * 519. Sur un telephone, le tableau sortait de l'ecran et la
                 * page partait en defilement horizontal. Pire, `useFitToWidth`
                 * ne corrigeait rien : il voyait une place de 519 pour un
                 * contenu de 413, donc rien a reduire.
                 */
                <ScrollArea
                    className={`flex-1 min-h-0 ${BLOC_DEFILANT} ${BARRE_MASQUEE_TELEPHONE}`}
                    type="auto"
                >
                    {/*
                      * Des pistes a la taille d'un tableau, et autant que l'ecran
                      * en porte.
                      *
                      * Un tableau de box mesure **519 px au minimum**, somme des
                      * planchers de ses huit colonnes, et ne descend pas plus bas.
                      * En
                      * fractions, trois colonnes a 1440 donnaient des pistes de
                      * 374 ; `useFitToWidth` reduisait alors le tableau a 72 %
                      * puis s'arretait a son plancher de 0.6, et le reste partait
                      * en barre de defilement. Rapetisse **et** coupe.
                      *
                      * Le nombre de pistes est fixe par palier, et non plus par
                      * `auto-fill`. `auto-fill` comptait avec la taille **maximale**
                      * de la piste, alors 532 : quatre tableaux lui demandaient 2200 px,
                      * et a 2175 il tombait a trois colonnes alors que quatre
                      * tenaient a 526. Les paliers comptent avec le **plancher**,
                      * 519, et 24 de gouttiere :
                      *
                      *   colonne      pistes
                      *   < 1062         1      2 x 519 + 24
                      *   1062-1604      2      3 x 519 + 48
                      *   1605-2147      3      4 x 519 + 72
                      *   >= 2148        4      plafond, decide le 12 novembre
                      *
                      * Container query et non `md:` ou `lg:` : la largeur qui
                      * compte est celle de la colonne, qui depend de la barre
                      * laterale et de la barre de defilement, pas de l'ecran.
                      *
                      * Le plancher est la taille du tableau sur desktop, le reste
                      * de la largeur l'elargit : pistes en `1fr`, gouttiere fixe a
                      * 24. Decide le 12 novembre, et ca retourne l'arbitrage du
                      * 14 septembre qui plafonnait le tableau a 532. Un espace
                      * vide entre les colonnes se lisait moins bien qu'un tableau
                      * plus large.
                      * Le `min(100%, 519px)` de la piste unique evite le
                      * debordement sous 519.
                      */}
                    <div className="@container/tableaux">
                    <div ref={tablesRef} className="grid gap-6 grid-cols-[minmax(min(100%,519px),1fr)] @min-[1062px]/tableaux:grid-cols-[repeat(2,minmax(519px,1fr))] @min-[1605px]/tableaux:grid-cols-[repeat(3,minmax(519px,1fr))] @min-[2148px]/tableaux:grid-cols-[repeat(4,minmax(519px,1fr))]">
                        {groupesAffiches.map(group => {
                            const groupMatches = matches.filter(m => m.group_id === group.id)
                            const sortedGroup = sortPlayersByEarliestDates(group, groupMatches)
                            return (
                                <div key={group.id}>
                                    <DrawTable group={sortedGroup} matches={groupMatches} scoringRules={scoring} displayMode={displayMode} playerAbsences={playerAbsences} onSelectMatch={(match, rowPlayer, opponent) => setSelectedCell({ match, rowPlayer, opponent })} onSelectPlayer={setSelectedPlayer} afficherTelephone />
                                </div>
                            )
                        })}
                    </div>
                    </div>
                </ScrollArea>
            )}

            <MatchScoreDialog
                open={!!selectedCell}
                onOpenChange={(open) => { if (!open) setSelectedCell(null) }}
                match={selectedCell?.match ?? null}
                rowPlayer={selectedCell?.rowPlayer ?? null}
                opponent={selectedCell?.opponent ?? null}
                onSave={handleSaveScore}
                onClear={handleClearScore}
                saving={savingScore}
            />

            <PlayerInfoDialog
                open={!!selectedPlayer}
                onOpenChange={(open) => { if (!open) setSelectedPlayer(null) }}
                player={selectedPlayer}
                details={selectedPlayerDetails}
            />

            <EmbedDrawsDialog
                open={embedOpen}
                onOpenChange={setEmbedOpen}
                embedToken={currentEvent?.embed_token ?? null}
                eventName={currentEvent?.event_name ?? ""}
                roundNumber={currentRound?.round_number ?? null}
            />
        </div>
        </>
    )
}
