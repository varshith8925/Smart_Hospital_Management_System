import { useEffect, useRef, useState } from 'react'
import { CalendarCheck, CalendarDays, RefreshCw } from 'lucide-react'
import { ApiClientError } from '../../../api/axiosInstance'
import { availabilityApi } from '../api/availabilityApi'
import type { BookingSelection } from '../../appointments/types/appointmentTypes'
import type { DoctorAvailability, DoctorSlot } from '../types/availabilityTypes'
import { getLocalDateString } from '../../../utils/localDate'
import { Button, Card, EmptyState, ErrorState, Input, Skeleton } from '../../../components/ui'
import { SlotSelector } from './SlotSelector'

type AvailabilityStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface AvailabilityState {
  data: DoctorAvailability | null
  error: string | null
  key: string | null
  status: AvailabilityStatus
}

const initialState: AvailabilityState = {
  data: null,
  error: null,
  key: null,
  status: 'idle',
}

function getAvailabilityError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.data?.message ?? error.message
  }
  if (error instanceof Error) return error.message
  return 'Unable to load availability. Please try again.'
}

interface AvailabilityCalendarProps {
  doctorId: number
  initialDate?: string
  onContinueToBooking?: (selection: BookingSelection) => void
}

export function AvailabilityCalendar({
  doctorId,
  initialDate,
  onContinueToBooking,
}: AvailabilityCalendarProps) {
  const today = getLocalDateString()
  const [date, setDate] = useState(
    initialDate && initialDate >= today ? initialDate : '',
  )
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [availability, setAvailability] =
    useState<AvailabilityState>(initialState)
  const requestNumber = useRef(0)
  const requestKey = date ? `${doctorId}:${date}` : null
  const isCurrentResponse = availability.key === requestKey
  const status = isCurrentResponse
    ? availability.status
    : date
      ? 'loading'
      : 'idle'
  const data = isCurrentResponse ? availability.data : null
  const error = isCurrentResponse ? availability.error : null
  const selectedSlotDetails = data?.slots.find(
    (slot) => `${slot.startTime}-${slot.endTime}` === selectedSlot && slot.available,
  )

  useEffect(() => {
    const requestId = ++requestNumber.current
    if (!date) return

    const controller = new AbortController()
    const key = `${doctorId}:${date}`

    void availabilityApi
      .getDoctorSlots(doctorId, date, controller.signal)
      .then((result) => {
        if (requestNumber.current !== requestId || controller.signal.aborted) return
        setAvailability({ data: result, error: null, key, status: 'succeeded' })
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || requestNumber.current !== requestId) return
        setAvailability({
          data: null,
          error: getAvailabilityError(requestError),
          key,
          status: 'failed',
        })
      })

    return () => controller.abort()
  }, [date, doctorId, reloadCount])

  function chooseSlot(slot: DoctorSlot) {
    if (slot.available) setSelectedSlot(`${slot.startTime}-${slot.endTime}`)
  }

  function updateDate(value: string) {
    if (value && value < today) return
    setSelectedSlot(null)
    setDate(value)
    setAvailability(
      value
        ? {
            data: null,
            error: null,
            key: `${doctorId}:${value}`,
            status: 'loading',
          }
        : initialState,
    )
  }

  function retryAvailability() {
    if (date) {
      setAvailability({
        data: null,
        error: null,
        key: `${doctorId}:${date}`,
        status: 'loading',
      })
    }
    setReloadCount((count) => count + 1)
  }

  return (
    <Card
      description="Choose a date to check the latest appointment slots."
      title="Availability"
      action={
        date && status === 'succeeded' ? (
          <Button
            aria-label="Refresh availability"
            iconOnly
            onClick={retryAvailability}
            variant="ghost"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
          </Button>
        ) : undefined
      }
    >
      <div className="max-w-xs">
        <Input
          id={`availability-date-${doctorId}`}
          label="Appointment date"
          min={today}
          onChange={(event) => updateDate(event.target.value)}
          type="date"
          value={date}
        />
      </div>
      {!date ? (
        <EmptyState
          description="Select a date to see availability confirmed by the hospital."
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title="Choose an appointment date"
        />
      ) : status === 'loading' ? (
        <div aria-label="Loading availability" className="mt-6 grid gap-3" role="status">
          <Skeleton className="h-5 w-40" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        </div>
      ) : status === 'failed' ? (
        <div className="mt-5">
          <ErrorState
            description={error ?? 'Unable to load availability. Please try again.'}
            onRetry={retryAvailability}
            title="Availability could not be loaded"
          />
        </div>
      ) : data?.onLeave ? (
        <div
          className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
          role="status"
        >
          This doctor is on leave on {data.date}. Choose another date to check
          availability.
        </div>
      ) : data && data.slots.length === 0 ? (
        <EmptyState
          description="There are no appointment slots available for this date."
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title="No slots available"
        />
      ) : data ? (
        <div className="mt-6">
          <p className="mb-3 text-sm font-medium text-slate-700">
            Slots for {data.date}
          </p>
          <SlotSelector
            onSelect={chooseSlot}
            selectedSlot={selectedSlot}
            slots={data.slots}
          />
          {selectedSlot ? (
            <div className="mt-4 grid gap-3">
              <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
                Selected slot: {selectedSlot.replace('-', ' – ')}. This is a
                selection only; it has not been booked.
              </p>
              {onContinueToBooking && selectedSlotDetails ? (
                <Button
                  className="w-full sm:w-auto sm:justify-self-end"
                  onClick={() => {
                    onContinueToBooking({
                      doctorId,
                      appointmentDate: data.date,
                      startTime: selectedSlotDetails.startTime,
                      endTime: selectedSlotDetails.endTime,
                    })
                  }}
                >
                  <CalendarCheck aria-hidden="true" className="size-4" />
                  Continue to booking
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  )
}
