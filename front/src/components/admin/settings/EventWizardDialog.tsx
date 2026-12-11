import type { Event, EventRound } from "@/types/event"
import type { ClubDefaults } from "./EventDialog"
import { transformGroups, type Group } from "@/types/draw"
import type { Match } from "@/types/match"
import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabaseClient"
import { intervalToMinutes, formatTimeForInput, sortGroupsByName } from "@/lib/utils"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import {
    Stepper,
    StepperContent,
    StepperItem,
    StepperNav,
    StepperTrigger,
    StepperIndicator,
    StepperSeparator,
    StepperTitle,
} from "@/components/ui/stepper"
import { WizardStepConfig, type WizardConfigData } from "./wizard/WizardStepConfig"
import { WizardStepCalendar } from "./wizard/WizardStepCalendar"
import { WizardStepRegistrations } from "./wizard/WizardStepRegistrations"
import { WizardStepGroups } from "./wizard/WizardStepGroups"
import { WizardStepMatches } from "./wizard/WizardStepMatches"
import { Tick02Icon } from "hugeicons-react"
import { DIALOGUE } from "@/lib/dialogue"
import { TITRE_ETAPE } from "@/lib/etapes"

interface EventWizardDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    event: Event | null
    onSuccess: () => void
    clubDefaults?: ClubDefaults
}

export function EventWizardDialog({ open, onOpenChange, event, onSuccess, clubDefaults }: EventWizardDialogProps) {
    const [activeStep, setActiveStep] = useState(1)
    const [configData, setConfigData] = useState<WizardConfigData | null>(null)
    const [wizardEvent, setWizardEvent] = useState<Event | null>(null)
    const [wizardRound, setWizardRound] = useState<EventRound | null>(null)
    const [registeredPlayerIds, setRegisteredPlayerIds] = useState<Set<string>>(new Set())
    const [groups, setGroups] = useState<Group[]>([])
    const [matches, setMatches] = useState<Match[]>([])

    const isEditing = !!event

    // Determiner la completion des etapes
    const step1Completed = !!configData
    const step2Completed = !!wizardEvent
    const step3Completed = registeredPlayerIds.size > 0
    const step4Completed = groups.length > 0 && groups.some(g => (g.players || []).length > 0)
    const step5Completed = matches.length > 0

    const loadEventData = useCallback(async (eventId: string, roundId: string) => {
        // Charger les inscriptions
        const { data: registrationsData } = await supabase
            .from("event_players")
            .select("profile_id")
            .eq("event_id", eventId)

        if (registrationsData) {
            setRegisteredPlayerIds(new Set(registrationsData.map(r => r.profile_id as string)))
        }

        // Charger les groupes
        const { data: groupsData } = await supabase
            .from("groups")
            .select("*, group_players(profile_id, profiles(id, first_name, last_name, phone, power_ranking))")
            .eq("round_id", roundId)
            .order("group_name")

        if (groupsData) {
            const transformedGroups = sortGroupsByName(transformGroups(groupsData))
            setGroups(transformedGroups)

            // Charger les matchs si des groupes existent
            if (groupsData.length > 0) {
                const groupIds = groupsData.map(g => g.id)
                const { data: matchesData } = await supabase
                    .from("matches")
                    .select(`
                        *,
                        player1:profiles!matches_player1_id_fkey(id, first_name, last_name),
                        player2:profiles!matches_player2_id_fkey(id, first_name, last_name),
                        group:groups(id, group_name, round_id)
                    `)
                    .in("group_id", groupIds)
                    .order("match_date")
                    .order("match_time")

                if (matchesData) {
                    setMatches(matchesData)
                }
            }
        }
    }, [])

    // Reset uniquement quand le dialog s'ouvre (pas a chaque re-render)
    useEffect(() => {
        if (!open) return

        if (event) {
            const rounds = event.event_rounds ?? []
            const currentRound = rounds.find(r => r.status === "active") ?? rounds[rounds.length - 1] ?? null
            setWizardEvent(event)
            setWizardRound(currentRound)
            setConfigData({
                eventName: event.event_name,
                startTime: formatTimeForInput(currentRound?.start_time) || "19:00",
                endTime: formatTimeForInput(currentRound?.end_time) || "23:00",
                numberOfCourts: currentRound?.number_of_courts ?? 1,
                matchDuration: intervalToMinutes(currentRound?.estimated_match_duration),
            })
            setActiveStep(1)
            if (currentRound) loadEventData(event.id, currentRound.id)
        } else {
            setConfigData(null)
            setWizardEvent(null)
            setWizardRound(null)
            setRegisteredPlayerIds(new Set())
            setGroups([])
            setMatches([])
            setActiveStep(1)
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only on open/event change
    }, [open, event])

    const handleStepChange = (step: number) => {
        if (!isEditing) {
            if (step > 1 && !step1Completed) return
            if (step > 2 && !step2Completed) return
            if (step > 3 && !step3Completed) return
            if (step > 4 && !step4Completed) return
        } else {
            if (step === 2 && !step1Completed) return
            if (step === 3 && !step2Completed) return
            if (step === 4 && !step3Completed) return
            if (step === 5 && !step4Completed) return
        }

        setActiveStep(step)
    }

    const handleConfigNext = (data: WizardConfigData) => {
        setConfigData(data)
        setActiveStep(2)
    }

    const handleCalendarSave = (savedEvent: Event, savedRound: EventRound) => {
        setWizardEvent(savedEvent)
        setWizardRound(savedRound)
        setActiveStep(3)
    }

    const handleRegistrationsChanged = (playerIds: Set<string>) => {
        setRegisteredPlayerIds(playerIds)
    }

    const handleGroupsChanged = (updatedGroups: Group[]) => {
        setGroups(updatedGroups)
    }

    const handleMatchesChanged = (updatedMatches: Match[]) => {
        setMatches(updatedMatches)
    }

    const handleFinish = () => {
        onSuccess()
        onOpenChange(false)
    }

    const handleClose = (isOpen: boolean) => {
        if (!isOpen && wizardEvent) {
            onSuccess()
        }
        onOpenChange(isOpen)
    }

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className={`${DIALOGUE} bg-white transition-[max-width] ${activeStep >= 4 ? 'sm:max-w-[95vw] lg:max-w-[1200px]' : activeStep === 3 ? 'sm:max-w-[760px]' : 'sm:max-w-[700px]'}`}>
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? "Modifier l'événement" : "Créer un événement"}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? "Modifiez la configuration, le calendrier, les inscriptions, les tableaux ou les matchs"
                            : "Configurez votre événement en 5 étapes"
                        }
                    </DialogDescription>
                </DialogHeader>

                <Stepper
                    value={activeStep}
                    onValueChange={handleStepChange}
                    indicators={{ completed: <Tick02Icon className="h-4 w-4" /> }}
                >
                    <StepperNav className="mb-6">
                        <StepperItem step={1} completed={step1Completed}>
                            <StepperTrigger>
                                <StepperIndicator>1</StepperIndicator>
                            </StepperTrigger>
                            <StepperTitle className={TITRE_ETAPE}>Configuration</StepperTitle>
                            <StepperSeparator />
                        </StepperItem>

                        <StepperItem
                            step={2}
                            completed={step2Completed}
                            disabled={!step1Completed}
                        >
                            <StepperTrigger>
                                <StepperIndicator>2</StepperIndicator>
                            </StepperTrigger>
                            <StepperTitle className={TITRE_ETAPE}>Calendrier</StepperTitle>
                            <StepperSeparator />
                        </StepperItem>

                        <StepperItem
                            step={3}
                            completed={step3Completed}
                            disabled={!step2Completed}
                        >
                            <StepperTrigger>
                                <StepperIndicator>3</StepperIndicator>
                            </StepperTrigger>
                            <StepperTitle className={TITRE_ETAPE}>Inscriptions</StepperTitle>
                            <StepperSeparator />
                        </StepperItem>

                        <StepperItem
                            step={4}
                            completed={step4Completed}
                            disabled={!step3Completed}
                        >
                            <StepperTrigger>
                                <StepperIndicator>4</StepperIndicator>
                            </StepperTrigger>
                            <StepperTitle className={TITRE_ETAPE}>Tableaux</StepperTitle>
                            <StepperSeparator />
                        </StepperItem>

                        <StepperItem
                            step={5}
                            completed={step5Completed}
                            disabled={!step4Completed}
                        >
                            <StepperTrigger>
                                <StepperIndicator>5</StepperIndicator>
                            </StepperTrigger>
                            <StepperTitle className={TITRE_ETAPE}>Matchs</StepperTitle>
                        </StepperItem>
                    </StepperNav>

                    <StepperContent value={1}>
                        <WizardStepConfig
                            event={wizardEvent}
                            round={wizardRound}
                            configData={configData}
                            onNext={handleConfigNext}
                            clubDefaults={clubDefaults}
                        />
                    </StepperContent>

                    <StepperContent value={2}>
                        {configData && (
                            <WizardStepCalendar
                                event={wizardEvent}
                                round={wizardRound}
                                configData={configData}
                                onSave={handleCalendarSave}
                                onPrevious={() => setActiveStep(1)}
                            />
                        )}
                    </StepperContent>

                    <StepperContent value={3}>
                        {/* La série conditionne le rendu comme aux étapes 4 et 5 :
                            les inscriptions se résolvent au niveau de la série. */}
                        {wizardEvent && wizardRound && (
                            <WizardStepRegistrations
                                event={wizardEvent}
                                round={wizardRound}
                                onRegistrationsChanged={handleRegistrationsChanged}
                                onNext={() => setActiveStep(4)}
                                onPrevious={() => setActiveStep(2)}
                            />
                        )}
                    </StepperContent>

                    <StepperContent value={4}>
                        {wizardEvent && wizardRound && (
                            <WizardStepGroups
                                event={wizardEvent}
                                round={wizardRound}
                                groups={groups}
                                eventPlayerIds={registeredPlayerIds}
                                onGroupsChanged={handleGroupsChanged}
                                onNext={() => setActiveStep(5)}
                                onPrevious={() => setActiveStep(3)}
                            />
                        )}
                    </StepperContent>

                    <StepperContent value={5}>
                        {wizardEvent && wizardRound && (
                            <WizardStepMatches
                                event={wizardEvent}
                                round={wizardRound}
                                groups={groups}
                                matches={matches}
                                onMatchesChanged={handleMatchesChanged}
                                onPrevious={() => setActiveStep(4)}
                                onFinish={handleFinish}
                            />
                        )}
                    </StepperContent>
                </Stepper>
            </DialogContent>
        </Dialog>
    )
}
