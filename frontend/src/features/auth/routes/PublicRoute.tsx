import { Navigate, Outlet } from 'react-router-dom'
import { useAppSelector } from '../../../app/hooks'
import {
  selectAuthStatus,
  selectAuthUser,
} from '../authSlice'
import { dashboardPathForRole } from '../authRouting'
import { AuthLoadingScreen } from '../components/AuthLoadingScreen'

export function PublicRoute() {
  const status = useAppSelector(selectAuthStatus)
  const user = useAppSelector(selectAuthUser)

  if (status === 'initializing') return <AuthLoadingScreen />
  if (status === 'authenticated' && user) {
    return <Navigate replace to={dashboardPathForRole(user.role)} />
  }
  return <Outlet />
}
