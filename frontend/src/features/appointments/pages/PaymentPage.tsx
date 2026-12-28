import { useEffect, useState } from 'react'
import { ArrowLeft, CreditCard } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { notifications } from '../../../components/common/notifications'
import {
  fetchMyAppointments,
  payForAppointment,
  selectAppointmentState,
} from '../appointmentSlice'
import { PaymentCheckout } from '../components/PaymentCheckout'
import { PaymentSuccess } from '../components/PaymentSuccess'
import type { Appointment } from '../types/appointmentTypes'
import type { PaymentMethod } from '../types/paymentTypes'
import { AppointmentStatus, PaymentStatus } from '../../../types'

function parseAppointmentId(value: string | undefined): number | null {
  if (!value) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function PaymentPage() {
  const { appointmentId: routeId } = useParams()
  const appointmentId = parseAppointmentId(routeId)
  const dispatch = useAppDispatch()
  const state = useAppSelector(selectAppointmentState)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI')
  const [refreshError, setRefreshError] = useState<string | null>(null)

  useEffect(() => {
    if (
      appointmentId !== null &&
      (state.listStatus === 'idle' ||
        (state.listStatus === 'succeeded' && state.statusFilter !== null))
    ) {
      void dispatch(fetchMyAppointments(undefined))
    }
  }, [appointmentId, dispatch, state.listStatus, state.statusFilter])

  if (appointmentId === null) {
    return <Navigate replace to="/patient/appointments" />
  }

  const appointment: Appointment | undefined =
    state.appointments.find((item) => item.id === appointmentId) ??
    (state.selectedAppointment?.id === appointmentId
      ? state.selectedAppointment
      : undefined)
  const payment =
    state.paymentResult?.appointmentId === appointmentId
      ? state.paymentResult
      : null
  const confirmedPayment =
    payment?.status === AppointmentStatus.CONFIRMED &&
    payment.paymentStatus === PaymentStatus.PAID
      ? payment
      : null

  async function confirmPayment() {
    setRefreshError(null)
    try {
      const response = await dispatch(
        payForAppointment({ appointmentId, paymentMethod }),
      ).unwrap()
      if (
        response.status === AppointmentStatus.CONFIRMED &&
        response.paymentStatus === PaymentStatus.PAID
      ) {
        try {
          await dispatch(fetchMyAppointments(undefined)).unwrap()
        } catch {
          setRefreshError(
            'Payment is confirmed, but the appointment details could not be refreshed.',
          )
        }
      } else {
        notifications.info(
          `Payment response received with appointment status ${response.status} and payment status ${response.paymentStatus}.`,
        )
      }
    } catch {
      return
    }
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
            to={`/patient/appointments/${appointmentId}`}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Appointment details
          </Link>
        }
        description={`Appointment #${appointmentId}`}
        eyebrow="PATIENT PORTAL"
        icon={CreditCard}
        title="Payment checkout"
      />
      {refreshError ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          {refreshError}
        </div>
      ) : null}
      {state.paymentError ? (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {state.paymentError.message}
        </div>
      ) : null}
      {!appointment &&
      (state.listStatus === 'idle' || state.listStatus === 'loading') ? (
        <Skeleton aria-label="Loading payment details" className="h-72 rounded-card" />
      ) : !appointment && state.listStatus === 'failed' ? (
        <ErrorState
          description={state.listError?.message ?? 'Unable to load payment details.'}
          onRetry={() => void dispatch(fetchMyAppointments(undefined))}
          title="Appointment could not be loaded"
        />
      ) : appointment ? (
        confirmedPayment ? (
          <PaymentSuccess payment={confirmedPayment} />
        ) : (
          <PaymentCheckout
            appointment={appointment}
            isSubmitting={state.isPaying}
            onConfirm={() => void confirmPayment()}
            onPaymentMethodChange={setPaymentMethod}
            paymentMethod={paymentMethod}
          />
        )
      ) : (
        <EmptyState
          description="This appointment was not found in the patient's appointment list."
          title="Appointment not found"
          action={
            <Link
              className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
              to="/patient/appointments"
            >
              My appointments
            </Link>
          }
        />
      )}
    </div>
  )
}
