import { Role } from '../../types'

const dashboardPaths: Record<Role, string> = {
  [Role.PATIENT]: '/patient/dashboard',
  [Role.DOCTOR]: '/doctor/dashboard',
  [Role.ADMIN]: '/admin/dashboard',
}

export function dashboardPathForRole(role: Role): string {
  return dashboardPaths[role]
}
