import { useEffect, useState } from 'react'
import { CalendarDays, Check, RefreshCw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '../../../components/ui'
import { LeaveStatus } from '../../../types'
import {
  clearAdminLeaveDecisionError,
  decideAdminLeaveRequest,
  fetchAdminLeaveRequests,
  selectAdminLeaveList,
  selectAdminState,
} from '../adminSlice'
import type {
  AdminLeaveDecisionRequest,
  AdminLeaveRequest,
} from '../types/adminTypes'

const statusLabels: Record<LeaveStatus, string> = {
  [LeaveStatus.PENDING]: 'Pending',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
}

function statusTone(
  status: LeaveStatus,
): 'warning' | 'success' | 'error' {
  if (status === LeaveStatus.APPROVED) return 'success'
  if (status === LeaveStatus.REJECTED) return 'error'
  return 'warning'
}

function isLeaveStatus(value: string): value is LeaveStatus {
  return Object.values(LeaveStatus).some((status) => status === value)
}

export function AdminLeavesPage() {
  const dispatch = useAppDispatch()
  const [status, setStatus] = useState<LeaveStatus>(LeaveStatus.PENDING)
  const [selectedLeave, setSelectedLeave] = useState<AdminLeaveRequest | null>(
    null,
  )
  const [decision, setDecision] =
    useState<AdminLeaveDecisionRequest['status']>(LeaveStatus.APPROVED)
  const [adminComment, setAdminComment] = useState('')
  const leaveList = useAppSelector((state) =>
    selectAdminLeaveList(state, status),
  )
  const { decidingLeaveIds, leaveDecisionErrors } =
    useAppSelector(selectAdminState)

  useEffect(() => {
    if (leaveList.status === 'idle') {
      void dispatch(fetchAdminLeaveRequests({ status }))
    }
  }, [dispatch, leaveList.status, status])

  function openDecision(
    request: AdminLeaveRequest,
    nextStatus: AdminLeaveDecisionRequest['status'],
  ) {
    dispatch(clearAdminLeaveDecisionError(request.id))
    setSelectedLeave(request)
    setDecision(nextStatus)
    setAdminComment('')
  }

  async function confirmDecision() {
    if (!selectedLeave) return
    try {
      await dispatch(
        decideAdminLeaveRequest({
          leaveId: selectedLeave.id,
          status: decision,
          adminComment: adminComment.trim(),
        }),
      ).unwrap()
      toast.success(
        `Leave request ${decision === LeaveStatus.APPROVED ? 'approved' : 'rejected'}.`,
      )
      setSelectedLeave(null)
      void dispatch(fetchAdminLeaveRequests({ status, force: true }))
    } catch {
      // The rejected action stores its contract error for the selected request.
    }
  }

  const selectedError = selectedLeave
    ? leaveDecisionErrors[selectedLeave.id]
    : undefined
  const isDeciding = selectedLeave
    ? decidingLeaveIds.includes(selectedLeave.id)
    : false

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        description="Review doctor leave requests, check staffing conflicts, and record a decision."
        eyebrow="SUPER ADMIN PORTAL"
        icon={CalendarDays}
        title="Leave management"
      />

      <Card
        action={
          <Button
            aria-label="Refresh leave requests"
            disabled={leaveList.status === 'loading'}
            iconOnly
            onClick={() =>
              void dispatch(fetchAdminLeaveRequests({ status, force: true }))
            }
            variant="secondary"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${leaveList.status === 'loading' ? 'animate-spin' : ''}`}
            />
          </Button>
        }
        title="Leave requests"
      >
        <div className="mb-5 max-w-xs">
          <Select
            id="leave-status-filter"
            label="Filter by status"
            onChange={(event) => {
              if (isLeaveStatus(event.target.value)) {
                setStatus(event.target.value)
              }
            }}
            value={status}
          >
            {Object.values(LeaveStatus).map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </Select>
        </div>

        {leaveList.status === 'loading' || leaveList.status === 'idle' ? (
          <div
            aria-label="Loading leave requests"
            className="grid gap-4"
            role="status"
          >
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton className="h-48 rounded-xl" key={index} />
            ))}
          </div>
        ) : leaveList.status === 'failed' ? (
          <ErrorState
            description={leaveList.error?.message ?? 'Unable to load leave requests.'}
            onRetry={() =>
              void dispatch(fetchAdminLeaveRequests({ status, force: true }))
            }
            title="Leave requests could not be loaded"
          />
        ) : leaveList.items.length === 0 ? (
          <EmptyState
            description={`There are no ${statusLabels[status].toLowerCase()} leave requests.`}
            title="No leave requests"
          />
        ) : (
          <div className="grid gap-4">
            {leaveList.items.map((request) => (
              <article
                className="min-w-0 rounded-xl border border-slate-200 p-4 sm:p-5"
                key={request.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold text-navy-950">
                      {request.doctorName}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {request.departmentName}
                    </p>
                  </div>
                  <Badge tone={statusTone(request.status)}>
                    {statusLabels[request.status]}
                  </Badge>
                </div>

                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Leave dates</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      <time dateTime={request.startDate}>{request.startDate}</time>
                      {' – '}
                      <time dateTime={request.endDate}>{request.endDate}</time>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Monthly leave usage</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {request.monthlyLeavesUsed} of {request.monthlyLeaveLimit}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Reason</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words text-slate-800">
                      {request.reason}
                    </dd>
                  </div>
                  {request.adminComment ? (
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Admin comment</dt>
                      <dd className="mt-0.5 whitespace-pre-wrap break-words text-slate-800">
                        {request.adminComment}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {request.conflictingAppointmentCount > 0 ? (
                  <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {request.conflictingAppointmentCount} conflicting{' '}
                    {request.conflictingAppointmentCount === 1
                      ? 'appointment'
                      : 'appointments'}.
                  </p>
                ) : null}

                {request.status === LeaveStatus.PENDING ? (
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                    <Button
                      onClick={() =>
                        openDecision(request, LeaveStatus.REJECTED)
                      }
                      variant="danger"
                    >
                      <X aria-hidden="true" className="size-4" />
                      Reject
                    </Button>
                    <Button
                      onClick={() =>
                        openDecision(request, LeaveStatus.APPROVED)
                      }
                    >
                      <Check aria-hidden="true" className="size-4" />
                      Approve
                    </Button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        onClose={() => {
          if (!isDeciding) setSelectedLeave(null)
        }}
        open={Boolean(selectedLeave)}
        title={`${decision === LeaveStatus.APPROVED ? 'Approve' : 'Reject'} leave request`}
      >
        <p className="text-sm leading-6 text-slate-600">
          {decision === LeaveStatus.APPROVED
            ? `Approve ${selectedLeave?.doctorName ?? 'this doctor'}’s leave request?`
            : `Reject ${selectedLeave?.doctorName ?? 'this doctor'}’s leave request?`}
        </p>
        {selectedLeave?.conflictingAppointmentCount ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            This period has {selectedLeave.conflictingAppointmentCount}{' '}
            conflicting appointment
            {selectedLeave.conflictingAppointmentCount === 1 ? '' : 's'}.
          </p>
        ) : null}
        <div className="mt-4">
          <Textarea
            id="leave-admin-comment"
            label="Admin comment"
            onChange={(event) => setAdminComment(event.target.value)}
            placeholder="Optional decision note"
            value={adminComment}
          />
        </div>
        {selectedError ? (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {selectedError.message}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button
            disabled={isDeciding}
            onClick={() => setSelectedLeave(null)}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            disabled={isDeciding}
            onClick={() => void confirmDecision()}
            variant={decision === LeaveStatus.REJECTED ? 'danger' : 'primary'}
          >
            {isDeciding
              ? 'Submitting…'
              : decision === LeaveStatus.APPROVED
                ? 'Approve request'
                : 'Reject request'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
