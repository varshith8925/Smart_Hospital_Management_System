import { useEffect, useState } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ApiClientError } from '../../../api/axiosInstance'
import { PageHeader } from '../../../components/common/PageHeader'
import { ErrorState, Skeleton } from '../../../components/ui'
import { patientHistoryApi } from '../api/patientHistoryApi'
import { PatientHistoryView } from '../components/PatientHistoryView'
import type { PatientMedicalHistory } from '../types/patientHistoryTypes'

type HistoryResult =
  | {
      requestKey: string | null
      status: 'loading'
      history: null
      error: null
    }
  | {
      requestKey: string
      status: 'succeeded'
      history: PatientMedicalHistory
      error: null
    }
  | { requestKey: string; status: 'failed'; history: null; error: string }

function parsePatientId(value: string | undefined): number | null {
  if (!value) return null
  const patientId = Number(value)
  return Number.isSafeInteger(patientId) && patientId > 0
    ? patientId
    : null
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.data?.message ?? error.message
  }
  if (error instanceof Error) return error.message
  return 'Unable to load this patient history.'
}

export function PatientHistoryPage() {
  const { patientId: routePatientId } = useParams()
  const patientId = parsePatientId(routePatientId)
  const [retryCount, setRetryCount] = useState(0)
  const [result, setResult] = useState<HistoryResult>({
    requestKey: null,
    status: 'loading',
    history: null,
    error: null,
  })

  useEffect(() => {
    if (patientId === null) return
    const controller = new AbortController()
    const requestKey = `${patientId}:${retryCount}`

    void patientHistoryApi
      .getPatientHistory(patientId, controller.signal)
      .then((history) => {
        if (controller.signal.aborted) return
        if (history.patientId !== patientId) {
          throw new Error('The returned patient history did not match the requested patient.')
        }
        setResult({ requestKey, status: 'succeeded', history, error: null })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          requestKey,
          status: 'failed',
          history: null,
          error: errorMessage(error),
        })
      })

    return () => controller.abort()
  }, [patientId, retryCount])

  if (patientId === null) {
    return <Navigate replace to="/doctor/appointments" />
  }

  function retry() {
    setRetryCount((count) => count + 1)
  }
  const isCurrentRequest = result.requestKey === `${patientId}:${retryCount}`

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
            to="/doctor/patient-history"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Patient history
          </Link>
        }
        description="Medical information returned by the hospital for this patient."
        eyebrow="DOCTOR PORTAL"
        icon={FileText}
        title="Patient medical history"
      />
      {!isCurrentRequest || result.status === 'loading' ? (
        <div aria-label="Loading patient medical history" className="grid gap-4" role="status">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : result.status === 'failed' ? (
        <ErrorState
          description={result.error}
          onRetry={retry}
          title="Patient history could not be loaded"
        />
      ) : (
        <PatientHistoryView history={result.history} />
      )}
    </div>
  )
}
