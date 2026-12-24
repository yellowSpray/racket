import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Group, GroupPlayer } from "@/types/draw";
import type { Match } from "@/types/match";
import { DEFAULT_SCORE_POINTS, type ScoringSource } from "@/lib/effectiveRules";
import { isMatchUnplayed } from "@/lib/matchScore";
import { useMemo, useRef, useState } from "react";
import { calculateGroupStandings, getPointsForScore } from "@/lib/rankingEngine";
import type { PlayerMovement } from "@/lib/playerMovement";
import { PlayerMovementBadge } from "./PlayerMovementBadge";
import { useFitToWidth } from "@/hooks/useFitToWidth";

interface DrawTableProps {
    group: Group
    matches?: Match[]
    /** Bareme deja resolu par l'appelant, via useEffectiveRules. */
    scoringRules?: ScoringSource
    displayMode?: "score" | "points"
    playerAbsences?: Map<string, string[]>
    /**
     * Parcours de chaque joueur depuis la série précédente, indexé par id de joueur.
     * Omis hors configuration de série : la table reste alors strictement inchangée.
     */
    playerMovements?: Map<string, PlayerMovement>
    /**
     * Rend les cases de match cliquables (saisie du score côté admin).
     * Omis ailleurs, notamment sur les pages joueur, la table reste en lecture seule.
     */
    onSelectMatch?: (match: Match, rowPlayer: GroupPlayer, opponent: GroupPlayer) => void
    /**
     * Rend le nom des joueurs actionnable, pour ouvrir leur fiche.
     * Omis ailleurs, le nom reste du texte simple : pas de rôle bouton trompeur
     * sur les pages joueur.
     */
    onSelectPlayer?: (player: GroupPlayer) => void
    /**
     * Ecrit le numero de chaque joueur sous son nom. Pour l'admin, qui
     * l'emporte dans l'export PDF, et depuis le 24 decembre pour un joueur
     * connecte, qui doit pouvoir joindre ses adversaires. Jamais dans le cadre
     * integre : un numero n'a rien a faire sur un site public.
     */
    afficherTelephone?: boolean
    /** Fait du numero un lien d'appel. Omis cote admin, le numero reste du texte. */
    telephoneEnLien?: boolean
}

/**
 * Le resultat d'une case, en pastille plutot qu'en texte colore.
 *
 * Quatre tons, les memes que la tuile des matchs du dashboard, et la regle est
 * la meme des deux cotes : **un fond plein dit qu'un resultat est acquis, un
 * contour dit qu'on attend encore quelque chose.** Le vert pour une victoire,
 * le neutre pour une defaite, l'ambre plein pour un forfait, qui est un
 * resultat et rapporte des points, l'ambre en contour pour un match dont
 * l'heure est passee sans que personne n'ait rien saisi.
 *
 * Le tableau confondait les deux ambres : un forfait enregistre et un match
 * oublie avaient la meme tete, alors que le second est le seul des deux qui
 * demande une action.
 */
function Pastille({ ton, children }: { ton: "gagne" | "perdu" | "absence" | "nonJoue"; children: React.ReactNode }) {
    const tons = {
        gagne: "bg-success-soft border-success-soft-border text-success-soft-foreground",
        perdu: "bg-card border-border text-foreground",
        absence: "bg-warning-soft border-warning-soft-border text-warning-soft-foreground",
        nonJoue: "bg-card border-warning-border text-warning-soft-foreground",
    }
    return (
        <span data-pastille-resultat={ton}
              className={`inline-block min-w-9 rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${tons[ton]}`}>
            {children}
        </span>
    )
}

// Dernier recours si l'appelant n'a pas encore resolu de bareme.
const DEFAULT_SCORING: ScoringSource = { score_points: [...DEFAULT_SCORE_POINTS] }

export function DrawTable({ group, matches = [], scoringRules, displayMode = "score", playerAbsences, playerMovements, onSelectMatch, onSelectPlayer, afficherTelephone = false, telephoneEnLien = false }: DrawTableProps) {

    const players = useMemo(() => group.players || [], [group.players])
    const maxPlayers = group.max_players || 6
    const [hoveredMatch, setHoveredMatch] = useState<{row: number, col: number} | null>(null)

    const rules = scoringRules ?? DEFAULT_SCORING

    // Calculer les standings
    const standings = useMemo(() => {
        if (players.length === 0) return null
        const playerData = players.map(p => ({
            id: p.id,
            first_name: p.first_name,
            last_name: p.last_name,
        }))
        return calculateGroupStandings(matches, group.id, group.group_name, playerData, rules)
    }, [matches, group.id, group.group_name, players, rules])

    // Map playerId → points pour accès rapide
    const pointsMap = useMemo(() => {
        const map = new Map<string, number>()
        if (standings) {
            for (const s of standings.standings) {
                map.set(s.playerId, s.points)
            }
        }
        return map
    }, [standings])

    const findMatch = (id1: string, id2: string): Match | undefined =>
        matches.find(m =>
            (m.player1_id === id1 && m.player2_id === id2) ||
            (m.player1_id === id2 && m.player2_id === id1)
        )

    const MONTHS = ['jan.', 'fév.', 'mars', 'avr.', 'mai', 'juin', 'juil', 'août', 'sept', 'oct.', 'nov.', 'déc.']

    const formatDate = (dateStr: string) => {
        const [, month, day] = dateStr.split('-')
        return `${day}-${MONTHS[parseInt(month, 10) - 1]}`
    }

    /*
     * Meme date, en chiffres. Une box de six joueurs fait huit colonnes : sous
     * 640 pixels, « 05-mars » est le libelle le plus large de la grille et il
     * suffit a la faire deborder. Les deux versions sont rendues, le CSS
     * choisit : pas de mesure de largeur en JavaScript, pas de premier rendu
     * dans le mauvais format.
     */
    const formatDateShort = (dateStr: string) => {
        const [, month, day] = dateStr.split('-')
        return `${day}/${month}`
    }

    const formatTime = (timeStr: string) => {
        const match = timeStr.match(/(\d{2}:\d{2})/)
        return match ? match[1] : timeStr
    }

    const displaySlots = Math.max(maxPlayers, players.length)
    const slots = Array.from({ length: displaySlots }, (_, index) => {
        return players[index] || null
    })

    const getPlayerLetter = (index: number) => {
        return String.fromCharCode(65 + index)
    }

    /**
     * Détermine si le joueur de la ligne (row) est le gagnant du match
     * dans la perspective de la cellule (row vs col).
     */
    const isRowPlayerWinner = (match: Match, rowPlayerId: string): boolean => {
        return match.winner_id === rowPlayerId
    }

    /**
     * Affiche le score du point de vue du joueur de la ligne.
     * Si le joueur est player1, le score reste tel quel (ex: "3-1").
     * Si le joueur est player2, on inverse (ex: "1-3").
     */
    const orientedScore = (match: Match, rowPlayerId: string): string => {
        const score = match.score
        if (!score) return ""
        if (score === "WO" || score === "ABS") return score
        const parts = score.split("-")
        if (parts.length !== 2) return score
        if (match.player1_id === rowPlayerId) return score
        return `${parts[1]}-${parts[0]}`
    }

    /*
     * Le nom complet, prenom et nom, a toutes les largeurs.
     *
     * L'abreviation « C. Bouchard » des petits ecrans a disparu. Elle rendait
     * une quarantaine de pixels a la grille, mais au prix de la seule colonne
     * qui porte de l'information non repetable : les dates se devinent, un
     * prenom non. `useFitToWidth` rend ces pixels autrement, en reduisant tout
     * proportionnellement au lieu de mutiler une colonne.
     */
    const PlayerName = ({ player }: { player: GroupPlayer }) => (
        <>{`${player.first_name} ${player.last_name}`.trim()}</>
    )

    /*
     * Quand meme les colonnes au plus court ne suffisent pas, on reduit
     * l'affichage au lieu de faire apparaitre une barre : c'est le
     * comportement qu'avaient les anciens tableaux publies en image.
     */
    const cadre = useRef<HTMLDivElement>(null)
    useFitToWidth(cadre, `${slots.length}:${matches.length}`, "table")

    /*
     * Le cadre defile horizontalement au lieu de rogner : une box de six
     * joueurs depasse la largeur d'un telephone, et overflow-hidden coupait
     * les dernieres colonnes sans que rien ne l'indique.
     */
    return (
        <div ref={cadre} className="rounded-xl overflow-x-auto h-full border border-grid-line bg-card" data-draw-table>
            <Table className="w-full h-full border-collapse">
                <TableHeader>
                    <TableRow>
                        {/* Le nom de la box occupe la cellule du coin, la seule
                            que la grille laisse libre. */}
                        <TableHead className="bg-info-soft text-foreground font-bold min-w-20 sm:min-w-24 text-center border-r border-b border-grid-line">
                            {group.group_name}
                        </TableHead>

                        {slots.map((slot, index) => (
                            <TableHead
                                key={index}
                                className={`text-center font-semibold text-xs min-w-9 sm:min-w-12 border-r border-b border-grid-line ${!slot ? 'bg-neutral-soft text-muted-foreground' : 'bg-axis text-axis-foreground'}`}
                            >
                                {getPlayerLetter(index)}
                            </TableHead>
                        ))}

                        <TableHead className="bg-success-soft text-success-soft-foreground text-center font-bold min-w-9 sm:min-w-12 border-b border-grid-line">
                            <span className="sm:hidden">Pts</span>
                            <span className="hidden sm:inline">Total</span>
                        </TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {slots.map((player, rowIndex) => (
                        <TableRow key={rowIndex} className="group hover:bg-transparent">
                            <TableCell className={`font-medium border-r border-b border-grid-line group-last:border-b-0 ${player ? 'bg-axis text-axis-foreground' : 'bg-neutral-soft'}`}>
                                {player ? (
                                    /*
                                     * Plus de lettre de reperage en tete de
                                     * rangee. Les rangees suivent l'ordre des
                                     * colonnes, la premiere est A, et la case
                                     * hachuree de la diagonale situe la ligne a
                                     * elle seule. Ces 24 px, plus les 88 de
                                     * largeur bornee, reviennent au nom.
                                     *
                                     * `max-w-40` : sans plafond, un seul nom
                                     * long elargit la colonne, donc le tableau,
                                     * donc le facteur de reduction de tous les
                                     * autres. Mesure : « Jean-Christophe
                                     * Vandenplas-Martin » faisait passer la
                                     * largeur naturelle de 466 a 605 px et
                                     * reduisait la box entiere a 88 % sur un
                                     * ecran de bureau ou elle tenait. Au-dela
                                     * de 160 px le nom se tronque, lui seul.
                                     */
                                    <div className="flex max-w-40 flex-col justify-center px-2 py-0.5">
                                        <span className="min-w-0 truncate text-xs font-bold flex items-center gap-1">
                                            {onSelectPlayer ? (
                                                <span
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => onSelectPlayer(player)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault()
                                                            onSelectPlayer(player)
                                                        }
                                                    }}
                                                    className="truncate cursor-pointer hover:underline"
                                                >
                                                    <PlayerName player={player} />
                                                </span>
                                            ) : (
                                                <span className="truncate"><PlayerName player={player} /></span>
                                            )}
                                            {playerMovements?.get(player.id) && (
                                                <PlayerMovementBadge movement={playerMovements.get(player.id)!} />
                                            )}
                                        </span>
                                        {/*
                                          * Jamais tronque : un numero coupe ne
                                          * sert a rien, c'est ce qui l'avait
                                          * fait retirer une premiere fois. Il
                                          * tient dans les 160 px du nom, et
                                          * `useFitToWidth` reduit le tableau
                                          * entier s'il manque de place.
                                          *
                                          * La ligne reste meme vide, pour que
                                          * toutes les rangees aient la meme
                                          * hauteur.
                                          */}
                                        {afficherTelephone && (
                                            <span data-telephone className="whitespace-nowrap text-[10px] leading-tight font-normal tabular-nums text-muted-foreground">
                                                {player.phone && telephoneEnLien ? (
                                                    <a
                                                        href={`tel:${player.phone.replace(/[^+\d]/g, "")}`}
                                                        aria-label={`Appeler ${player.first_name} ${player.last_name} au ${player.phone}`}
                                                        className="hover:text-foreground hover:underline"
                                                    >
                                                        {player.phone}
                                                    </a>
                                                ) : player.phone || " "}
                                            </span>
                                        )}
                                    </div>
                                ) : (
                                    /* Une place libre ne s'annonce pas : la rangee
                                       et la colonne grises le disent deja. */
                                    <div className="h-6 px-2 py-0.5" />
                                )}
                            </TableCell>

                            {slots.map((opponent, colIndex) => {
                                const isHovered = hoveredMatch && (
                                    (hoveredMatch.row === rowIndex && hoveredMatch.col === colIndex) ||
                                    (hoveredMatch.row === colIndex && hoveredMatch.col === rowIndex)
                                )

                                if (!player || !opponent) {
                                    return (
                                        <TableCell
                                            key={colIndex}
                                            className="bg-neutral-soft p-1 sm:p-2 border-r border-b border-grid-line group-last:border-b-0"
                                        >
                                            <div className="invisible text-[10px]">
                                                <div>-</div>
                                                <div className="pb-1 mb-1">-</div>
                                                <div>-</div>
                                            </div>
                                        </TableCell>
                                    )
                                }

                                if (rowIndex === colIndex) {
                                    return (
                                        <TableCell
                                            key={colIndex}
                                            className="bg-neutral-soft [background-image:repeating-linear-gradient(135deg,transparent_0_5px,rgb(0_0_0/0.05)_5px_6px)] p-1 sm:p-2 border-r border-b border-grid-line group-last:border-b-0"
                                        >
                                            <div className="invisible text-[10px]">
                                                <div>-</div>
                                                <div className="pb-1 mb-1">-</div>
                                                <div>-</div>
                                            </div>
                                        </TableCell>
                                    )
                                }

                                const match = findMatch(player.id, opponent.id)
                                const isWinner = match?.winner_id ? isRowPlayerWinner(match, player.id) : false
                                const isAbsence = !!match?.score?.includes("ABS")
                                const isRowPlayerAbsent = isAbsence && !isWinner
                                /*
                                 * L'heure est passee et personne n'a saisi le
                                 * score. Meme fond ambre qu'un forfait : pour
                                 * qui lit le tableau, le message est le meme,
                                 * il s'est passe quelque chose ici. Mais aucun
                                 * point n'est en jeu, `calculateGroupStandings`
                                 * ignore les matchs sans vainqueur.
                                 */
                                const nonJoue = !!match && isMatchUnplayed(match)

                                const selectable = !!onSelectMatch && !!match
                                const openMatch = () => {
                                    if (match && onSelectMatch) onSelectMatch(match, player, opponent)
                                }

                                return (
                                    <TableCell
                                        key={colIndex}
                                        className={`text-center text-xs p-1 sm:p-2 transition-colors cursor-pointer border-r border-b border-grid-line group-last:border-b-0
                                                ${isHovered ? 'bg-muted' : ''}
                                            `}
                                        onMouseEnter={() => setHoveredMatch({row: rowIndex, col: colIndex})}
                                        onMouseLeave={() => setHoveredMatch(null)}
                                        onClick={selectable ? openMatch : undefined}
                                        onKeyDown={selectable ? (e) => {
                                            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMatch() }
                                        } : undefined}
                                        role={selectable ? "button" : undefined}
                                        tabIndex={selectable ? 0 : undefined}
                                        aria-label={selectable
                                            ? `Saisir le score : ${player.first_name} ${player.last_name} contre ${opponent.first_name} ${opponent.last_name}`
                                            : undefined}
                                    >
                                        {(() => {
                                            if (!match) return (
                                                <div className="flex flex-col items-center gap-0.5 text-muted-foreground text-[10px]">
                                                    <div>-</div>
                                                    <div>--:--</div>
                                                </div>
                                            )
                                            const rowAbsent = !match.score && !!playerAbsences?.get(player.id)?.includes(match.match_date)
                                            const oppAbsent = !match.score && !!playerAbsences?.get(opponent.id)?.includes(match.match_date)
                                            if (rowAbsent || oppAbsent) return (
                                                <Pastille ton="nonJoue">{rowAbsent ? "Abs" : "-"}</Pastille>
                                            )
                                            if (nonJoue) return (
                                                <Pastille ton="nonJoue">-</Pastille>
                                            )
                                            if (match.score) return displayMode === "points" ? (
                                                (() => {
                                                    const pts = getPointsForScore(match.score!, rules.score_points)
                                                    if (!pts) return <div className="text-muted-foreground">-</div>
                                                    const playerPts = isWinner ? pts.winnerPts : pts.loserPts
                                                    return <Pastille ton={isAbsence ? "absence" : isWinner ? "gagne" : "perdu"}>{playerPts}</Pastille>
                                                })()
                                            ) : (
                                                <Pastille ton={isAbsence ? "absence" : isWinner ? "gagne" : "perdu"}>
                                                    {isRowPlayerAbsent ? "Abs" : isAbsence ? "-" : orientedScore(match, player.id)}
                                                </Pastille>
                                            )
                                            return (
                                                <div className="flex flex-col items-center gap-0.5">
                                                    <div className="text-muted-foreground text-[10px]">
                                                        <span className="sm:hidden">{formatDateShort(match.match_date)}</span>
                                                        <span className="hidden sm:inline">{formatDate(match.match_date)}</span>
                                                    </div>
                                                    <div className="font-bold text-[10px]">{formatTime(match.match_time)}</div>
                                                </div>
                                            )
                                        })()}
                                    </TableCell>
                                )
                            })}

                            {/* Cellule Total — points calculés */}
                            <TableCell className={`text-center font-bold border-b border-grid-line group-last:border-b-0 ${
                                player ? 'bg-success-soft text-success-soft-foreground' : 'bg-neutral-soft'
                            }`}>
                                {player ? (pointsMap.get(player.id) ?? 0) : ""}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
