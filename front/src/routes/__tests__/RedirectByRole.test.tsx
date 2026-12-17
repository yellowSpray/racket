import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { RedirectByRole } from '../RedirectByRole'

vi.mock('react-router', () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="vers">{to}</div>,
}))

vi.mock('@/components/shared/Loading', () => ({ default: () => <div>chargement</div> }))

const mockUseAuth = vi.fn()
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => mockUseAuth() }))

function connecte(role: string) {
  mockUseAuth.mockReturnValue({ profile: { id: '1', role }, isLoading: false, isAuthenticated: true })
}

describe('RedirectByRole', () => {
  it('envoie un admin vers son espace', () => {
    connecte('admin')
    render(<RedirectByRole />)
    expect(screen.getByTestId('vers')).toHaveTextContent('/admin')
  })

  /*
   * Le `switch` ne connaissait que `admin` et `user` : un superadmin tombait
   * dans le cas par defaut et repartait sur la page de connexion, alors que
   * toutes les routes admin lui sont ouvertes.
   */
  it('envoie un superadmin vers l\'espace admin, pas vers la connexion', () => {
    connecte('superadmin')
    render(<RedirectByRole />)
    expect(screen.getByTestId('vers')).toHaveTextContent('/admin')
  })

  it('envoie un joueur vers son espace', () => {
    connecte('user')
    render(<RedirectByRole />)
    expect(screen.getByTestId('vers')).toHaveTextContent('/user')
  })

  it('renvoie un visiteur non connecte vers la connexion', () => {
    mockUseAuth.mockReturnValue({ profile: null, isLoading: false, isAuthenticated: false })
    render(<RedirectByRole />)
    expect(screen.getByTestId('vers')).toHaveTextContent('/auth')
  })

  it('attend la fin du chargement', () => {
    mockUseAuth.mockReturnValue({ profile: null, isLoading: true, isAuthenticated: false })
    render(<RedirectByRole />)
    expect(screen.getByText('chargement')).toBeInTheDocument()
  })
})
