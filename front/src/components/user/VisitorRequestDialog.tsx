import { useState } from "react"
import { useErrorHandler } from "@/hooks/useErrorHandler"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { DIALOGUE } from "@/lib/dialogue"
import { plageDeDates } from "@/lib/plageDeDates"
import { Calendar03Icon } from "hugeicons-react"
import type { DiscoverableEvent } from "@/types/visitor"

interface VisitorRequestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  event: DiscoverableEvent | null
  onSubmit: (eventId: string, message?: string) => Promise<{ success: boolean; error?: string }>
  loading?: boolean
}

export function VisitorRequestDialog({
  open,
  onOpenChange,
  event,
  onSubmit,
  loading,
}: VisitorRequestDialogProps) {
  const [message, setMessage] = useState("")
  const { handleError, clearError } = useErrorHandler()

  if (!event) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="sr-only">Demander à rejoindre</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  const handleSubmit = async () => {
    clearError()
    const result = await onSubmit(event.id, message || undefined)
    if (result.success) {
      toast.success("Demande envoyée")
      setMessage("")
      onOpenChange(false)
    } else if (result.error) {
      handleError(new Error(result.error))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`sm:max-w-lg ${DIALOGUE}`}>
        <DialogHeader className="text-left">
          <DialogTitle>Demander à rejoindre</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2.5 rounded-lg border bg-card p-4 text-sm">
          <div>
            <p className="text-base leading-snug font-bold break-words">{event.event_name}</p>
            <DialogDescription>
              {[event.clubs.club_name, event.clubs.region].filter(Boolean).join(", ")}
            </DialogDescription>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5">
              <Calendar03Icon size={14} aria-hidden className="shrink-0" />
              <span>{plageDeDates(event.start_date, event.end_date, { longue: true })}</span>
            </span>
            {event.clubs.visitor_fee > 0 && <span>{`Frais visiteur : ${event.clubs.visitor_fee} €`}</span>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="message-visiteur" className="text-sm font-semibold">
            Message pour l'organisateur <span className="font-normal text-muted-foreground">(optionnel)</span>
          </label>
          <Textarea
            id="message-visiteur"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-22"
          />
        </div>

        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button size="lg" onClick={handleSubmit} disabled={loading}>
            Envoyer la demande
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
