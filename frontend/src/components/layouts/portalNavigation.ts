import {
  Activity,
  Building2,
  CalendarDays,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Settings,
  Stethoscope,
  UserRound,
  UsersRound,
} from 'lucide-react'
import type { PortalNavItem } from './PortalLayout'

export const patientNavigation: PortalNavItem[] = [
  { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { label: 'Departments', path: 'departments', icon: Building2 },
  { label: 'Find Doctors', path: 'doctors', icon: Stethoscope },
  { label: 'Appointments', path: 'appointments', icon: CalendarDays },
  { label: 'Prescriptions', path: 'prescriptions', icon: FileText },
  { label: 'Payments', path: 'payments', icon: CreditCard },
  { label: 'My Profile', path: 'my-profile', icon: UserRound },
]

export const doctorNavigation: PortalNavItem[] = [
  { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { label: 'My Appointments', path: 'appointments', icon: CalendarDays },
  { label: 'Working Hours', path: 'working-hours', icon: Activity },
  { label: 'Leave Requests', path: 'leaves', icon: ClipboardList },
  { label: 'Patient History', path: 'patient-history', icon: UsersRound },
  { label: 'Prescriptions', path: 'prescriptions', icon: FileText },
  { label: 'My Profile', path: 'my-profile', icon: UserRound },
]

export const adminNavigation: PortalNavItem[] = [
  { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { label: 'Doctors', path: 'doctors', icon: Stethoscope },
  { label: 'Leave Management', path: 'leave-management', icon: ClipboardList },
  {
    label: 'Appointment Rescheduling',
    path: 'appointments/reschedule',
    icon: CalendarClock,
  },
  { label: 'Settings', path: 'settings', icon: Settings },
]
