import type { Event, EventRound, CalendarType } from "@/types/event"
import { useState, useEffect, useMemo } from "react"
import { supabase } from "@/lib/supabaseClient"
import { toast } from "sonner"
import { minutesToInterval } from "@/lib/utils"
import type { WizardRoundConfigData } from "./WizardRoundStepConfig"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MultiDateCalendar } from "@/components/ui/multi-date-calendar"
import { Calendar03Icon, Cancel01Icon, ArrowLeft01Icon, ArrowRight01Icon } from "hugeicons-react"

interface WizardRoundStepCalendarProps {
    event: Event
    round: EventRound | null
    nextRoundNumber: number
    configData: WizardRoundConfigData
    onSave: (savedRound: EventRound) => void
    onPrevious?: () => void
    /** Libellé du bouton de validation — « Suivant » en wizard, « Enregistrer » en section. */
    submitLabel?: string
}

function CalendarDaySelection({
    playingDates,
    setPlayingDates,
    deadline,
    setDeadline,
}: {
    playingDates: string[]
    setPlayingDates: (d: string[]) => void
    deadline: string
    setDeadline: (d: string) => void
}) {
    const sorted = useMemo(() => [...playingDates].sort(), [playingDates])

    /*
     * Sous 32rem, le calendrier puis les jours choisis et la date limite
     * s'empilent. Cote a cote, le calendrier recevait 160 px a 375 et les
     * jours de la semaine se chevauchaient, « Lun » dans 15 px.
     */
    return (
        <div data-calendrier className="@container/calendrier">
        <div className="grid grid-cols-1 gap-6 @min-[32rem]/calendrier:grid-cols-2">
            <div className="grid gap-2">
                <Label>
                    Jours des matchs <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                    Sélectionnez les dates précises où les matchs se déroulent.
                </p>
                <MultiDateCalendar
                    selectedDates={playingDates}
                    onChange={setPlayingDates}
                    className="w-full"
                />
            </div>

            <div className="flex flex-col gap-4">
                <div className="bg-muted/30 rounded-lg p-4 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-4">
                        <Calendar03Icon className="h-4 w-4 text-muted-foreground" />
                        <Label>Jours sélectionnés</Label>
                    </div>
                    {sorted.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Aucun jour sélectionné</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {sorted.map(date => (
                                <span
                                    key={date}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/20 text-xs font-medium"
                                >
                                    {new Date(date + "T00:00:00").toLocaleDateString("fr-FR", {
                                        weekday: "short", day: "numeric", month: "short",
                                    })}
                                    <button
                                        type="button"
                                        onClick={() => setPlayingDates(playingDates.filter(d => d !== date))}
                                        aria-label={`Retirer le ${new Date(date + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}`}
                                        className="ml-1 text-muted-foreground hover:text-foreground"
                                    >
                                        <Cancel01Icon className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="deadline_day">Date limite (optionnelle)</Label>
                    <p className="text-xs text-muted-foreground">
                        La série sera automatiquement marquée comme terminée après cette date.
                    </p>
                    <Input
                        id="deadline_day"
                        type="date"
                        value={deadline}
                        onChange={e => setDeadline(e.target.value)}
                    />
                </div>
            </div>
        </div>
        </div>
    )
}

function CalendarPeriod({
    startDate,
    endDate,
    setStartDate,
    setEndDate,
}: {
    startDate: string
    endDate: string
    setStartDate: (d: string) => void
    setEndDate: (d: string) => void
}) {
    return (
        <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label htmlFor="start_date">
                    Date de début <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="start_date"
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="end_date">
                    Date de fin <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="end_date"
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={e => setEndDate(e.target.value)}
                />
            </div>
        </div>
    )
}

export function WizardRoundStepCalendar({
    event,
    round,
    nextRoundNumber,
    configData,
    onSave,
    onPrevious,
    submitLabel = "Suivant",
}: WizardRoundStepCalendarProps) {
    const calendarType: CalendarType = event.calendar_type ?? "day_selection"

    // Champs calendrier — day_selection
    const [playingDates, setPlayingDates] = useState<string[]>([])

    // Champs calendrier — period
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate]     = useState("")

    // Deadline (commun)
    const [deadline, setDeadline] = useState("")
    const [loading, setLoading]   = useState(false)
    const [error, setError]       = useState("")

    useEffect(() => {
        if (round) {
            setDeadline(round.deadline || "")

            if (calendarType === "day_selection") {
                setPlayingDates(round.playing_dates || [])
            } else {
                setStartDate(round.start_date || "")
                setEndDate(round.end_date || "")
            }
        }
    }, [round, calendarType])

    const validate = (): string => {
        if (calendarType === "day_selection" && playingDates.length === 0)
            return "Sélectionnez au moins une date de jeu"
        if (calendarType === "period" && !startDate)
            return "La date de début est requise"
        if (calendarType === "period" && !endDate)
            return "La date de fin est requise"
        if (calendarType === "period" && endDate < startDate)
            return "La date de fin doit être après la date de début"
        return ""
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const validationError = validate()
        if (validationError) { setError(validationError); return }

        setError("")
        setLoading(true)

        const sorted = calendarType === "day_selection"
            ? [...playingDates].sort()
            : []

        const roundData = {
            start_time: configData.startTime || null,
            end_time: configData.endTime || null,
            number_of_courts: configData.courts,
            estimated_match_duration: configData.matchDuration ? minutesToInterval(configData.matchDuration) : null,
            deadline: deadline || null,
            ...(calendarType === "day_selection"
                ? {
                    start_date: sorted[0],
                    end_date: sorted[sorted.length - 1],
                    playing_dates: sorted,
                }
                : {
                    start_date: startDate,
                    end_date: endDate,
                    playing_dates: null,
                }),
        }

        try {
            if (round) {
                const { data, error: err } = await supabase
                    .from("event_rounds")
                    .update(roundData)
                    .eq("id", round.id)
                    .select()
                    .single()
                if (err) { toast.error("Impossible de modifier la série"); return }
                toast.success("Série mise à jour")
                onSave(data as EventRound)
            } else {
                const { data, error: err } = await supabase
                    .from("event_rounds")
                    .insert([{ event_id: event.id, round_number: nextRoundNumber, status: "upcoming", ...roundData }])
                    .select()
                    .single()
                if (err) { toast.error("Impossible de créer la série"); return }
                toast.success("Série créée")
                onSave(data as EventRound)
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="grid gap-6 pt-2 pb-4">
                {/* Section calendrier selon le type de l'event */}
                {calendarType === "day_selection" ? (
                    <CalendarDaySelection
                        playingDates={playingDates}
                        setPlayingDates={setPlayingDates}
                        deadline={deadline}
                        setDeadline={setDeadline}
                    />
                ) : (
                    <>
                        <CalendarPeriod
                            startDate={startDate}
                            endDate={endDate}
                            setStartDate={setStartDate}
                            setEndDate={setEndDate}
                        />
                        <div className="grid gap-2 max-w-xs">
                            <Label htmlFor="deadline">Date limite (optionnelle)</Label>
                            <p className="text-xs text-muted-foreground">
                                La série sera automatiquement marquée comme terminée après cette date.
                            </p>
                            <Input
                                id="deadline"
                                type="date"
                                value={deadline}
                                onChange={e => setDeadline(e.target.value)}
                            />
                        </div>
                    </>
                )}

                {error && <p className="text-sm text-red-600">{error}</p>}
            </div>

            <div className="flex justify-between pt-4">
                {onPrevious ? (
                    <Button type="button" size="lg" variant="outline" onClick={onPrevious}>
                        <ArrowLeft01Icon className="h-4 w-4" />
                        Précédent
                    </Button>
                ) : (
                    <span />
                )}
                <Button type="submit" size="lg" disabled={loading}>
                    {loading ? "Enregistrement…" : submitLabel}
                    {!loading && submitLabel === "Suivant" && <ArrowRight01Icon className="h-4 w-4" />}
                </Button>
            </div>
        </form>
    )
}
