import { PortalLayout } from './PortalLayout'
import { patientNavigation } from './portalNavigation'

export function PatientLayout() {
  return (
    <PortalLayout
      basePath="/patient"
      navigation={patientNavigation}
      title="Patient portal"
    />
  )
}
