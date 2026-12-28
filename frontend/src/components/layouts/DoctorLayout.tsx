import { PortalLayout } from './PortalLayout'
import { doctorNavigation } from './portalNavigation'

export function DoctorLayout() {
  return (
    <PortalLayout
      basePath="/doctor"
      navigation={doctorNavigation}
      title="Doctor portal"
    />
  )
}
