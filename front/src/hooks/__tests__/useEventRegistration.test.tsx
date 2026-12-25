import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

/** Une table `event_players` en memoire, qui applique les filtres recus. */
type Ligne = { event_id: string; profile_id: string; round_id: string | null }
const { base, supabase } = vi.hoisted(() => {
    const base = { lignes: [] as Ligne[], erreur: null as { message: string } | null }
    const supabase = {
        from: () => {
            let geste: 'lire' | 'effacer' | 'ajouter' = 'lire'
            let nouvelle: Ligne | null = null
            const filtres: ((l: Ligne) => boolean)[] = []
            const qb = {
                select: () => qb,
                delete: () => { geste = 'effacer'; return qb },
                insert: (l: Omit<Ligne, 'round_id'> & { round_id?: string }) => { geste = 'ajouter'; nouvelle = { round_id: null, ...l }; return qb },
                eq: (c: keyof Ligne, v: string) => { filtres.push(l => l[c] === v); return qb },
                is: (c: keyof Ligne, v: null) => { filtres.push(l => l[c] === v); return qb },
                then: (ok: (r: unknown) => unknown) => {
                    if (base.erreur) return Promise.resolve({ data: null, error: base.erreur }).then(ok)
                    const garde = (l: Ligne) => filtres.every(f => f(l))
                    if (geste === 'effacer') base.lignes = base.lignes.filter(l => !garde(l))
                    if (geste === 'ajouter' && nouvelle) base.lignes.push(nouvelle)
                    return Promise.resolve({ data: geste === 'lire' ? base.lignes.filter(garde) : null, error: null }).then(ok)
                },
            }
            return qb
        },
    }
    return { base, supabase }
})
vi.mock('@/lib/supabaseClient', () => ({ supabase }))

import { useEventRegistration } from '../useEventRegistration'

const a = (round_id: string | null): Ligne => ({ event_id: 'e1', profile_id: 'moi', round_id })

async function monter(serie: string | undefined = 's4') {
    const rendu = renderHook(() => useEventRegistration('e1', serie, 'moi'))
    await waitFor(() => expect(rendu.result.current.loading).toBe(false))
    return rendu.result
}

describe('useEventRegistration', () => {
    beforeEach(() => { base.lignes = []; base.erreur = null })

    /*
     * On s'inscrit a l'evenement, regle de Tim du 25 decembre : c'est la ligne
     * sans serie. Le hook cherchait une ligne unique toutes series confondues,
     * que la base refusait des la deuxieme.
     */
    it('dit inscrit celui qui l est a l evenement, quelles que soient ses series', async () => {
        base.lignes = [a(null), a('s3'), a('s4')]
        const r = await monter()
        expect(r.current.isRegistered).toBe(true)
        expect(r.current.joueLaSerie).toBe(true)
    })

    it('reconnait un joueur parti qui finit sa serie', async () => {
        base.lignes = [a('s3'), a('s4')]
        const r = await monter()
        expect(r.current.isRegistered).toBe(false)
        expect(r.current.joueLaSerie).toBe(true)
    })

    it('reconnait un inscrit arrive apres le debut de la serie', async () => {
        base.lignes = [a(null), a('s3')]
        const r = await monter()
        expect(r.current.isRegistered).toBe(true)
        expect(r.current.joueLaSerie).toBe(false)
    })

    it('ne lit que les lignes du joueur', async () => {
        base.lignes = [{ ...a(null), profile_id: 'autre' }]
        expect((await monter()).current.isRegistered).toBe(false)
    })

    // Il effacait toutes ses series : l'historique, et les paiements impayes avec.
    it('quitte l evenement sans toucher a aucune serie', async () => {
        base.lignes = [a('s3'), a('s4'), a(null), { ...a(null), profile_id: 'autre' }]
        const r = await monter()
        await act(async () => { expect(await r.current.unregister()).toBe(true) })
        expect(base.lignes).toEqual([a('s3'), a('s4'), { ...a(null), profile_id: 'autre' }])
        expect(r.current.isRegistered).toBe(false)
        expect(r.current.joueLaSerie).toBe(true)
    })

    it('inscrit a l evenement', async () => {
        const r = await monter()
        await act(async () => { expect(await r.current.register()).toBe(true) })
        expect(base.lignes).toEqual([a(null)])
        expect(r.current.isRegistered).toBe(true)
    })

    it('rend faux quand la base refuse, sans changer l etat affiche', async () => {
        base.lignes = [a(null)]
        const r = await monter()
        base.erreur = { message: 'refus' }
        await act(async () => { expect(await r.current.unregister()).toBe(false) })
        expect(r.current.isRegistered).toBe(true)
        expect(r.current.loading).toBe(false)
    })

    it('ne reste pas en chargement sans evenement', () => {
        const { result } = renderHook(() => useEventRegistration(undefined, undefined, 'moi'))
        expect(result.current.loading).toBe(false)
    })
})
