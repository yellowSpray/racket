import { describe, it, expect } from "vitest"
import { resolveRegisteredIds, type RegistrationSources } from "../roundRegistrations"

function sources(overrides: Partial<RegistrationSources> = {}): RegistrationSources {
    return {
        roundRegistrations: [],
        ownGroupMembers: [],
        eventRegistrations: [],
        ...overrides,
    }
}

describe("resolveRegisteredIds", () => {
    it("prefere les inscriptions rattachees a la serie", () => {
        // C'est la seule source que l'admin a explicitement composee.
        const result = resolveRegisteredIds(sources({
            roundRegistrations: ["a", "b"],
            ownGroupMembers: ["c"],
            eventRegistrations: ["e"],
        }))
        expect([...result.ids]).toEqual(["a", "b"])
        expect(result.source).toBe("round")
    })

    it("retombe sur les tableaux de la serie", () => {
        // Serie composee avant la migration : aucune ligne rattachee, mais les
        // tableaux disent exactement qui joue.
        const result = resolveRegisteredIds(sources({
            ownGroupMembers: ["c", "d"],
            eventRegistrations: ["y"],
        }))
        expect([...result.ids]).toEqual(["c", "d"])
        expect(result.source).toBe("groups")
    })

    /*
     * On s'inscrit a l'evenement, regle de Tim du 25 decembre. Une nouvelle
     * serie reprenait les joueurs des tableaux de la precedente : un inscrit
     * n'arrivait jamais, et un joueur parti revenait.
     */
    it("remplit une serie neuve avec les inscrits de l'evenement", () => {
        const result = resolveRegisteredIds(sources({ eventRegistrations: ["y", "z"] }))
        expect([...result.ids]).toEqual(["y", "z"])
        expect(result.source).toBe("event")
        expect(result.needsMaterialization).toBe(true)
    })

    it("dedoublonne", () => {
        const result = resolveRegisteredIds(sources({
            roundRegistrations: ["a", "a", "b"],
        }))
        expect([...result.ids]).toEqual(["a", "b"])
    })

    it("signale qu'une materialisation est necessaire hors source serie", () => {
        // Tant que la source n'est pas la serie elle-meme, l'ensemble affiche
        // n'existe nulle part en base : le retirer d'un joueur ne supprimerait
        // rien et il reviendrait au rechargement.
        expect(resolveRegisteredIds(sources({ roundRegistrations: ["a"] })).needsMaterialization).toBe(false)
        expect(resolveRegisteredIds(sources({ ownGroupMembers: ["a"] })).needsMaterialization).toBe(true)
    })

    it("ne demande pas de materialisation pour un ensemble vide", () => {
        // Rien a ecrire, et surtout pas de quoi masquer une future inscription.
        expect(resolveRegisteredIds(sources()).needsMaterialization).toBe(false)
    })
})
