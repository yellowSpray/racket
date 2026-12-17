import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import Header from '@/components/shared/Header'
import Footer from "@/components/shared/Footer"
import { HeaderSlotProvider } from "@/contexts/HeaderSlotProvider"
import { EventProvider } from "@/contexts/EventContext"
import { RechercheProvider } from "@/contexts/RechercheProvider"
import { titreDeLaPage } from "@/lib/titreDeLaPage"

const Rootlayout = () => {
  const location = useLocation()
  const showFooter = location.pathname === "/" || location.pathname === "/auth"
  const isApp = location.pathname.startsWith('/admin') || location.pathname.startsWith('/user')
  const isAuth = location.pathname.startsWith('/auth')

  // L'onglet du navigateur dit la page affichee, voir `lib/titreDeLaPage`.
  useEffect(() => {
    document.title = titreDeLaPage(location.pathname)
  }, [location.pathname])

  /*
   * Les pages de l'application ne portent plus de marges ici : la coque
   * `DashboardLayout` tient la barre latérale contre le bord et donne au
   * contenu son propre retrait. Hors application, `main` garde les siennes.
   */
  return (
    <EventProvider>
    <HeaderSlotProvider>
    <RechercheProvider>
      {!isAuth && <Header />}
      {/*
        * Dans l'application, la page est bornee a la fenetre et ce sont ses
        * zones qui defilent : d'ou `min-h-0`. Ailleurs elle grandit avec son
        * contenu, sinon le pied de page passait par-dessus la fin d'un
        * formulaire plus haut que l'ecran. Gouttiere de 16 px sur telephone,
        * comme dans l'application.
        */}
      <main className={`flex-1 flex flex-col w-full ${isApp ? 'min-h-0' : 'px-4 sm:px-8'} ${isAuth ? 'pt-4 sm:pt-8' : ''}`}>
        <Outlet />
      </main>
      {showFooter && <Footer />}
    </RechercheProvider>
    </HeaderSlotProvider>
    </EventProvider>
  )
}

export default Rootlayout
