import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '../../../app/hooks'
import { selectAuthStatus } from '../authSlice'
import { AuthLoadingScreen } from '../components/AuthLoadingScreen'
import { AuthRestoreErrorScreen } from '../components/AuthRestoreErrorScreen'

export function ProtectedRoute() {
  const status = useAppSelector(selectAuthStatus)
  const location = useLocation()

  if (status === 'initializing') return <AuthLoadingScreen />
  if (status === 'restoreFailed') return <AuthRestoreErrorScreen />
  if (status === 'unauthenticated') {
    return <Navigate replace state={{ from: location }} to="/login" />
  }
  return <Outlet />
}
