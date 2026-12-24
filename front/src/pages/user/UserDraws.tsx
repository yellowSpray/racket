import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"
import { useEffect, useMemo } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useEvent } from "@/contexts/EventContext"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { useGroups } from "@/hooks/useGroups"
import { useMatches } from "@/hooks/useMatches"
import { useEffectiveRules } from "@/hooks/useEffectiveRules"
import { DrawTable } from "@/components/admin/draws/DrawTable"
import { TitreDeSerie } from "@/components/shared/TitreDeSerie"
import { ScrollArea } from "@/components/ui/scroll-area"
import { BARRE_MASQUEE_TELEPHONE, BLOC_DEFILANT } from "@/lib/scrollArea"
import { CONTENEUR_DES_TABLEAUX, GRILLE_DES_TABLEAUX } from "@/lib/grilleDesTableaux"

/**
 * Les tableaux, cote joueur.
 *
 * L'EVENEMENT ET LA SERIE VIENNENT DU FIL D'ARIANE, comme cote admin. La page
 * portait son propre selecteur d'evenement sur la ligne du titre, qui
 * choisissait seul la serie active de l'evenement : changer de serie dans le
 * fil ne changeait rien aux tableaux. Retire le 17 decembre, a la demande de
 * Tim, et la page lit desormais `currentEvent` et `currentRound`.
 *
 * Le titre dit l'evenement et la serie, `TitreDeSerie`, comme cote admin. Il
 * disait le nom du club, que le premier segment du fil affiche deja : la page
 * n'interroge donc plus la configuration du club.
 */
export function UserDraws() {
    const { profile } = useAuth()
    const { currentEvent, currentRound, events } = useEvent()
    const { groups, fetchGroupsByRound, loading: groupsLoading } = useGroups()
    const { matches, fetchMatchesByRound, loading: matchesLoading } = useMatches()

    // Le bareme suit l'evenement affiche, et retombe sur le club a defaut.
    const { scoring } = useEffectiveRules(currentEvent?.id ?? null, profile?.club_id ?? null)

    useEffect(() => {
        if (currentRound?.id) {
            fetchGroupsByRound(currentRound.id)
            fetchMatchesByRound(currentRound.id)
        }
    }, [currentRound?.id, fetchGroupsByRound, fetchMatchesByRound])

    // L'evenement et la serie du fil d'Ariane, comme cote admin.
    const titre = useHeaderSlot(<TitreDeSerie />)

    const matchesByGroup = useMemo(() => {
        const map = new Map<string, typeof matches>()
        for (const group of groups) {
            map.set(group.id, matches.filter(m => m.group_id === group.id))
        }
        return map
    }, [groups, matches])

    if (events.length === 0 && !currentEvent) {
        return (
            <div className="flex items-center justify-center h-full text-gray-500">
                Aucun événement en cours
            </div>
        )
    }

    const loading = groupsLoading || matchesLoading

    if (loading) {
        return (
            <div className="flex flex-col h-full min-h-0">
                {titre}
                <ZoneDeChargement />
            </div>
        )
    }

    if (groups.length === 0) {
        return (
            <div className="flex flex-col h-full min-h-0">
                {titre}
                <p className="text-gray-500">
                    {currentRound ? "Aucun groupe pour cette série" : "Aucune série sélectionnée"}
                </p>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full min-h-0">
            {titre}
            {/*
              * Le `!block` : ScrollArea enveloppe ses enfants dans un div en
              * `display: table`, qui se dimensionne sur son contenu. La grille
              * cesse alors d'etre bornee par la colonne et le tableau sort de
              * l'ecran sur un telephone. Meme correctif que `AdminDraws`.
              */}
            {/*
              * La grille de l'admin, voir `lib/grilleDesTableaux`, et la barre
              * de defilement masquee sur telephone : on y defile au doigt, et
              * la barre avec sa reserve prenait 12 px aux tableaux.
              */}
            <ScrollArea
                className={`flex-1 min-h-0 ${BLOC_DEFILANT} ${BARRE_MASQUEE_TELEPHONE}`}
                type="auto"
            >
                <div className={CONTENEUR_DES_TABLEAUX}>
                    <div className={GRILLE_DES_TABLEAUX}>
                        {groups.map(group => (
                            <DrawTable
                                key={group.id}
                                group={group}
                                matches={matchesByGroup.get(group.id) || []}
                                scoringRules={scoring}
                                afficherTelephone
                                telephoneEnLien
                            />
                        ))}
                    </div>
                </div>
            </ScrollArea>
        </div>
    )
}
