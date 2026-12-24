import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { MultiDateCalendar } from "@/components/ui/multi-date-calendar"
import { UserAccountIcon, Mail01Icon, SmartPhone01Icon, Calendar03Icon, Notification03Icon, PencilEdit01Icon, Location01Icon, FloppyDiskIcon } from "hugeicons-react"
import { useClubs } from "@/hooks/useClub"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { TUILE, TUILE_RETRAIT } from "@/components/admin/dashboard/tuile"
import { supabase } from "@/lib/supabaseClient"
import { saveProfileChanges } from "@/lib/saveProfileChanges"
import { DIALOGUE } from "@/lib/dialogue"
import { validateFormData } from "@/lib/validation"
import { resetPasswordSchema } from "@/lib/schemas"
import { ChampMotDePasse } from "@/components/shared/ChampMotDePasse"
import { toast } from "sonner"
import { useCallback, useEffect, useMemo, useState } from "react"

const roleLabels: Record<string, string> = {
    user: "Joueur",
    admin: "Administrateur",
    superadmin: "Super Admin",
}

const NOTIFICATION_ITEMS = [
    { key: "results",   label: "Résultats de match",  description: "Email à la confirmation d'un score" },
    { key: "reminder",  label: "Rappel de match",      description: "Rappel avant votre prochain match" },
    { key: "news",      label: "Actualités du club",   description: "Annonces et informations du club" },
]

interface EditForm {
    first_name: string
    last_name: string
    email: string
    phone: string
    address: string
    newPassword: string
    confirmPassword: string
}

/*
 * Le calendrier remplit sa carte jusqu'a 480 px : plus large, les jours
 * s'eloignent les uns des autres et la semaine ne se lit plus d'un trait. Sous
 * 34rem de carte il perd son cadre et resserre ses ecarts, pour des jours de
 * 40 px de haut sous le doigt.
 */
const CALENDRIER =
    "w-full max-w-[480px] border-0 p-0 [&_.grid]:gap-1 [&_[data-slot=calendar-grid]]:gap-1 [&_[data-slot=calendar-grid]_button]:h-10 " +
    "@min-[34rem]/dispos:border @min-[34rem]/dispos:p-4"

function Coordonnee({ icone: Icone, children }: { icone: typeof Mail01Icon; children: React.ReactNode }) {
    return (
        <div className="flex items-start gap-2 text-sm">
            <Icone size={14} className="mt-[3px] shrink-0 text-muted-foreground" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
        </div>
    )
}

/** 16 px sur telephone : en dessous, iOS zoome sur la page des qu'on y touche. */
function Horaire({ libelle, valeur, edition, onChange }: { libelle: string; valeur: string; edition: boolean; onChange: (v: string) => void }) {
    return (
        <label className="flex min-w-0 flex-col gap-0.5 rounded-md border bg-background px-3 py-2">
            <span className="text-xs text-muted-foreground">{libelle}</span>
            {edition
                ? <input type="time" value={valeur} onChange={e => onChange(e.target.value)} className="h-6 w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
                : <span className="flex h-6 items-center text-base sm:text-sm">{valeur || "-- : --"}</span>
            }
        </label>
    )
}

export function ProfilePage() {
    const { profile, refreshProfile } = useAuth()
    const { clubs } = useClubs()

    const [sports, setSports] = useState<string[]>([])
    const [arrival, setArrival] = useState("")
    const [departure, setDeparture] = useState("")
    const [absences, setAbsences] = useState<string[]>([])
    const [isEditingAvailability, setIsEditingAvailability] = useState(false)
    const [savingAvailability, setSavingAvailability] = useState(false)

    const [editOpen, setEditOpen] = useState(false)
    const [editForm, setEditForm] = useState<EditForm>({ first_name: "", last_name: "", email: "", phone: "", address: "", newPassword: "", confirmPassword: "" })
    const [savingProfile, setSavingProfile] = useState(false)
    const [editError, setEditError] = useState<string | null>(null)
    const [availabilityError, setAvailabilityError] = useState<string | null>(null)

    const club = useMemo(() => {
        if (!profile?.club_id || !clubs.length) return null
        return clubs.find(c => c.id === profile.club_id) ?? null
    }, [clubs, profile?.club_id])

    const fetchSports = useCallback(async () => {
        if (!profile?.id) return
        const { data } = await supabase
            .from("profile_sports")
            .select("sports(sport_name)")
            .eq("profile_id", profile.id)
        if (data) {
            setSports((data as unknown as { sports: { sport_name: string } }[]).map(d => d.sports.sport_name))
        }
    }, [profile?.id])

    const fetchAvailability = useCallback(async () => {
        if (!profile?.id) return
        setAvailabilityError(null)

        const { data: schedRows, error: schedError } = await supabase
            .from("schedule")
            .select("arrival, departure")
            .eq("profile_id", profile.id)
            .limit(1)

        if (schedError) {
            setAvailabilityError(`Erreur horaires : ${schedError.message}`)
        } else {
            const sched = schedRows?.[0]
            setArrival(sched?.arrival ? new Date(sched.arrival).toISOString().slice(11, 16) : "")
            setDeparture(sched?.departure ? new Date(sched.departure).toISOString().slice(11, 16) : "")
        }

        const { data: absData, error: absError } = await supabase
            .from("absences")
            .select("absent_date")
            .eq("profile_id", profile.id)

        if (absError) {
            setAvailabilityError(`Erreur absences : ${absError.message}`)
        } else if (absData) {
            setAbsences(absData.map((d: { absent_date: string }) => d.absent_date))
        }
    }, [profile?.id])

    const saveAvailability = async () => {
        if (!profile?.id) return
        setSavingAvailability(true)
        setAvailabilityError(null)
        try {
            // Sauvegarde schedule (par profile uniquement, sans event)
            const { error: schedDelError } = await supabase.from("schedule").delete().eq("profile_id", profile.id)
            if (schedDelError) { setAvailabilityError(`Erreur suppression horaires : ${schedDelError.message}`); return }

            if (arrival || departure) {
                const { error: schedInsError } = await supabase.from("schedule").insert({
                    profile_id: profile.id,
                    arrival: arrival ? `1970-01-01T${arrival}:00Z` : null,
                    departure: departure ? `1970-01-01T${departure}:00Z` : null,
                })
                if (schedInsError) { setAvailabilityError(`Erreur sauvegarde horaires : ${schedInsError.message}`); return }
            }

            // Sauvegarde absences
            const { error: absDelError } = await supabase.from("absences").delete().eq("profile_id", profile.id)
            if (absDelError) { setAvailabilityError(`Erreur suppression absences : ${absDelError.message}`); return }

            if (absences.length > 0) {
                const { error: absInsError } = await supabase.from("absences").insert(
                    absences.map(date => ({ profile_id: profile.id, absent_date: date }))
                )
                if (absInsError) { setAvailabilityError(`Erreur sauvegarde absences : ${absInsError.message}`); return }
            }

            setIsEditingAvailability(false)
        } finally {
            setSavingAvailability(false)
        }
    }

    const openEdit = () => {
        setEditError(null)
        setEditForm({
            first_name: profile?.first_name ?? "",
            last_name: profile?.last_name ?? "",
            email: profile?.email ?? "",
            phone: profile?.phone ?? "",
            address: profile?.address ?? "",
            newPassword: "",
            confirmPassword: "",
        })
        setEditOpen(true)
    }

    const saveProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!profile?.id) return

        /*
         * Un seul des deux champs rempli compte comme une demande. La seule
         * confirmation remplie passait en silence : la fenetre se fermait et
         * l'ancien mot de passe restait.
         */
        const { newPassword, confirmPassword } = editForm
        if (!newPassword && confirmPassword) {
            setEditError("Remplissez aussi le champ « Nouveau mot de passe ».")
            return
        }
        if (newPassword) {
            const { success, fieldErrors } = validateFormData(resetPasswordSchema, { password: newPassword, confirmPassword })
            if (!success) {
                setEditError(fieldErrors.password?.[0] ?? fieldErrors.confirmPassword?.[0] ?? "Mot de passe invalide")
                return
            }
        }
        setEditError(null)
        setSavingProfile(true)
        try {
            const { ok, error, emailConfirmationSent } = await saveProfileChanges(
                profile.id,
                {
                    first_name: editForm.first_name,
                    last_name: editForm.last_name,
                    email: editForm.email,
                    phone: editForm.phone,
                    address: editForm.address,
                },
                newPassword || undefined,
            )

            // L'echec restait invisible : la boite se fermait et l'ancien
            // profil se rechargeait. Elle reste ouverte, avec le motif.
            if (!ok) {
                setEditError(error ?? "L'enregistrement a échoué.")
                return
            }

            /*
             * Supabase ne bascule pas l'adresse de connexion tout de suite :
             * il envoie un lien de confirmation, et rien ne change avant le
             * clic. Le taire laisserait l'utilisateur croire qu'il peut deja
             * se connecter avec la nouvelle.
             */
            if (emailConfirmationSent) {
                toast.success("Vérifiez votre boîte mail", {
                    description: `Un lien de confirmation a été envoyé à ${editForm.email.trim()}. Votre adresse de connexion changera quand vous l'aurez ouvert. D'ici là, connectez-vous avec l'ancienne.`,
                    duration: 10000,
                })
            }

            // La fenetre se fermait sans un mot : on ne savait pas s'il avait change.
            if (newPassword) {
                toast.success("Mot de passe modifié", {
                    description: "Utilisez-le à votre prochaine connexion, sur tous vos appareils.",
                })
            }

            await refreshProfile()
            setEditOpen(false)
        } finally {
            setSavingProfile(false)
        }
    }

    useEffect(() => { fetchSports() }, [fetchSports])
    useEffect(() => { fetchAvailability() }, [fetchAvailability])

    const titre = useHeaderSlot(<h3 className="text-lg font-semibold">Mon profil</h3>)

    if (!profile) return null

    const initiales = `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase()

    return (
        <>
            {titre}
            {/*
              * DES DALLES QUI S'EMPILENT, puis se rangent quand la colonne le
              * permet. La grille de 12 colonnes et 16 rangees valait a toutes
              * les tailles : a 375 px la carte des informations faisait 100 px
              * et la voisine recouvrait son crayon.
              *
              *   colonne < 56rem   une colonne : qui je suis, quand je joue,
              *                     ce que je recois
              *   >= 56rem          320 px pour les informations, le reste a
              *                     droite
              *   >= 80rem          trois colonnes 340 | 1fr | 340, le seuil et
              *                     les cotes de l'accueil joueur
              *
              * Container query et non `lg:` : la page sert aux deux espaces, et
              * la largeur qui compte est celle de la colonne de contenu.
              */}
            <div className="@container/profil min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:none] sm:pb-0 sm:[scrollbar-width:auto]">
                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-[56rem]/profil:grid-cols-[320px_minmax(0,1fr)] @min-[80rem]/profil:grid-cols-[340px_minmax(0,1fr)_340px]">

                    {/* Informations personnelles */}
                    <Card className={`${TUILE} @container/identite gap-4 @min-[56rem]/profil:row-span-2 @min-[80rem]/profil:row-span-1`}>
                        <CardHeader className={TUILE_RETRAIT}>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <UserAccountIcon size={16} className="text-foreground" />
                                Informations personnelles
                                <Button variant="icon" size="icon" className="ml-auto" onClick={openEdit} aria-label="Modifier mes informations">
                                    <PencilEdit01Icon size={15} strokeWidth={2} />
                                </Button>
                            </CardTitle>
                        </CardHeader>
                        {/*
                          * Le portrait a cote du nom tant que la carte est large
                          * ou l'ecran petit : centre au-dessus, il poussait les
                          * coordonnees sous la ligne de flottaison. Il ne se
                          * centre que dans la colonne etroite du bureau.
                          */}
                        <CardContent className={`${TUILE_RETRAIT} flex flex-col gap-4 @min-[36rem]/identite:flex-row @min-[36rem]/identite:items-center @min-[36rem]/identite:gap-8`}>
                            <div className="flex min-w-0 items-center gap-4 @min-[56rem]/profil:flex-col @min-[56rem]/profil:text-center">
                                <Avatar className="size-16 @min-[56rem]/profil:size-20">
                                    <AvatarImage src={profile.avatar_url || undefined} alt="" />
                                    <AvatarFallback className="bg-primary/30 text-xl font-semibold">
                                        {initiales}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                    <p className="text-base font-bold break-words">
                                        {profile.first_name} {profile.last_name}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5 @min-[56rem]/profil:justify-center">
                                        <Badge variant="member">
                                            {roleLabels[profile.role] ?? profile.role}
                                        </Badge>
                                        {club && (
                                            <Badge variant="default">{club.club_name}</Badge>
                                        )}
                                        {sports.map(sport => (
                                            <Badge key={sport} variant="visitor">{sport}</Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="min-w-0 space-y-2.5 border-t pt-4 @min-[36rem]/identite:border-t-0 @min-[36rem]/identite:border-l @min-[36rem]/identite:pt-0 @min-[36rem]/identite:pl-8">
                                <Coordonnee icone={Mail01Icon}>{profile.email}</Coordonnee>
                                {profile.phone && <Coordonnee icone={SmartPhone01Icon}>{profile.phone}</Coordonnee>}
                                {profile.address && <Coordonnee icone={Location01Icon}>{profile.address}</Coordonnee>}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Disponibilités */}
                    <Card className={`${TUILE} @container/dispos gap-4`}>
                        <CardHeader className={TUILE_RETRAIT}>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <Calendar03Icon size={16} className="text-foreground" />
                                Disponibilités
                                <Button
                                    variant="icon"
                                    size="icon"
                                    className="ml-auto"
                                    onClick={isEditingAvailability ? saveAvailability : () => setIsEditingAvailability(true)}
                                    disabled={savingAvailability}
                                    aria-label={isEditingAvailability ? "Enregistrer mes disponibilités" : "Modifier mes disponibilités"}
                                >
                                    {isEditingAvailability
                                        ? <FloppyDiskIcon size={15} strokeWidth={2} />
                                        : <PencilEdit01Icon size={15} strokeWidth={2} />
                                    }
                                </Button>
                            </CardTitle>
                        </CardHeader>
                        {/*
                          * Les horaires au-dessus du calendrier, puis a sa gauche
                          * a partir de 34rem de carte : 200 px pour eux, et des
                          * jours d'au moins 40 px.
                          */}
                        <CardContent className={`${TUILE_RETRAIT} grid grid-cols-[minmax(0,1fr)] gap-5 @min-[34rem]/dispos:grid-cols-[200px_minmax(0,1fr)] @min-[34rem]/dispos:gap-8`}>
                            <div className="flex flex-col gap-2">
                                <p className="text-xs text-muted-foreground">Horaires habituels</p>
                                <div className="grid grid-cols-2 gap-2 @min-[34rem]/dispos:grid-cols-1">
                                    <Horaire libelle="Arrivée" valeur={arrival} edition={isEditingAvailability} onChange={setArrival} />
                                    <Horaire libelle="Départ" valeur={departure} edition={isEditingAvailability} onChange={setDeparture} />
                                </div>
                            </div>

                            <div className="flex min-w-0 flex-col gap-2">
                                <p className="text-xs text-muted-foreground">Calendrier d'absences</p>
                                <MultiDateCalendar
                                    selectedDates={absences}
                                    onChange={setAbsences}
                                    disabled={!isEditingAvailability}
                                    className={CALENDRIER}
                                />
                            </div>

                            {availabilityError && (
                                <p className="col-span-full text-sm text-red-500">{availabilityError}</p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Notifications */}
                    <Card className={`${TUILE} gap-4`}>
                        <CardHeader className={TUILE_RETRAIT}>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <Notification03Icon size={16} className="text-foreground" />
                                Notifications
                            </CardTitle>
                        </CardHeader>
                        <CardContent className={`${TUILE_RETRAIT} flex flex-col gap-4`}>
                            {NOTIFICATION_ITEMS.map(({ key, label, description }) => (
                                <div key={key} className="flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">{label}</p>
                                        <p className="text-xs text-muted-foreground">{description}</p>
                                    </div>
                                    <Switch disabled aria-label={label} />
                                </div>
                            ))}
                            <p className="text-xs text-muted-foreground">
                                Prochainement disponible
                            </p>
                        </CardContent>
                    </Card>

                </div>
            </div>

            {/* Dialog édition du profil */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className={`${DIALOGUE} max-w-md`}>
                    <DialogHeader>
                        <DialogTitle>Modifier le profil</DialogTitle>
                    </DialogHeader>

                    {/* Un vrai formulaire : sans lui, le navigateur ne propose pas
                        d'enregistrer le nouveau mot de passe. `contents` laisse la
                        grille du dialogue placer ses deux blocs. */}
                    <form onSubmit={saveProfile} noValidate className="contents">
                        <div className="flex flex-col gap-4 py-2">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="first_name">Prénom</Label>
                                    <Input id="first_name" value={editForm.first_name} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="last_name">Nom</Label>
                                    <Input id="last_name" value={editForm.last_name} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                                </div>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="email">Email</Label>
                                <Input id="email" type="email" autoComplete="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="phone">Téléphone</Label>
                                <Input id="phone" type="tel" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="address">Adresse</Label>
                                <Input id="address" value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
                            </div>

                            <div className="border-t pt-4 flex flex-col gap-3">
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Changer le mot de passe</p>
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                                    <ChampMotDePasse id="newPassword" autoComplete="new-password" value={editForm.newPassword} onChange={e => setEditForm(f => ({ ...f, newPassword: e.target.value }))} placeholder="Laisser vide pour ne pas changer" />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="confirmPassword">Confirmer</Label>
                                    <ChampMotDePasse id="confirmPassword" autoComplete="new-password" value={editForm.confirmPassword} onChange={e => setEditForm(f => ({ ...f, confirmPassword: e.target.value }))} />
                                </div>
                            </div>

                            {editError && (
                                <p className="text-sm text-red-500">{editError}</p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" size="lg" onClick={() => setEditOpen(false)} disabled={savingProfile}>
                                Annuler
                            </Button>
                            <Button type="submit" size="lg" disabled={savingProfile}>
                                {savingProfile ? "Enregistrement..." : "Enregistrer"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    )
}
