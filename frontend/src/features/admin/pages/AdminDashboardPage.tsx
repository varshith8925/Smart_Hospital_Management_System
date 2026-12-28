import { useEffect } from 'react'
import {
  Activity,
  CalendarDays,
  RefreshCw,
  Stethoscope,
  UserRound,
  UsersRound,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { Button, Card, EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { useTheme } from '../../../context/theme'
import { formatCurrency } from '../../../utils/formatCurrency'
import { AdminKpiCard } from '../components/AdminKpiCard'
import {
  fetchAdminDashboard,
  selectAdminDashboard,
} from '../adminSlice'

function numberLabel(value: number): string {
  return value.toLocaleString('en-IN')
}

export function AdminDashboardPage() {
  const dispatch = useAppDispatch()
  const dashboard = useAppSelector(selectAdminDashboard)
  const { theme } = useTheme()

  useEffect(() => {
    if (dashboard.status === 'idle') {
      void dispatch(fetchAdminDashboard(undefined))
    }
  }, [dashboard.status, dispatch])

  const chartText = theme === 'dark' ? '#cbd5e1' : '#64748b'
  const chartGrid = theme === 'dark' ? '#334155' : '#e2e8f0'
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#1b2a3d' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`,
    borderRadius: '12px',
    color: theme === 'dark' ? '#f1f5f9' : '#172033',
  }

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Button
            disabled={dashboard.status === 'loading'}
            onClick={() => void dispatch(fetchAdminDashboard(true))}
            variant="secondary"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${dashboard.status === 'loading' ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        }
        description="Operational metrics and visit data returned by the hospital."
        eyebrow="SUPER ADMIN PORTAL"
        icon={Activity}
        title="Hospital dashboard"
      />

      {dashboard.status === 'loading' || dashboard.status === 'idle' ? (
        <>
          <div
            aria-label="Loading dashboard summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
            role="status"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton className="h-28 rounded-card" key={index} />
            ))}
          </div>
          <div className="grid min-w-0 gap-5 xl:grid-cols-2">
            <Skeleton className="h-80 rounded-card" />
            <Skeleton className="h-80 rounded-card" />
          </div>
        </>
      ) : dashboard.status === 'failed' || !dashboard.data ? (
        <ErrorState
          description={
            dashboard.error?.message ??
            'Unable to load the dashboard summary.'
          }
          onRetry={() => void dispatch(fetchAdminDashboard(true))}
          title="Dashboard summary could not be loaded"
        />
      ) : (
        <>
          <section
            aria-label="Hospital key performance indicators"
            className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            <AdminKpiCard
              icon={Stethoscope}
              label="Total doctors"
              value={numberLabel(dashboard.data.totalDoctors)}
            />
            <AdminKpiCard
              icon={UsersRound}
              label="Total patients"
              value={numberLabel(dashboard.data.totalPatients)}
            />
            <AdminKpiCard
              icon={CalendarDays}
              label="Total appointments"
              value={numberLabel(dashboard.data.totalAppointments)}
            />
            <AdminKpiCard
              icon={UserRound}
              label="Pending leave requests"
              value={numberLabel(dashboard.data.pendingLeaveRequests)}
            />
            <AdminKpiCard
              icon={Wallet}
              label="Total revenue"
              value={formatCurrency(dashboard.data.totalRevenue)}
            />
          </section>

          <div className="grid min-w-0 gap-5 xl:grid-cols-2">
            <Card
              description="Visits by department returned in the dashboard summary."
              title="Visits by department"
            >
              {dashboard.data.visitsByDepartment.length === 0 ? (
                <EmptyState
                  description="No department visit data was returned."
                  title="No department visits"
                />
              ) : (
                <div
                  aria-label="Visits by department chart"
                  className="h-72 min-w-0 w-full"
                  role="img"
                >
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <BarChart
                      data={dashboard.data.visitsByDepartment}
                      margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid
                        stroke={chartGrid}
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        axisLine={false}
                        dataKey="departmentName"
                        tick={{ fill: chartText, fontSize: 12 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tick={{ fill: chartText, fontSize: 12 }}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar
                        dataKey="visitCount"
                        fill="#27988f"
                        name="Visits"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card
              description="Visits by doctor returned in the dashboard summary."
              title="Visits by doctor"
            >
              {dashboard.data.visitsByDoctor.length === 0 ? (
                <EmptyState
                  description="No doctor visit data was returned."
                  title="No doctor visits"
                />
              ) : (
                <div
                  aria-label="Visits by doctor chart"
                  className="h-72 min-w-0 w-full"
                  role="img"
                >
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <BarChart
                      data={dashboard.data.visitsByDoctor}
                      margin={{ top: 8, right: 12, left: 0, bottom: 32 }}
                    >
                      <CartesianGrid
                        stroke={chartGrid}
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        angle={-15}
                        axisLine={false}
                        dataKey="doctorName"
                        height={52}
                        interval={0}
                        textAnchor="end"
                        tick={{ fill: chartText, fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tick={{ fill: chartText, fontSize: 12 }}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar
                        dataKey="visitCount"
                        fill="#27988f"
                        name="Visits"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
