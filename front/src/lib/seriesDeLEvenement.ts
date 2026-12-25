import type { EventRound } from "@/types/event"

/** Vrai si aucune serie de l'evenement ne suit celle-ci. */
export function estLaDerniereSerie(rounds: EventRound[] | undefined, round: EventRound): boolean {
    return !(rounds ?? []).some(r => r.round_number > round.round_number)
}

/**
 * La serie qu'un joueur vit en ce moment et celle qui vient, si elle existe.
 *
 * Entre deux series, la derniere jouee reste l'actuelle : l'evenement continue,
 * il n'a pas de fin. Avant la toute premiere, c'est elle.
 */
export function seriesDeLEvenement(rounds: EventRound[] | undefined): { actuelle: EventRound | null; suivante: EventRound | null } {
    const series = [...(rounds ?? [])].sort((a, b) => a.round_number - b.round_number)
    const actuelle = series.find(r => r.status === "active")
        ?? series.filter(r => r.status === "completed").at(-1)
        ?? series[0]
        ?? null
    const suivante = series.find(r => r.status === "upcoming" && !!actuelle && r.round_number > actuelle.round_number) ?? null
    return { actuelle, suivante }
}
