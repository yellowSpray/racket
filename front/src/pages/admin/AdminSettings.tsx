import { useState } from "react"
import { EventsManager } from "@/components/admin/settings/EventsManager"
import { SettingsManager } from "@/components/admin/settings/SettingsManager"
import { UsersManager } from "@/components/admin/settings/UsersManager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { UserAdd01Icon } from "hugeicons-react"
import { useHeaderSlot } from "@/contexts/HeaderSlotContext"
import { ACTION_DE_PAGE, ACTION_VERTE } from "@/lib/actionPage"
import { useRechercheDeLaPage } from "@/contexts/RechercheContext"

export function AdminSettings () {
    const [activeTab, setActiveTab] = useState("manage")
    /*
     * La recherche du header filtre l'onglet affiche : les evenements sous
     * Gestion, les membres sous Utilisateurs. Les utilisateurs avaient leur
     * propre champ dans la ligne de titre, soit deux recherches a l'ecran.
     */
    const recherche = useRechercheDeLaPage()
    const [usersInviteOpen, setUsersInviteOpen] = useState(false)

    /*
     * LA LIGNE DU TITRE PORTE LES ONGLETS ET L'AJOUT DE MEMBRE. Ils vivaient
     * dans le header, dernier ecran dans ce cas : le header porte ce qui vaut
     * pour toute l'application, pas ce qui vaut pour une page. Sous 640 px ils
     * le portaient a 584 px pour un ecran de 375, et au-dessus ils ecrasaient
     * le fil d'Ariane jusqu'a « C… > Boxe… > S » a 768.
     *
     * SOUS 640 PX, LES ONGLETS PRENNENT UNE LIGNE A EUX, pleine largeur, sous
     * le titre : titre et onglets font 350 px pour 343 disponibles a 375. Les
     * trois onglets s'y partagent la largeur et gagnent la hauteur d'une cible
     * tactile. L'ajout reste sur la ligne du titre, pousse a droite, ce qui
     * evite qu'il saute d'une ligne a l'autre en changeant d'onglet.
     *
     * Le titre est celui de l'entree de menu, Reglages. Il disait Parametres,
     * le nom du deuxieme onglet, affiche quelques pixels plus bas.
     */
    const headerPortal = useHeaderSlot(
        <>
            {/*
              * Le titre ne redit pas le nom du club : le fil d'Ariane
              * l'affiche a quelques pixels de la, dans son premier segment.
              */}
            <h3 className="text-lg font-semibold">Réglages</h3>

            <TabsList className="order-last h-10 w-full rounded-full sm:order-none sm:h-8 sm:w-fit">
                <TabsTrigger value="manage" className="sm:px-3">Gestion</TabsTrigger>
                <TabsTrigger value="settings" className="sm:px-3">Paramètres</TabsTrigger>
                <TabsTrigger value="users" className="sm:px-3">Utilisateurs</TabsTrigger>
            </TabsList>

            {activeTab === "users" && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setUsersInviteOpen(true)}
                    aria-label="Ajouter un membre"
                    title="Ajouter un membre"
                    className={`ml-auto ${ACTION_DE_PAGE} ${ACTION_VERTE}`}
                >
                    <UserAdd01Icon size={16} strokeWidth={2} />
                    <span data-libelle className="sr-only sm:not-sr-only">Ajouter</span>
                </Button>
            )}
        </>
    )

    return (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0 h-full">
            {/* Portail rendu ici pour avoir accès au contexte Tabs */}
            {headerPortal}
            <div className="flex-1 min-h-0 overflow-hidden rounded-md">
                <TabsContent value="manage" className="h-full">
                    <EventsManager recherche={recherche} />
                </TabsContent>
                {/* Les onglets Evenements et Mon club ne contenaient que des
                    reglages de club : ils sont reunis ici. */}
                <TabsContent value="settings" className="h-full">
                    <SettingsManager />
                </TabsContent>
                <TabsContent value="users" className="h-full">
                    <UsersManager
                        globalFilter={recherche}
                        inviteOpen={usersInviteOpen}
                        onInviteOpenChange={setUsersInviteOpen}
                    />
                </TabsContent>
            </div>
        </Tabs>
    )
}
