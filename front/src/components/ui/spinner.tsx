import { cn } from "@/lib/utils"

/*
 * L'anneau, le seul spinner de l'application. Choisi par Tim le 24 decembre :
 * un quart fonce qui tourne sur un cercle clair. Hugeicons n'en a pas, il est
 * donc dessine ici. Le quart prend la couleur du texte qui l'entoure.
 */
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      role="status"
      aria-label="Chargement"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2.5}
      strokeLinecap="round"
      className={cn("size-4 animate-spin", className)}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" className="stroke-border" />
      <path d="M12 2.5A9.5 9.5 0 0 1 21.5 12" className="stroke-current" />
    </svg>
  )
}

export { Spinner }
