import { useEffect, useState } from "react";
import type { JSX } from "react"
import { playerSchema } from "@/lib/schemas"
import { validateFormData } from "@/lib/validation"
import { useErrorHandler } from "@/hooks/useErrorHandler"
import { ValidationError } from "@/lib/errors"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
    Stepper,
    StepperContent,
    StepperIndicator,
    StepperItem,
    StepperNav,
    StepperPanel,
    StepperSeparator,
    StepperTrigger,
} from "@/components/ui/stepper"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { Field, FieldLabel, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input"
import { MultiDateCalendar } from "@/components/ui/multi-date-calendar"
import { UserGroupIcon, EuroIcon, Add01Icon } from 'hugeicons-react';
import type { PlayerType, PaymentStatus } from "@/types/player";
import { paymentSeriesLabel, paymentFullLabel } from "@/lib/paymentLabels"
import { DIALOGUE } from "@/lib/dialogue"

interface EditPlayersProps {
    mode?: "edit" | "create"
    playerData?: PlayerType
    onSave?: (data: Partial<PlayerType>) => Promise<void>
    onPaymentChange?: (playerId: string, eventId: string, status: PaymentStatus) => Promise<void>
    onAbsencesChange?: (playerId: string, dates: string[]) => Promise<void>
    open?: boolean
    onOpenChange?: (open: boolean) => void
    size?: "sm" | "default" | "lg" | "icon"
    /** Habillage du bouton d'ouverture, quand l'appelant le pose sur une ligne de titre. */
    variant?: "default" | "outline"
    className?: string
}

const initialFormData: Partial<PlayerType> = {
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    arrival: "",
    departure: "",
    power_ranking: 0,
    status: [],
    unavailable: []
}

const STEPS = [1, 2, 3]

export function EditPlayers ({ mode = "edit", playerData, onSave, onPaymentChange, onAbsencesChange, open: controlledOpen, onOpenChange, size = "sm", variant = "default", className }: EditPlayersProps) {
    const [currentStep, setCurrentStep] = useState<number>(1)
    const [internalOpen, setInternalOpen] = useState(false)

    const isControlled = controlledOpen !== undefined
    const open = isControlled ? controlledOpen : internalOpen
    const setOpen = isControlled ? (v: boolean) => onOpenChange?.(v) : setInternalOpen
    const [isSubmitting, setIsSubmitting] = useState(false)
    const { handleError, clearError, getFieldError } = useErrorHandler()

    // etat controlé du formulaire
    const [formData, setFormData] = useState<Partial<PlayerType>>(initialFormData)

    // etat séparé pour les status joueur et paiement
    const [selected, setSelected] = useState<string[]>([])
    const [paymentStatus, setPaymentStatus] = useState<"paid" | "unpaid">("unpaid")
    const [localPayments, setLocalPayments] = useState<Record<string, PaymentStatus>>({})
    const [localAbsences, setLocalAbsences] = useState<string[]>([])
    const [registeredEvents, setRegisteredEvents] = useState<{ event_id: string; event_name: string }[]>([])

    const isVisitor = selected.includes("visitor")

    // reset du formulaire quand il s'ouvre
    useEffect(() => {
        if(open) {
            setIsSubmitting(false)
            if(mode === "edit" && playerData) {
                setFormData({
                    first_name: playerData.first_name,
                    last_name: playerData.last_name,
                    phone: playerData.phone,
                    email: playerData.email,
                    arrival: playerData.arrival,
                    departure: playerData.departure,
                    power_ranking: playerData.power_ranking,
                    unavailable: playerData.unavailable || []
                })
                // Garder seulement member/visitor (active/inactive géré par trigger)
                setSelected(playerData.status.filter(s => s === "member" || s === "visitor"))
                setPaymentStatus(playerData.payment_status || "unpaid")
                setLocalPayments(
                    Object.fromEntries((playerData.payments || []).map(p => [p.round_id, p.status]))
                )
                setLocalAbsences(playerData.unavailable || [])
                setCurrentStep(1)

                // Charger les events auxquels le joueur est inscrit
                supabase
                    .from("event_players")
                    .select("event_id, events(event_name)")
                    .eq("profile_id", playerData.id)
                    // La ligne sans serie est l'inscription a l'evenement. Les
                    // autres en repetaient le nom autant de fois que de series.
                    .is("round_id", null)
                    .then(({ data }) => {
                        if (data) {
                            setRegisteredEvents(data.map(d => ({
                                event_id: d.event_id as string,
                                event_name: (d.events as unknown as { event_name: string } | null)?.event_name || ""
                            })))
                        }
                    })
            } else {
                setFormData(initialFormData)
                setSelected(["visitor"])
                setPaymentStatus("unpaid")
                setLocalPayments({})
                setLocalAbsences([])
                setRegisteredEvents([])
                setCurrentStep(1)
            }
        }
    },[open, mode, playerData])

    // handler pour les changements d'inputs
    const handleChangeInput = (field: keyof PlayerType, value: string | number) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }))
    }

    // handler pour les status joueur (member/visitor uniquement)
    const handleStatusChange = (values: string[]) => {
        if (values.includes("member")) {
            setSelected(["member"])
        } else {
            setSelected(["visitor"])
        }
    }

    // handler pour le toggle paid/unpaid
    const handlePaymentToggle = (values: string[]) => {
        setPaymentStatus(values.includes("paid") ? "paid" : "unpaid")
    }

    // handler pour le submit du formulaire
    const handleSave = async () => {
        if (currentStep !== STEPS.length) return

        setIsSubmitting(true)
        clearError()

        const validation = validateFormData(playerSchema, {
            ...formData,
            status: selected,
        })

        if (!validation.success) {
            handleError(new ValidationError("Erreurs de validation", validation.fieldErrors))
            // retour au step 1 si erreur sur les champs d'identité
            if (validation.fieldErrors.first_name || validation.fieldErrors.last_name || validation.fieldErrors.phone || validation.fieldErrors.email) {
                setCurrentStep(1)
            }
            setIsSubmitting(false)
            return
        }

        const finalData: Partial<PlayerType> = {
            ...formData,
            status: selected as PlayerType["status"],
            payment_status: mode === "create" && isVisitor ? paymentStatus : undefined,
        }

        try {
            await onSave?.(finalData)

            // Persister les changements de paiement per-event
            if (mode === "edit" && playerData && onPaymentChange) {
                const originalPayments = Object.fromEntries(
                    (playerData.payments || []).map(p => [p.round_id, p.status])
                )
                const paymentUpdates = Object.entries(localPayments)
                    .filter(([roundId, newStatus]) => originalPayments[roundId] !== newStatus)

                await Promise.all(
                    paymentUpdates.map(([roundId, newStatus]) =>
                        onPaymentChange(playerData.id, roundId, newStatus)
                    )
                )
            }

            // Persister les changements d'absences
            if (mode === "edit" && playerData && onAbsencesChange) {
                const original = (playerData.unavailable || []).slice().sort().join(",")
                const current = localAbsences.slice().sort().join(",")
                if (original !== current) {
                    await onAbsencesChange(playerData.id, localAbsences)
                }
            }

            setOpen(false)
        } catch (err) {
            // La fenetre reste ouverte : la saisie n'est pas perdue.
            handleError(err)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleNext = () => {
        if(currentStep < STEPS.length) {
            setCurrentStep(prev => prev + 1)
        }
    }

    const handlePrevious = () => {
        if(currentStep > 1) {
            setCurrentStep(prev => prev - 1)
        }
    }

    const fieldGroups: {[key: number]: JSX.Element } = {
        1: (
            <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                    <Field>
                        <FieldLabel htmlFor="firstname">Prénom</FieldLabel>
                        <Input
                            id="firstname"
                            type="text"
                            name="first_name"
                            placeholder="John"
                            value={formData.first_name || ""}
                            onChange={(e) => handleChangeInput("first_name", e.target.value)}
                        />
                        {getFieldError('first_name') && <p className="text-sm text-red-600">{getFieldError('first_name')}</p>}
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="lastname">Nom</FieldLabel>
                        <Input
                            id="lastname"
                            type="text"
                            name="last_name"
                            placeholder="Doe"
                            value={formData.last_name || ""}
                            onChange={(e) => handleChangeInput("last_name", e.target.value)}
                        />
                        {getFieldError('last_name') && <p className="text-sm text-red-600">{getFieldError('last_name')}</p>}
                    </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Field>
                        <FieldLabel htmlFor="phone">Téléphone</FieldLabel>
                        <Input
                            id="phone"
                            type="tel"
                            name="phone"
                            placeholder="+32454565465"
                            value={formData.phone || ""}
                            onChange={(e) => handleChangeInput("phone", e.target.value)}
                        />
                        {getFieldError('phone') && <p className="text-sm text-red-600">{getFieldError('phone')}</p>}
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            placeholder="john@email.com"
                            value={formData.email || ""}
                            onChange={(e) => handleChangeInput("email", e.target.value)}
                        />
                        {getFieldError('email') && <p className="text-sm text-red-600">{getFieldError('email')}</p>}
                    </Field>
                </div>
            </FieldGroup>
        ),
        2: (
            <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                    <Field>
                        <FieldLabel htmlFor="arrival">Heure d'arrivée</FieldLabel>
                        <Input 
                            id="arrival" 
                            type="time" 
                            name="arrival" 
                            value={formData.arrival || ""}
                            onChange={(e) => handleChangeInput('arrival', e.target.value)}
                        />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="departure">Heure de départ</FieldLabel>
                        <Input 
                            id="departure" 
                            type="time"
                            value={formData.departure || ""}
                            onChange={(e) => handleChangeInput('departure', e.target.value)}
                        />
                    </Field>
                </div>
                <div className="grid grid-cols-1 gap-4">
                    <Field>
                        <FieldLabel>Absence</FieldLabel>
                        <MultiDateCalendar
                            selectedDates={localAbsences}
                            onChange={setLocalAbsences}
                        />
                    </Field>
                </div>
            </FieldGroup>
        ),
        3: (
            <FieldGroup>
                <div className="grid grid-cols-1 gap-4">
                    <Field>
                        <FieldLabel htmlFor="status">Type</FieldLabel>
                        <ToggleGroup
                            type="multiple"
                            variant="outline"
                            size="sm"
                            className="grid grid-cols-1"
                            spacing={4}
                            value={selected.filter(s => s === "member")}
                            onValueChange={handleStatusChange}
                        >
                            <ToggleGroupItem
                                value="member"
                                aria-label="Toggle member"
                                className="data-[state=off]:bg-gray-100 data-[state=off]:text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:*:[svg]:text-green-500"
                            >
                                <UserGroupIcon /> {selected.includes("member") ? "Membre" : "Non-membre (visiteur)"}
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </Field>
                    {mode === "edit" && (
                        <Field>
                            <FieldLabel>Événements inscrits</FieldLabel>
                            {registeredEvents.length === 0 ? (
                                <p className="text-sm text-muted-foreground italic">Aucun événement</p>
                            ) : (
                                <div className="flex flex-wrap gap-1">
                                    {registeredEvents.map(e => (
                                        <Badge key={e.event_id} variant="outline">{e.event_name}</Badge>
                                    ))}
                                </div>
                            )}
                        </Field>
                    )}
                    {isVisitor && mode === "edit" && playerData?.payments && playerData.payments.length > 0 && (
                        <Field>
                            <FieldLabel>Paiement par série</FieldLabel>
                            <div className="space-y-2">
                                {playerData.payments.map((payment) => {
                                    const currentStatus = localPayments[payment.round_id] ?? payment.status
                                    return (
                                        <div key={payment.round_id} className="flex items-center justify-between gap-4">
                                            <span className="text-sm truncate" title={paymentFullLabel(payment)}>{paymentSeriesLabel(payment)}</span>
                                            <ToggleGroup
                                                type="multiple"
                                                variant="outline"
                                                size="sm"
                                                value={currentStatus === "paid" ? ["paid"] : []}
                                                onValueChange={(values) => {
                                                    const newStatus = values.includes("paid") ? "paid" : "unpaid"
                                                    setLocalPayments(prev => ({ ...prev, [payment.round_id]: newStatus as PaymentStatus }))
                                                }}
                                            >
                                                <ToggleGroupItem
                                                    value="paid"
                                                    aria-label={paymentFullLabel(payment)}
                                                    className="data-[state=off]:bg-gray-100 data-[state=off]:text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:*:[svg]:text-green-500"
                                                >
                                                    <EuroIcon /> {currentStatus === "paid" ? "Payé" : "Non payé"}
                                                </ToggleGroupItem>
                                            </ToggleGroup>
                                        </div>
                                    )
                                })}
                            </div>
                        </Field>
                    )}
                    {isVisitor && mode === "create" && (
                        <Field>
                            <FieldLabel htmlFor="payment">Paiement</FieldLabel>
                            <ToggleGroup
                                type="multiple"
                                variant="outline"
                                size="sm"
                                className="grid grid-cols-2"
                                spacing={4}
                                value={paymentStatus === "paid" ? ["paid"] : []}
                                onValueChange={handlePaymentToggle}
                            >
                                <ToggleGroupItem
                                    value="paid"
                                    aria-label="Toggle paid"
                                    className="data-[state=off]:bg-gray-100 data-[state=off]:text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:*:[svg]:text-green-500 col-span-1"
                                >
                                    <EuroIcon /> {paymentStatus === "paid" ? "Payé" : "Non payé"}
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </Field>
                    )}
                    <Field>
                        <FieldLabel htmlFor="power_ranking">Power ranking</FieldLabel>
                        <Input 
                            id="power_ranking" 
                            type="number"
                            value={formData.power_ranking ?? ""}
                            onChange={(e) => handleChangeInput('power_ranking', Number(e.target.value) || 0)}
                        />
                    </Field>
                </div>
            </FieldGroup>
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!isControlled && (
                <DialogTrigger asChild>
                    {/*
                      * Le libelle tombe sous 640 px : la ligne de titre y porte
                      * deja le titre, le filtre et la recherche, et deux
                      * boutons ecrits l'envoyaient a la ligne. `aria-label` le
                      * garde pour un lecteur d'ecran, `title` pour la souris,
                      * et le retrait se resserre puisqu'il n'entoure plus que
                      * le pictogramme.
                      */}
                    <Button
                        variant={variant}
                        size={size}
                        aria-label="Ajouter un joueur"
                        title="Ajouter un joueur"
                        className={className}
                    >
                        <Add01Icon size="16" strokeWidth={2}/>
                        <span data-libelle className="sr-only sm:not-sr-only">Ajouter</span>
                    </Button>
                </DialogTrigger>
            )}
                <DialogContent className={DIALOGUE}>
                    <div
                        onKeyDown={(e) => {
                            if(e.key === "Enter") {
                                e.preventDefault()
                            }
                        }}
                    >
                        <Stepper value={currentStep} className="space-y-6">

                            <DialogHeader>
                                <DialogTitle className="mb-2">
                                    { mode === "edit" ? "Modification du joueur" : "Ajouter un joueur" }
                                </DialogTitle>
                                <DialogDescription>
                                    { mode === "edit"
                                        ? "Faites toutes les modifications du joueur et appuyez sur Sauvegarder."
                                        : "Remplissez les informations pour ajouter un nouveau joueur."
                                    }
                                </DialogDescription>
                                <div className="w-1/2 mx-auto flex flex-col items-center mt-6">
                                    <StepperNav>
                                        {STEPS.map((step) => (
                                            <StepperItem key={step} step={step}>
                                                <StepperTrigger asChild>
                                                    <StepperIndicator>{step}</StepperIndicator>
                                                </StepperTrigger>
                                                {STEPS.length > step && 
                                                    <StepperSeparator className="group-data-[state=completed]/step:bg-primary"/>
                                                }
                                            </StepperItem>
                                        ))}
                                    </StepperNav>
                                </div>
                            </DialogHeader>
                            
                            <StepperPanel>
                                {STEPS.map((step) => (
                                    <StepperContent key={step} value={step}>
                                        {fieldGroups[step]}
                                    </StepperContent>
                                ))}
                            </StepperPanel>

                            <DialogFooter>
                                {currentStep > 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="lg"
                                        onClick={handlePrevious}
                                    >
                                        Précédent
                                    </Button>
                                )}
                                {currentStep === STEPS.length ? (
                                    <Button
                                        type="button"
                                        size="lg"
                                        disabled={isSubmitting}
                                        onClick={handleSave}
                                    >
                                        {isSubmitting ? "Sauvegarde..." : mode === "edit" ? "Sauvegarder" : "Créer le joueur"}
                                    </Button>                                
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="lg"
                                        onClick={handleNext}
                                    >
                                        Suivant
                                    </Button>
                                )}
                            </DialogFooter>

                        </Stepper>
                    </div>
                </DialogContent>
        </Dialog>
    )
}