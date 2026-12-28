import { useEffect } from 'react'
import { Clock3 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { PageHeader } from '../../../components/common/PageHeader'
import { ErrorState, Skeleton } from '../../../components/ui'
import {
  fetchWorkingHours,
  replaceWorkingHours,
  selectDoctorState,
} from '../doctorSlice'
import { WorkingHoursEditor } from '../components/WorkingHoursEditor'
import type { WorkingHour } from '../types/workingHoursTypes'

export function WorkingHoursPage() {
  const dispatch = useAppDispatch()
  const doctorState = useAppSelector(selectDoctorState)

  useEffect(() => {
    void dispatch(fetchWorkingHours())
  }, [dispatch])

  async function saveSchedule(schedule: WorkingHour[]) {
    try {
      await dispatch(replaceWorkingHours(schedule)).unwrap()
      notifications.success('The hospital confirmed your weekly schedule update.')
      try {
        await dispatch(fetchWorkingHours()).unwrap()
      } catch {
        notifications.info(
          'The update was confirmed, but the saved schedule could not be refreshed.',
        )
      }
    } catch {
      return
    }
  }

  const retry = () => void dispatch(fetchWorkingHours())
  return (
    <div className="grid gap-7">
      <PageHeader
        description="Configure all intervals in your weekly schedule."
        eyebrow="DOCTOR PORTAL"
        icon={Clock3}
        title="Working hours"
      />
      {doctorState.workingHoursStatus === 'loading' &&
      !doctorState.hasLoadedWorkingHours ? (
        <div aria-label="Loading working hours" className="grid gap-4 md:grid-cols-2" role="status">
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
      ) : doctorState.workingHoursStatus === 'failed' &&
        !doctorState.hasLoadedWorkingHours ? (
        <ErrorState
          description={
            doctorState.workingHoursError?.message ??
            'Unable to load your working hours.'
          }
          onRetry={retry}
          title="Working hours could not be loaded"
        />
      ) : (
        <>
          {doctorState.workingHoursError ? (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              role="alert"
            >
              {doctorState.workingHoursError.message}
            </div>
          ) : null}
          <WorkingHoursEditor
            isSaving={doctorState.isSavingWorkingHours}
            key={JSON.stringify(doctorState.workingHours)}
            onSave={(schedule) => void saveSchedule(schedule)}
            schedule={doctorState.workingHours}
          />
        </>
      )}
    </div>
  )
}
