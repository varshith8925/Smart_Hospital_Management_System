import { ArrowLeft, FileText } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import {
  fetchPatientPrescriptions,
  selectPatientPrescriptionList,
} from '../prescriptionSlice'
import { PrescriptionDetails } from '../components/PrescriptionDetails'

function parsePrescriptionId(value: string | undefined): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) return null
  const prescriptionId = Number(value)
  return Number.isSafeInteger(prescriptionId) ? prescriptionId : null
}

export function PatientPrescriptionDetailsPage() {
  const { prescriptionId: routePrescriptionId } = useParams()
  const prescriptionId = parsePrescriptionId(routePrescriptionId)
  const dispatch = useAppDispatch()
  const prescriptionList = useAppSelector(selectPatientPrescriptionList)

  useEffect(() => {
    if (prescriptionId !== null && prescriptionList.status === 'idle') {
      void dispatch(fetchPatientPrescriptions(undefined))
    }
  }, [dispatch, prescriptionId, prescriptionList.status])

  if (prescriptionId === null) {
    return <Navigate replace to="/patient/prescriptions" />
  }

  const prescription = prescriptionList.items.find(
    (item) => item.prescriptionId === prescriptionId,
  )
  const retry = () => void dispatch(fetchPatientPrescriptions(true))

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
            to="/patient/prescriptions"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            My prescriptions
          </Link>
        }
        description="Prescription details returned by the hospital."
        eyebrow="PATIENT PORTAL"
        icon={FileText}
        title="Prescription details"
      />
      {prescriptionList.status === 'loading' ||
      prescriptionList.status === 'idle' ? (
        <div
          aria-label="Loading prescription details"
          className="grid gap-4"
          role="status"
        >
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : prescriptionList.status === 'failed' ? (
        <ErrorState
          description={
            prescriptionList.error?.message ??
            'Unable to load prescription details.'
          }
          onRetry={retry}
          title="Prescription details could not be loaded"
        />
      ) : prescription ? (
        <PrescriptionDetails prescription={prescription} />
      ) : (
        <EmptyState
          description="This prescription ID was not present in the list returned by the hospital."
          title="Prescription not found"
          action={
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800"
              to="/patient/prescriptions"
            >
              Back to prescriptions
            </Link>
          }
        />
      )}
    </div>
  )
}
