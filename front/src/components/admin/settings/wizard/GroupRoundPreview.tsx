import type { EventRound } from "@/types/event"
import type { Group } from "@/types/draw"
import type { Match } from "@/types/match"
import type { PlayerMovement } from "@/lib/playerMovement"
import { useMemo, useEffect } from "react"
import { generateGroupRounds, calculateDates, SCHEDULE_TEMPLATES, optimizePlayerOrderForAbsences } from "@/lib/matchScheduler"
import { DrawTable } from "@/components/admin/draws/DrawTable"
import { CONTENEUR_DES_TABLEAUX, GRILLE_DES_TABLEAUX } from "@/lib/grilleDesTableaux"

interface GroupRoundPreviewProps {
    round: EventRound
    groups: Group[]
    playerAbsences?: Map<string, string[]>
    /** Parcours de chaque joueur depuis la série précédente, indexé par id de joueur. */
    playerMovements?: Map<string, PlayerMovement>
}

export function GroupRoundPreview({ round, groups, playerAbsences, playerMovements }: GroupRoundPreviewProps) {
    const dates = useMemo(
        () => calculateDates(round.start_date, round.end_date, round.playing_dates),
        [round.start_date, round.end_date, round.playing_dates]
    )

    useEffect(() => {
        console.group("[GroupRoundPreview] Absences joueurs")
        console.log("Dates de l'événement :", dates)
        if (!playerAbsences || playerAbsences.size === 0) {
            console.log("Aucune absence détectée")
        } else {
            console.log(`${playerAbsences.size} joueur(s) avec absences :`)
            for (const [playerId, absentDates] of playerAbsences) {
                const player = groups.flatMap(g => g.players || []).find(p => p.id === playerId)
                const name = player ? `${player.first_name} ${player.last_name}` : playerId
                const relevant = absentDates.filter(d => dates.includes(d))
                console.log(
                    `  ${name} : absences : [${absentDates.join(", ")}]` +
                    (relevant.length > 0 ? ` → impact sur dates event : [${relevant.join(", ")}]` : " → aucun impact sur les dates de l'event")
                )
            }
        }
        console.groupEnd()
    }, [playerAbsences, dates, groups])

    // Appliquer le même réordonnancement que le scheduler pour que les dates coïncident
    const optimizedGroups = useMemo(() => {
        if (!playerAbsences || playerAbsences.size === 0) return groups
        return groups.map(group => {
            const players = group.players || []
            const template = SCHEDULE_TEMPLATES[players.length]
            if (!template) return group
            return { ...group, players: optimizePlayerOrderForAbsences(players, template, dates, playerAbsences) }
        })
    }, [groups, playerAbsences, dates])

    const groupRounds = useMemo(() => generateGroupRounds(optimizedGroups), [optimizedGroups])

    const matchesByGroup = useMemo(() => {
        const result = new Map<string, Match[]>()

        optimizedGroups.forEach((group, groupIdx) => {
            const players = group.players ?? []
            const rounds = groupRounds[groupIdx] ?? []
            const template = SCHEDULE_TEMPLATES[players.length]
            const matches: Match[] = []

            rounds.forEach((round, roundIdx) => {
                round.pairings.forEach((p, pIdx) => {
                    let date = ""
                    if (dates.length > 0) {
                        if (template) {
                            const pos1 = players.findIndex(pl => pl.id === p.player1Id)
                            const pos2 = players.findIndex(pl => pl.id === p.player2Id)
                            const dateIdx = pos1 >= 0 && pos2 >= 0 ? template[pos1][pos2] : roundIdx
                            date = dates[dateIdx % dates.length] ?? ""
                        } else {
                            date = dates[roundIdx % dates.length] ?? ""
                        }
                    }
                    matches.push({
                        id: `preview-${group.id}-${roundIdx}-${pIdx}`,
                        group_id: group.id,
                        player1_id: p.player1Id,
                        player2_id: p.player2Id,
                        match_date: date,
                        match_time: "",
                        court_number: null,
                        winner_id: null,
                        score: null,
                    })
                })
            })

            result.set(group.id, matches)
        })

        return result
    }, [optimizedGroups, groupRounds, dates])

    return (
        /*
         * LA GRILLE DE LA PAGE TABLEAUX, voir `lib/grilleDesTableaux` : par
         * paliers sur la largeur de la colonne, 519 px au minimum par tableau,
         * quatre par rangee au plus. L'apercu gardait une, deux puis trois
         * colonnes selon l'ecran. Demande de Tim le 17 decembre.
         *
         * La zone qui defile porte le conteneur, la grille vit dedans : une
         * container query mesure la boite qui la contient, et celle-ci est
         * aussi celle qui prend la hauteur restante. Container query et non
         * `lg:`, l'apercu vivant aussi dans le dialogue de creation
         * d'evenement, dont la largeur n'est pas celle de l'ecran.
         *
         * `auto-rows-min` + `content-start` restent : sans eux, si la grille
         * recevait une hauteur definie, ses lignes se partageraient l'espace et
         * le `h-full` de DrawTable, combine a son `overflow-hidden`, rognerait
         * les tableaux.
         */
        <div className={`${CONTENEUR_DES_TABLEAUX} flex-1 min-h-0 overflow-y-auto`}>
            <div className={`${GRILLE_DES_TABLEAUX} auto-rows-min content-start`}>
                {optimizedGroups.map(group => (
                    <DrawTable
                        key={group.id}
                        group={group}
                        matches={matchesByGroup.get(group.id) ?? []}
                        playerMovements={playerMovements}
                    />
                ))}
            </div>
        </div>
    )
}
