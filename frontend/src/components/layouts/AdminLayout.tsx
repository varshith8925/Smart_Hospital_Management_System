import { PortalLayout } from './PortalLayout'
import { adminNavigation } from './portalNavigation'

export function AdminLayout() {
  return (
    <PortalLayout
      basePath="/admin"
      navigation={adminNavigation}
      title="Super Admin portal"
    />
  )
}
