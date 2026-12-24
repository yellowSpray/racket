import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useClubConfig } from "@/hooks/useClubConfig"
import { useClubCourts } from "@/hooks/useClubCourts"
import { ClubLogoCard } from "./ClubLogoCard"
import { ClubCourtsCard } from "./ClubCourtsCard"
import { EventDefaultsCard } from "./EventDefaultsCard"
import { ScoringRulesCard } from "./ScoringRulesCard"
import { PromotionRulesCard } from "./PromotionRulesCard"
import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { cn } from "@/lib/utils"
import { SETTINGS_SECTIONS } from "./settingsSections"

/**
 * Reglages du club, en une seule page.
 *
 * Les onglets Evenements et Mon club presentaient deux moities d'une meme
 * chose : tout leur contenu est du reglage de club, applique a la creation
 * d'un evenement. Le nom du premier laissait croire qu'il agissait sur
 * l'evenement en cours, ce qui n'a jamais ete le cas. Les phrases d'en-tete de
 * chaque rubrique, dans `settingsSections.ts`, le disent explicitement.
 *
 * Les regles propres a un evenement se modifient depuis la liste des
 * evenements, en rouvrant son assistant.
 *
 * Les rubriques vivent dans un fichier a part pour que celui-ci n'exporte que
 * son composant : c'est la condition pour que Fast Refresh le remplace en
 * place au lieu de recharger la page a chaque modification.
 */

export function SettingsManager() {
    const { profile } = useAuth()
    const {
        clubConfig,
        scoringRules,
        promotionRules,
        loading,
        error,
        defaultScoring,
        defaultPromotion,
        fetchClubConfig,
        updateClubDefaults,
        upsertScoringRules,
        upsertPromotionRules,
    } = useClubConfig()

    const {
        courts: clubCourts,
        loading: courtsLoading,
        error: courtsError,
        fetchClubCourts,
        addClubCourt,
        updateClubCourt,
        removeClubCourt,
        initClubCourts,
    } = useClubCourts()

    const [activeSection, setActiveSection] = useState(SETTINGS_SECTIONS[0].id)

    const clubId = profile?.club_id ?? null

    useEffect(() => {
        fetchClubConfig(clubId)
        fetchClubCourts(clubId)
    }, [clubId, fetchClubConfig, fetchClubCourts])

    if (!clubId) {
        return (
            <div className="text-center py-12 text-gray-500">
                Aucun club associé à votre profil
            </div>
        )
    }

    if (loading) return <ZoneDeChargement className="min-h-64" />

    if (error) {
        return (
            <div className="text-center py-12 text-red-500">
                Erreur : {error}
            </div>
        )
    }

    const section = SETTINGS_SECTIONS.find(s => s.id === activeSection) ?? SETTINGS_SECTIONS[0]

    return (
        /*
         * SOUS 52REM DE PAGE, LE MENU PASSE AU-DESSUS DU PANNEAU, en barre
         * horizontale qui defile au doigt. Il gardait ses 240 px a toutes les
         * largeurs : a 375 le panneau tombait a 80 px et chaque phrase
         * s'ecrivait mot par mot. 52rem, c'est le menu, sa gouttiere et les
         * 560 px que demande la carte des terrains. Container query et non
         * `lg:` : la barre laterale retire 207 px a la page a partir de 1024.
         *
         * Pas de barre de defilement dessinee sous la barre : Windows en pose
         * une classique de 15 px. La rubrique coupee au bord dit qu'il y en a
         * d'autres.
         *
         * Elle ne deborde pas dans la gouttiere, meme sur telephone. Son
         * parent coupe ce qui depasse, et un clic sur une rubrique la fait
         * defiler jusqu'a elle : le navigateur decalait alors toute la page
         * de 16 px vers la gauche, dans une boite sans barre pour revenir.
         */
        <div className="@container/reglages flex h-full min-h-0 flex-col gap-4 @min-[52rem]/reglages:flex-row @min-[52rem]/reglages:gap-6">
            <nav
                role="tablist"
                aria-orientation="vertical"
                aria-label="Rubriques des paramètres"
                className="flex shrink-0 flex-row gap-1 overflow-x-auto [scrollbar-width:none] @min-[52rem]/reglages:w-60 @min-[52rem]/reglages:flex-col @min-[52rem]/reglages:overflow-visible"
            >
                {SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => {
                    const selected = id === activeSection
                    return (
                        <button
                            key={id}
                            role="tab"
                            type="button"
                            aria-selected={selected}
                            aria-controls={`settings-panel-${id}`}
                            onClick={() => setActiveSection(id)}
                            className={cn(
                                "flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm text-left transition-colors",
                                selected
                                    ? "bg-muted font-semibold text-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                            )}
                        >
                            <Icon size={18} />
                            {label}
                        </button>
                    )
                })}
            </nav>

            <div
                id={`settings-panel-${section.id}`}
                role="tabpanel"
                className="flex-1 min-w-0 overflow-y-auto"
            >
                <p className="text-sm text-muted-foreground mb-4">{section.hint}</p>

                {section.id === "club" && (
                    <ClubLogoCard
                        clubId={clubId}
                        logoUrl={clubConfig?.logo_url}
                        clubName={clubConfig?.club_name ?? ""}
                        onSaved={() => fetchClubConfig(clubId)}
                    />
                )}

                {section.id === "courts" && (
                    <ClubCourtsCard
                        courts={clubCourts}
                        loading={courtsLoading}
                        error={courtsError}
                        defaultNumberOfCourts={clubConfig?.default_number_of_courts ?? 4}
                        defaultStartTime={clubConfig?.default_start_time ?? "19:00"}
                        defaultEndTime={clubConfig?.default_end_time ?? "23:00"}
                        onAdd={(data) => addClubCourt(clubId, data)}
                        onUpdate={updateClubCourt}
                        onRemove={removeClubCourt}
                        onInit={(n, from, to) => initClubCourts(clubId, n, from, to)}
                    />
                )}

                {section.id === "defaults" && (
                    <EventDefaultsCard
                        defaultStartTime={clubConfig?.default_start_time ?? "19:00"}
                        defaultEndTime={clubConfig?.default_end_time ?? "23:00"}
                        defaultMatchDuration={clubConfig?.default_match_duration ?? 30}
                        defaultMinPlayers={clubConfig?.default_min_players_per_group ?? 3}
                        defaultMaxPlayers={clubConfig?.default_max_players_per_group ?? 5}
                        visitorFee={clubConfig?.visitor_fee ?? 0}
                        openToVisitors={clubConfig?.open_to_visitors ?? false}
                        autoRenewPlayers={clubConfig?.auto_renew_players ?? false}
                        onSave={(data) => updateClubDefaults(clubId, data)}
                        onToggleVisitors={async (checked) => {
                            await updateClubDefaults(clubId, { open_to_visitors: checked })
                            fetchClubConfig(clubId)
                        }}
                        onToggleAutoRenew={async (checked) => {
                            await updateClubDefaults(clubId, { auto_renew_players: checked })
                            fetchClubConfig(clubId)
                        }}
                    />
                )}

                {section.id === "scoring" && (
                    <ScoringRulesCard
                        scoringRules={scoringRules}
                        defaultScoring={defaultScoring}
                        onSave={(data) => upsertScoringRules(clubId, data)}
                    />
                )}

                {section.id === "promotion" && (
                    <PromotionRulesCard
                        promotionRules={promotionRules}
                        defaultPromotion={defaultPromotion}
                        onSave={(data) => upsertPromotionRules(clubId, data)}
                    />
                )}
            </div>
        </div>
    )
}
