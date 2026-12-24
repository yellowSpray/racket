import { useEffect, useMemo, useRef, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useEvent } from "@/contexts/EventContext"
import { useMatches } from "@/hooks/useMatches"
import { useGroups } from "@/hooks/useGroups"
import { useMatchsDuJoueur } from "@/hooks/useMatchsDuJoueur"
import { useEffectiveRules } from "@/hooks/useEffectiveRules"
import { NextMatchCard } from "@/components/user/dashboard/NextMatchCard"
import { EvolutionCard } from "@/components/user/dashboard/EvolutionCard"
import { UserStatsCard } from "@/components/user/dashboard/UserStatsCard"
import { ScoreInputCard } from "@/components/user/dashboard/ScoreInputCard"
import { MyDrawCard } from "@/components/user/dashboard/MyDrawCard"
import { EloCard } from "@/components/user/dashboard/EloCard"
import { RecordsCard } from "@/components/user/dashboard/RecordsCard"
import type { Match } from "@/types/match"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { resultatsDuJoueur } from "@/lib/resultatsDuJoueur"
import { derniersResultats, recordsDuJoueur } from "@/lib/recordsDuJoueur"

const ECRANS = ["Ce soir", "Mon box", "Mes chiffres"] as const

/*
 * Un ecran du carrousel. Sur telephone il prend toute la largeur de la piste,
 * s'aimante a gauche et defile en hauteur ; `pb-4` laisse respirer la derniere
 * dalle au-dessus des onglets. Au-dessus de 1024 px, il redevient une colonne
 * de la grille, qui defile avec la page.
 *
 * Il defile au doigt, sans barre, a la demande de Tim le 25 decembre. Et il est
 * `relative` pour retenir les textes `sr-only`, places en absolu : ils
 * sortaient de l'ecran, allongeaient le document d'une centaine de pixels et
 * faisaient defiler la page entiere derriere les dalles.
 */
const ECRAN = "relative flex w-full shrink-0 snap-start flex-col gap-4 overflow-y-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:w-auto lg:overflow-visible lg:pb-0"

export function UserDashboard() {
    const { profile } = useAuth()
    const { currentEvent, currentRound } = useEvent()
    const { matches, fetchMatchesByRound, submitPendingScore } = useMatches()
    const { groups, fetchGroupsByRound } = useGroups()
    // Le bareme suit l'evenement affiche, et retombe sur le club a defaut.
    const { scoring } = useEffectiveRules(currentEvent?.id ?? null, profile?.club_id ?? null)

    useEffect(() => {
        if (currentRound?.id) {
            fetchMatchesByRound(currentRound.id)
            fetchGroupsByRound(currentRound.id)
        }
    }, [currentRound?.id, fetchMatchesByRound, fetchGroupsByRound])

    const myMatches = useMemo(() => {
        if (!profile?.id) return []
        return matches
            .filter(m => m.player1_id === profile.id || m.player2_id === profile.id)
            .sort((a, b) => {
                if (a.match_date !== b.match_date) return a.match_date.localeCompare(b.match_date)
                return (a.match_time || "").localeCompare(b.match_time || "")
            })
    }, [matches, profile?.id])

    const { upcoming, played } = useMemo(() => {
        const up: Match[] = []
        const pl: Match[] = []
        for (const m of myMatches) {
            if (m.winner_id) pl.push(m)
            else up.push(m)
        }
        return { upcoming: up, played: pl }
    }, [myMatches])

    const stats = useMemo(() => {
        if (!profile?.id) return { total: 0, wins: 0, losses: 0, ratio: 0 }
        let wins = 0, losses = 0
        for (const m of played) {
            if (m.score?.includes("ABS")) {
                const isAbsent = (m.score.startsWith("ABS") && m.player1_id === profile.id) ||
                    (m.score.endsWith("ABS") && m.player2_id === profile.id)
                if (isAbsent) continue
            }
            if (m.winner_id === profile.id) wins++
            else losses++
        }
        const decided = wins + losses
        return {
            total: myMatches.length,
            wins,
            losses,
            ratio: decided > 0 ? Math.round((wins / decided) * 100) : 0
        }
    }, [played, myMatches.length, profile?.id])

    const nextMatch = upcoming[0] ?? null
    const numeroDuProchain = nextMatch ? myMatches.indexOf(nextMatch) + 1 : undefined

    const resultats = useMemo(
        () => (profile?.id ? resultatsDuJoueur(myMatches, profile.id) : []),
        [myMatches, profile?.id]
    )

    // Relus quand un score de la serie affichee vient d'etre confirme.
    const { matchs: matchsPasses, loading: matchsPassesEnCours, fetchMatchs } = useMatchsDuJoueur()
    useEffect(() => { fetchMatchs(profile?.id) }, [fetchMatchs, profile?.id, played.length])

    const { derniers, records } = useMemo(() => ({
        derniers: derniersResultats(matchsPasses, profile?.id ?? "", 10),
        records: recordsDuJoueur(matchsPasses, profile?.id ?? ""),
    }), [matchsPasses, profile?.id])

    const myGroup = useMemo(() => {
        if (!profile?.id || groups.length === 0) return null
        return groups.find(g => g.players?.some(p => p.id === profile.id)) ?? null
    }, [groups, profile?.id])

    /*
     * LE CARROUSEL, sur la grammaire du dashboard admin : une piste qui glisse
     * au pouce et s'aimante ecran par ecran, des points dans la ligne du titre
     * qui disent ou l'on est et y menent. Ici on fait glisser des ecrans de
     * plusieurs dalles, pas des dalles une a une.
     */
    const piste = useRef<HTMLDivElement>(null)
    const [ecranVisible, setEcranVisible] = useState(0)

    const suivreLaPosition = () => {
        const p = piste.current
        if (!p || p.clientWidth === 0) return
        setEcranVisible(Math.round(p.scrollLeft / p.clientWidth))
    }

    const allerA = (index: number) => {
        const p = piste.current
        if (!p) return
        p.scrollTo({ left: index * p.clientWidth, behavior: "smooth" })
    }

    const titre = useHeaderSlot(
        <>
            <h3 className="text-lg font-semibold">{`Salut ${profile?.first_name ?? ""}`.trim()}</h3>
            <div data-carrousel-points className="ml-auto flex items-center gap-2 lg:hidden">
                {ECRANS.map((nom, i) => (
                    <button
                        key={nom}
                        type="button"
                        aria-label={nom}
                        aria-current={i === ecranVisible ? "true" : undefined}
                        onClick={() => allerA(i)}
                        className={`h-2 rounded-full transition-all ${i === ecranVisible ? "w-6 bg-foreground" : "w-2 bg-border"}`}
                    />
                ))}
            </div>
        </>
    )

    return (
        <>
            {titre}
            {/*
              * SUR TELEPHONE ET TABLETTE, TROIS ECRANS QUI GLISSENT. Maquette B
              * choisie par Tim le 18 decembre, sans la dalle Mon evenement :
              * Ce soir (prochain match et saisie), Mon box (classement et
              * tableau complet), Mes chiffres. Chaque ecran defile en hauteur
              * dans la piste, qui ne defile qu'en largeur.
              *
              * A PARTIR DE 1024 PX, LA PISTE DEVIENT UNE GRILLE et la page
              * defile en hauteur. Meme seuil que le dashboard admin.
              *
              *   colonne < 80rem   Ce soir | Mes chiffres, puis Mon box
              *                     sur toute la largeur
              *   colonne >= 80rem  Ce soir | Mon box | Mes chiffres
              *
              * Mon box ne va jamais dans une colonne etroite : le tableau du
              * box demande 519 px, et a cote de Ce soir il n'en avait que 345
              * a 1024, reduit aux deux tiers. Les colonnes laterales font
              * 340 px : a 280, essaye d'abord, les noms de Mes matchs se
              * cassaient au milieu du mot et la frise d'Evolution etait
              * rognee. 80rem, c'est 340 + 567 + 340 et deux gouttieres, soit
              * a partir de 1550 px d'ecran ; a 1440 la page reste en deux
              * colonnes.
              *
              * Container query pour le second seuil : la largeur qui compte
              * est celle de la colonne de contenu, pas celle de l'ecran.
              */}
            <div className="@container/accueil flex min-h-0 flex-1 flex-col">
                <div
                    ref={piste}
                    onScroll={suivreLaPosition}
                    data-carrousel
                    className="flex min-h-0 flex-1 snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:snap-none lg:grid-cols-2 lg:content-start lg:items-start lg:overflow-x-visible lg:overflow-y-auto @min-[80rem]/accueil:grid-cols-[340px_minmax(0,1fr)_340px]"
                >
                    <section aria-label="Ce soir" className={ECRAN}>
                        <NextMatchCard
                            nextMatch={nextMatch}
                            myId={profile?.id ?? ""}
                            totalMatches={myMatches.length}
                            numero={numeroDuProchain}
                            myAvatarUrl={profile?.avatar_url}
                            myName={profile ? `${profile.first_name} ${profile.last_name}` : undefined}
                        />
                        <ScoreInputCard
                            upcoming={upcoming}
                            played={played}
                            myId={profile?.id ?? ""}
                            onSubmitScore={submitPendingScore}
                        />
                    </section>

                    <section
                        aria-label="Mon box"
                        className={`${ECRAN} lg:col-span-2 lg:row-start-2 @min-[80rem]/accueil:col-span-1 @min-[80rem]/accueil:col-start-2 @min-[80rem]/accueil:row-start-1`}
                    >
                        <MyDrawCard
                            myGroup={myGroup}
                            matches={matches}
                            myId={profile?.id ?? ""}
                            scoringRules={scoring}
                        />
                    </section>

                    <section
                        aria-label="Mes chiffres"
                        className={`${ECRAN} lg:col-start-2 lg:row-start-1 @min-[80rem]/accueil:col-start-3`}
                    >
                        <UserStatsCard stats={stats} serie={currentRound?.round_number ?? null} resultats={resultats} derniers={derniers} />
                        <EloCard elo={profile?.power_ranking} />
                        <RecordsCard records={records} loading={matchsPassesEnCours} />
                        <EvolutionCard profileId={profile?.id} />
                    </section>
                </div>
            </div>
        </>
    )
}
