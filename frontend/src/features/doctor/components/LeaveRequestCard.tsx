import { Badge, Card } from '../../../components/ui'
import { LeaveStatus } from '../../../types'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { DoctorLeaveRequest } from '../types/doctorLeaveTypes'

const statusTone: Record<LeaveStatus, 'warning' | 'success' | 'error'> = {
  [LeaveStatus.PENDING]: 'warning',
  [LeaveStatus.APPROVED]: 'success',
  [LeaveStatus.REJECTED]: 'error',
}

function statusLabel(status: LeaveStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

export function LeaveRequestCard({
  request,
}: {
  request: DoctorLeaveRequest
}) {
  return (
    <Card
      action={<Badge tone={statusTone[request.status]}>{statusLabel(request.status)}</Badge>}
      description={`Request #${request.id}`}
      title={`${formatAppointmentDate(request.startDate)} – ${formatAppointmentDate(request.endDate)}`}
    >
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="sm:col-span-2">
          <dt className="text-slate-500">Reason</dt>
          <dd className="mt-1 whitespace-pre-wrap font-medium text-slate-800">
            {request.reason}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-slate-500">Administrator comment</dt>
          <dd className="mt-1 text-slate-700">
            {request.adminComment ?? 'No administrator comment yet.'}
          </dd>
        </div>
      </dl>
    </Card>
  )
}
