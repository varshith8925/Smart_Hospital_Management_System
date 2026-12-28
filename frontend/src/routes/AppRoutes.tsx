import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { Role } from '../types'
import { AdminLayout } from '../components/layouts/AdminLayout'
import { DoctorLayout } from '../components/layouts/DoctorLayout'
import { PatientLayout } from '../components/layouts/PatientLayout'
import {
  doctorNavigation,
  patientNavigation,
} from '../components/layouts/portalNavigation'
import { HomePage } from '../pages/HomePage'
import { PortalPlaceholder } from '../pages/PortalPlaceholder'
import { AuthInitializer } from '../features/auth/components/AuthInitializer'
import { ProtectedRoute } from '../features/auth/routes/ProtectedRoute'
import { PublicRoute } from '../features/auth/routes/PublicRoute'
import { RoleBasedRoute } from '../features/auth/routes/RoleBasedRoute'
import { AuthLoadingScreen } from '../features/auth/components/AuthLoadingScreen'

const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
)
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((module) => ({
    default: module.RegisterPage,
  })),
)
const PatientDashboard = lazy(() =>
  import('../features/patient/pages/PatientDashboard').then((module) => ({
    default: module.PatientDashboard,
  })),
)
const DepartmentsPage = lazy(() =>
  import('../features/patient/pages/DepartmentsPage').then((module) => ({
    default: module.DepartmentsPage,
  })),
)
const DoctorsPage = lazy(() =>
  import('../features/patient/pages/DoctorsPage').then((module) => ({
    default: module.DoctorsPage,
  })),
)
const DoctorDetailsPage = lazy(() =>
  import('../features/patient/pages/DoctorDetailsPage').then((module) => ({
    default: module.DoctorDetailsPage,
  })),
)
const BookingPage = lazy(() =>
  import('../features/appointments/pages/BookingPage').then((module) => ({
    default: module.BookingPage,
  })),
)
const AppointmentsPage = lazy(() =>
  import('../features/appointments/pages/AppointmentsPage').then((module) => ({
    default: module.AppointmentsPage,
  })),
)
const AppointmentDetailsPage = lazy(() =>
  import('../features/appointments/pages/AppointmentDetailsPage').then(
    (module) => ({ default: module.AppointmentDetailsPage }),
  ),
)
const PaymentPage = lazy(() =>
  import('../features/appointments/pages/PaymentPage').then((module) => ({
    default: module.PaymentPage,
  })),
)
const PaymentsPage = lazy(() =>
  import('../features/patient/pages/PaymentsPage').then((module) => ({
    default: module.PaymentsPage,
  })),
)
const ProfilePage = lazy(() =>
  import('../features/profile/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
)
const DoctorDashboard = lazy(() =>
  import('../features/doctor/pages/DoctorDashboard').then((module) => ({
    default: module.DoctorDashboard,
  })),
)
const DoctorAppointmentsPage = lazy(() =>
  import('../features/doctor/pages/DoctorAppointmentsPage').then((module) => ({
    default: module.DoctorAppointmentsPage,
  })),
)
const WorkingHoursPage = lazy(() =>
  import('../features/doctor/pages/WorkingHoursPage').then((module) => ({
    default: module.WorkingHoursPage,
  })),
)
const DoctorLeavesPage = lazy(() =>
  import('../features/doctor/pages/DoctorLeavesPage').then((module) => ({
    default: module.DoctorLeavesPage,
  })),
)
const DoctorPatientHistoryIndexPage = lazy(() =>
  import('../features/doctor/pages/DoctorPatientHistoryIndexPage').then(
    (module) => ({ default: module.DoctorPatientHistoryIndexPage }),
  ),
)
const PatientHistoryPage = lazy(() =>
  import('../features/doctor/pages/PatientHistoryPage').then((module) => ({
    default: module.PatientHistoryPage,
  })),
)
const DoctorPrescriptionsPage = lazy(() =>
  import('../features/prescriptions/pages/DoctorPrescriptionsPage').then(
    (module) => ({ default: module.DoctorPrescriptionsPage }),
  ),
)
const DoctorPrescriptionFormPage = lazy(() =>
  import('../features/prescriptions/pages/DoctorPrescriptionFormPage').then(
    (module) => ({ default: module.DoctorPrescriptionFormPage }),
  ),
)
const PatientPrescriptionsPage = lazy(() =>
  import('../features/prescriptions/pages/PatientPrescriptionsPage').then(
    (module) => ({ default: module.PatientPrescriptionsPage }),
  ),
)
const PatientPrescriptionDetailsPage = lazy(() =>
  import(
    '../features/prescriptions/pages/PatientPrescriptionDetailsPage'
  ).then((module) => ({ default: module.PatientPrescriptionDetailsPage })),
)
const AdminDashboardPage = lazy(() =>
  import('../features/admin/pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)
const AdminDoctorsPage = lazy(() =>
  import('../features/admin/pages/AdminDoctorsPage').then((module) => ({
    default: module.AdminDoctorsPage,
  })),
)
const AdminDoctorCreatePage = lazy(() =>
  import('../features/admin/pages/AdminDoctorCreatePage').then((module) => ({
    default: module.AdminDoctorCreatePage,
  })),
)
const AdminLeavesPage = lazy(() =>
  import('../features/admin/pages/AdminLeavesPage').then((module) => ({
    default: module.AdminLeavesPage,
  })),
)
const AdminAppointmentReschedulePage = lazy(() =>
  import('../features/admin/pages/AdminAppointmentReschedulePage').then(
    (module) => ({ default: module.AdminAppointmentReschedulePage }),
  ),
)

function AppRoutes() {
  return (
    <>
      <AuthInitializer />
      <Suspense fallback={<AuthLoadingScreen />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
          <Route element={<RoleBasedRoute allowedRoles={[Role.PATIENT]} />}>
            <Route path="/patient" element={<PatientLayout />}>
              <Route index element={<Navigate replace to="dashboard" />} />
              <Route path="dashboard" element={<PatientDashboard />} />
              <Route path="departments" element={<DepartmentsPage />} />
              <Route path="doctors" element={<DoctorsPage />} />
              <Route path="doctors/:doctorId" element={<DoctorDetailsPage />} />
              <Route path="booking" element={<BookingPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route
                path="appointments/:appointmentId"
                element={<AppointmentDetailsPage />}
              />
              <Route
                path="appointments/:appointmentId/payment"
                element={<PaymentPage />}
              />
              <Route
                path="prescriptions"
                element={<PatientPrescriptionsPage />}
              />
              <Route
                path="prescriptions/:prescriptionId"
                element={<PatientPrescriptionDetailsPage />}
              />
              <Route
                path="payments"
                element={<PaymentsPage />}
              />
              <Route path="my-profile" element={<ProfilePage />} />
              <Route
                path="find-doctors"
                element={<Navigate replace to="/patient/doctors" />}
              />
              {patientNavigation
                .filter(
                  ({ path }) =>
                    path.length > 0 &&
                    path !== 'dashboard' &&
                    path !== 'departments' &&
                    path !== 'doctors' &&
                    path !== 'appointments' &&
                    path !== 'payments' &&
                    path !== 'prescriptions' &&
                    path !== 'my-profile',
                )
                .map(({ label, path }) => (
                  <Route
                    element={<PortalPlaceholder title={label} />}
                    key={path}
                    path={path}
                  />
                ))}
              <Route
                path="*"
                element={<PortalPlaceholder title="Page not found" />}
              />
            </Route>
          </Route>
          <Route element={<RoleBasedRoute allowedRoles={[Role.DOCTOR]} />}>
            <Route path="/doctor" element={<DoctorLayout />}>
              <Route index element={<Navigate replace to="dashboard" />} />
              <Route path="dashboard" element={<DoctorDashboard />} />
              <Route
                path="appointments"
                element={<DoctorAppointmentsPage />}
              />
              <Route path="working-hours" element={<WorkingHoursPage />} />
              <Route path="leaves" element={<DoctorLeavesPage />} />
              <Route
                path="patient-history"
                element={<DoctorPatientHistoryIndexPage />}
              />
              <Route
                path="patients/:patientId/history"
                element={<PatientHistoryPage />}
              />
              <Route
                path="prescriptions"
                element={<DoctorPrescriptionsPage />}
              />
              <Route
                path="prescriptions/new"
                element={<DoctorPrescriptionFormPage />}
              />
              <Route path="my-profile" element={<ProfilePage />} />
              {doctorNavigation
                .filter(
                  ({ path }) =>
                    path.length > 0 &&
                    ![
                      'dashboard',
                      'appointments',
                      'working-hours',
                      'leaves',
                      'patient-history',
                      'prescriptions',
                      'my-profile',
                    ].includes(path),
                )
                .map(({ label, path }) => (
                  <Route
                    element={<PortalPlaceholder title={label} />}
                    key={path}
                    path={path}
                  />
                ))}
              <Route
                path="*"
                element={<PortalPlaceholder title="Page not found" />}
              />
            </Route>
          </Route>
          <Route element={<RoleBasedRoute allowedRoles={[Role.ADMIN]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate replace to="dashboard" />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="doctors" element={<AdminDoctorsPage />} />
              <Route
                path="doctors/new"
                element={<AdminDoctorCreatePage />}
              />
              <Route
                path="leave-management"
                element={<AdminLeavesPage />}
              />
              <Route
                path="appointments/reschedule"
                element={<AdminAppointmentReschedulePage />}
              />
              <Route
                path="settings"
                element={<ProfilePage />}
              />
              <Route
                path="*"
                element={<PortalPlaceholder title="Page not found" />}
              />
            </Route>
          </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default AppRoutes
