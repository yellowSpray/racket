import type { Event, EventRound } from "@/types/event"

/**
 * Le prochain evenement du club, hors celui qu'on affiche : celui dont la serie
 * a venir commence le plus tot. Un evenement deja en cours n'est pas « prochain ».
 */
export function prochainEvenement(events: Event[], idAffiche?: string): { event: Event; round: EventRound } | null {
    return events
        .filter(event => event.id !== idAffiche && !event.event_rounds?.some(r => r.status === "active"))
        .flatMap(event => (event.event_rounds ?? []).filter(r => r.status === "upcoming").map(round => ({ event, round })))
        .sort((a, b) => a.round.start_date.localeCompare(b.round.start_date))[0] ?? null
}
