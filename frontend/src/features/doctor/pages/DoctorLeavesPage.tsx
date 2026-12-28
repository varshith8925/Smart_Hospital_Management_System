import { useEffect } from 'react'
import { ClipboardList, Plus } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../../../components/ui'
import { LeaveStatus } from '../../../types'
import {
  fetchDoctorLeaves,
  selectDoctorState,
  submitDoctorLeave,
} from '../doctorSlice'
import { LeaveRequestCard } from '../components/LeaveRequestCard'
import { LeaveRequestForm } from '../components/LeaveRequestForm'
import type { SubmitDoctorLeaveRequest } from '../types/doctorLeaveTypes'

export function DoctorLeavesPage() {
  const dispatch = useAppDispatch()
  const doctorState = useAppSelector(selectDoctorState)

  useEffect(() => {
    void dispatch(fetchDoctorLeaves())
  }, [dispatch])

  async function submitRequest(request: SubmitDoctorLeaveRequest) {
    try {
      await dispatch(submitDoctorLeave(request)).unwrap()
      notifications.success('Your leave request was received by the hospital.')
      try {
        await dispatch(fetchDoctorLeaves()).unwrap()
      } catch {
        notifications.info(
          'Your request was received, but the leave history could not be refreshed.',
        )
      }
      return true
    } catch {
      return false
    }
  }

  const retry = () => void dispatch(fetchDoctorLeaves())
  const pendingCount = doctorState.leaveRequests.filter(
    ({ status }) => status === LeaveStatus.PENDING,
  ).length
  const approvedCount = doctorState.leaveRequests.filter(
    ({ status }) => status === LeaveStatus.APPROVED,
  ).length
  const rejectedCount = doctorState.leaveRequests.filter(
    ({ status }) => status === LeaveStatus.REJECTED,
  ).length

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Submit a leave request and review the status reported by the hospital."
        eyebrow="DOCTOR PORTAL"
        icon={ClipboardList}
        title="Leave requests"
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Card
          description="Requests are reviewed by the Super Admin Portal."
          title="Request leave"
        >
          <LeaveRequestForm
            error={doctorState.submitLeaveError}
            isSubmitting={doctorState.isSubmittingLeave}
            onSubmit={submitRequest}
          />
        </Card>
        <section className="grid content-start gap-4">
          {doctorState.leavesStatus === 'succeeded' ? (
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Pending', count: pendingCount, style: 'bg-amber-50 text-amber-800' },
                { label: 'Approved', count: approvedCount, style: 'bg-emerald-50 text-emerald-800' },
                { label: 'Rejected', count: rejectedCount, style: 'bg-red-50 text-red-800' },
              ].map(({ label, count, style }) => (
                <div className={`rounded-xl p-3 ${style}`} key={label}>
                  <p className="text-xs">{label}</p>
                  <p className="mt-1 text-xl font-semibold">{count}</p>
                </div>
              ))}
            </div>
          ) : null}
          {doctorState.leavesStatus === 'loading' ? (
            <div aria-label="Loading leave history" className="grid gap-3" role="status">
              <Skeleton className="h-36 rounded-card" />
              <Skeleton className="h-36 rounded-card" />
            </div>
          ) : doctorState.leavesStatus === 'failed' ? (
            <ErrorState
              description={
                doctorState.leavesError?.message ??
                'Unable to load your leave history.'
              }
              onRetry={retry}
              title="Leave history could not be loaded"
            />
          ) : doctorState.leaveRequests.length === 0 ? (
            <EmptyState
              description="Submitted leave requests will appear here."
              icon={<Plus aria-hidden="true" className="size-5" />}
              title="No leave requests yet"
            />
          ) : (
            doctorState.leaveRequests.map((request) => (
              <LeaveRequestCard key={request.id} request={request} />
            ))
          )}
        </section>
      </div>
    </div>
  )
}
