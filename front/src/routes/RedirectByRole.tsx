import Loading from "@/components/shared/Loading"
import { Navigate } from "react-router"
import { useAuth } from "@/contexts/AuthContext"


export function RedirectByRole() {

    const { profile, isLoading, isAuthenticated } = useAuth()

    if(isLoading) return <Loading />

    if(!isAuthenticated || !profile) {
        return <Navigate to="/auth" replace />
    }

    /*
     * Le superadmin a toutes les routes admin : sans son propre cas, il
     * tombait dans le defaut et repartait sur la page de connexion.
     */
    switch (profile.role) {
        case "admin":
        case "superadmin":
            return <Navigate to="/admin" replace />
        case "user":
            return <Navigate to="/user" replace />
        default:
            return <Navigate to="/auth" replace />
    }
}