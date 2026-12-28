import { Navigate, Outlet } from 'react-router-dom'
import type { Role } from '../../../types'
import { useAppSelector } from '../../../app/hooks'
import {
  selectAuthStatus,
  selectAuthUser,
} from '../authSlice'
import { dashboardPathForRole } from '../authRouting'

export function RoleBasedRoute({ allowedRoles }: { allowedRoles: readonly Role[] }) {
  const status = useAppSelector(selectAuthStatus)
  const user = useAppSelector(selectAuthUser)

  if (status !== 'authenticated' || !user) return <Navigate replace to="/login" />
  if (!allowedRoles.includes(user.role)) {
    return <Navigate replace to={dashboardPathForRole(user.role)} />
  }
  return <Outlet />
}
