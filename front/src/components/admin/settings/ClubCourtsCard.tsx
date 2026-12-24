import { useState } from "react"
import { cn } from "@/lib/utils"
import { validateFormData } from "@/lib/validation"
import { courtSchema } from "@/lib/schemas/court.schema"
import { useErrorHandler } from "@/hooks/useErrorHandler"
import { ValidationError } from "@/lib/errors"
import type { ClubCourt } from "@/types/settings"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { PlusSignIcon, Delete02Icon, VolleyballIcon } from "hugeicons-react"
import { ZoneDeChargement } from "@/components/shared/ZoneDeChargement"

interface ClubCourtsCardProps {
    courts: ClubCourt[]
    loading: boolean
    error: string | null
    defaultNumberOfCourts: number
    defaultStartTime: string
    defaultEndTime: string
    onAdd: (data: { court_name: string; available_from: string; available_to: string }) => Promise<boolean>
    onUpdate: (courtId: string, data: Partial<{ court_name: string; available_from: string; available_to: string }>) => Promise<boolean>
    onRemove: (courtId: string) => Promise<boolean>
    onInit: (numberOfCourts: number, availableFrom: string, availableTo: string) => Promise<boolean>
    className?: string
}

export function ClubCourtsCard({
    courts,
    loading,
    error,
    defaultNumberOfCourts,
    defaultStartTime,
    defaultEndTime,
    onAdd,
    onUpdate,
    onRemove,
    onInit,
    className,
}: ClubCourtsCardProps) {

    const [showAddForm, setShowAddForm] = useState(false)
    const [courtName, setCourtName] = useState("")
    const [availableFrom, setAvailableFrom] = useState(defaultStartTime)
    const [availableTo, setAvailableTo] = useState(defaultEndTime)
    const { handleError, clearError, getFieldError } = useErrorHandler()
    const [saving, setSaving] = useState(false)

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault()
        clearError()

        const data = { court_name: courtName, available_from: availableFrom, available_to: availableTo }
        const result = validateFormData(courtSchema, data)
        if (!result.success) {
            handleError(new ValidationError("Erreurs de validation", result.fieldErrors))
            return
        }

        setSaving(true)
        const success = await onAdd(result.data)
        setSaving(false)

        if (success) {
            setCourtName("")
            setShowAddForm(false)
        }
    }

    const handleTimeUpdate = async (courtId: string, field: 'available_from' | 'available_to', value: string) => {
        await onUpdate(courtId, { [field]: value })
    }

    const handleNameUpdate = async (courtId: string, value: string) => {
        if (value.trim()) {
            await onUpdate(courtId, { court_name: value })
        }
    }

    const handleInitCourts = async () => {
        await onInit(defaultNumberOfCourts, defaultStartTime, defaultEndTime)
    }

    if (loading) return <ZoneDeChargement className={cn("min-h-64", className)} />

    return (
        <Card className={cn("@container/terrains", className)}>
            <CardHeader>
                <CardTitle className="flex flex-row items-center gap-2">
                    <VolleyballIcon size={16} className="text-foreground" />
                    Terrains du club
                </CardTitle>
                <CardDescription>
                    Définissez les terrains de votre club, ils seront copiés automatiquement à chaque nouvel événement
                </CardDescription>
            </CardHeader>
            <CardContent>
                {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

                {courts.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <VolleyballIcon className="mx-auto h-10 w-10 text-muted-foreground/60" />
                        <p className="mt-3 text-muted-foreground">Aucun terrain configuré</p>
                        <div className="flex gap-2 justify-center mt-4">
                            <Button onClick={handleInitCourts} variant="outline">
                                Initialiser {defaultNumberOfCourts} terrain{defaultNumberOfCourts > 1 ? 's' : ''}
                            </Button>
                            <Button onClick={() => setShowAddForm(true)}>
                                <PlusSignIcon className="mr-2 h-4 w-4" /> Ajouter manuellement
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/*
                          * Une liste en grille plutot qu'une table : sous 30rem
                          * de carte, chaque terrain passe sur deux lignes, le
                          * nom et la suppression puis les deux horaires, ce
                          * qu'une rangee de table ne sait pas faire. Les
                          * en-tetes ne se montrent qu'au-dessus, ou ils
                          * coiffent des colonnes ; en dessous, chaque horaire
                          * porte son libelle. Chaque champ a son nom
                          * accessible dans les deux cas.
                          */}
                        <div role="list" aria-label="Terrains du club" className="flex flex-col gap-3 pt-2">
                            <div aria-hidden className="hidden items-center gap-3 px-1 text-sm font-medium @min-[30rem]/terrains:grid @min-[30rem]/terrains:grid-cols-[minmax(8rem,1fr)_7rem_7rem_2.5rem]">
                                <span>Terrain</span>
                                <span className="text-center">Début</span>
                                <span className="text-center">Fin</span>
                                <span className="sr-only">Supprimer</span>
                            </div>
                            {courts.map((court) => (
                                <div
                                    key={court.id}
                                    role="listitem"
                                    data-terrain
                                    className="grid grid-cols-2 items-end gap-x-3 gap-y-2 @min-[30rem]/terrains:grid-cols-[minmax(8rem,1fr)_7rem_7rem_2.5rem] @min-[30rem]/terrains:items-center"
                                >
                                    {/* Le nom et la suppression partagent la premiere ligne en
                                        dessous du seuil ; au-dessus, ils redeviennent deux
                                        cellules de la grille, la suppression en bout. */}
                                    <div className="col-span-2 flex items-center gap-3 @min-[30rem]/terrains:contents">
                                        <Input
                                            defaultValue={court.court_name}
                                            aria-label={`Nom du terrain ${court.court_name}`}
                                            className="flex-1"
                                            onBlur={(e) => handleNameUpdate(court.id, e.target.value)}
                                        />
                                        <Button
                                            variant="icon"
                                            size="icon"
                                            onClick={() => onRemove(court.id)}
                                            aria-label="Supprimer le terrain"
                                            className="shrink-0 justify-self-center @min-[30rem]/terrains:order-last"
                                        >
                                            <Delete02Icon className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </div>
                                    <label className="grid gap-1">
                                        <span className="text-xs text-muted-foreground @min-[30rem]/terrains:sr-only">Début</span>
                                        <Input
                                            type="time"
                                            defaultValue={court.available_from}
                                            aria-label={`Début de ${court.court_name}`}
                                            onBlur={(e) => handleTimeUpdate(court.id, 'available_from', e.target.value)}
                                        />
                                    </label>
                                    <label className="grid gap-1">
                                        <span className="text-xs text-muted-foreground @min-[30rem]/terrains:sr-only">Fin</span>
                                        <Input
                                            type="time"
                                            defaultValue={court.available_to}
                                            aria-label={`Fin de ${court.court_name}`}
                                            onBlur={(e) => handleTimeUpdate(court.id, 'available_to', e.target.value)}
                                        />
                                    </label>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-center mt-4">
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={() => setShowAddForm(true)}
                            >
                                <PlusSignIcon className="mr-2 h-4 w-4" /> Ajouter un terrain
                            </Button>
                        </div>
                    </>
                )}

                {showAddForm && (
                    <form onSubmit={handleAdd} data-testid="add-court-form" className="mt-4 p-4 border rounded-lg space-y-4">
                        <div className="grid grid-cols-1 gap-4 @min-[30rem]/terrains:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="club_court_name">Nom</Label>
                                <Input
                                    id="club_court_name"
                                    value={courtName}
                                    onChange={(e) => setCourtName(e.target.value)}
                                    placeholder={`Terrain ${courts.length + 1}`}
                                />
                                {getFieldError('court_name') && (
                                    <p className="text-sm text-red-600">{getFieldError('court_name')}</p>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="club_court_from">Début</Label>
                                <Input
                                    id="club_court_from"
                                    type="time"
                                    value={availableFrom}
                                    onChange={(e) => setAvailableFrom(e.target.value)}
                                />
                                {getFieldError('available_from') && (
                                    <p className="text-sm text-red-600">{getFieldError('available_from')}</p>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="club_court_to">Fin</Label>
                                <Input
                                    id="club_court_to"
                                    type="time"
                                    value={availableTo}
                                    onChange={(e) => setAvailableTo(e.target.value)}
                                />
                                {getFieldError('available_to') && (
                                    <p className="text-sm text-red-600">{getFieldError('available_to')}</p>
                                )}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button type="submit" disabled={saving}>Ajouter</Button>
                            <Button type="button" variant="outline" onClick={() => { setShowAddForm(false); clearError() }}>
                                Annuler
                            </Button>
                        </div>
                    </form>
                )}
            </CardContent>
        </Card>
    )
}
