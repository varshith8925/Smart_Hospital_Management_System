import {
  Activity,
  ChevronLeft,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  type Location,
} from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { notifications } from '../common/notifications'
import { Avatar, Button, Dropdown } from '../ui'
import { ThemeToggle } from '../common/ThemeToggle'
import { getAuthErrorMessage } from '../../features/auth/authErrors'
import {
  logoutUser,
  selectAuthLoading,
  selectAuthUser,
} from '../../features/auth/authSlice'

export interface PortalNavItem {
  label: string
  path: string
  icon: LucideIcon
}

interface PortalLayoutProps {
  title: string
  basePath: '/patient' | '/doctor' | '/admin'
  navigation: PortalNavItem[]
}

const portalDescriptions: Record<PortalLayoutProps['basePath'], string> = {
  '/patient': 'Your care, all in one place',
  '/doctor': 'Your clinical workspace',
  '/admin': 'Hospital operations',
}

export function Breadcrumbs({
  location,
  basePath,
  navigation,
}: {
  location: Location
  basePath: PortalLayoutProps['basePath']
  navigation: PortalNavItem[]
}) {
  const currentItem = navigation.find(
    (item) =>
      location.pathname === `${basePath}/${item.path}` ||
      location.pathname.startsWith(`${basePath}/${item.path}/`),
  )
  const currentLabel = currentItem?.label ?? 'Dashboard'

  return (
    <nav aria-label="Breadcrumb" className="hidden text-xs text-slate-500 sm:block">
      <ol className="flex items-center gap-2">
        <li>
          <Link className="hover:text-brand-800" to={basePath}>
            {basePath.slice(1).replace(/^\w/, (letter) => letter.toUpperCase())}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="font-medium text-slate-700">
          {currentLabel}
        </li>
      </ol>
    </nav>
  )
}

export function Sidebar({
  title,
  description,
  navigation,
  collapsed,
  onNavigate,
}: {
  title: string
  description: string
  navigation: PortalNavItem[]
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <>
      <Link
        className={`flex min-h-[76px] items-center gap-3 border-b border-slate-100 px-5 ${collapsed ? 'justify-center px-2' : ''}`}
        onClick={onNavigate}
        to="/"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white">
          <Activity aria-hidden="true" className="size-5" />
        </span>
        {!collapsed ? (
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-navy-950">
              Smart Hospital
            </span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">{title}</span>
          </span>
        ) : null}
      </Link>
      {!collapsed ? (
        <div className="px-5 pb-2 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
        </div>
      ) : (
        <div className="h-6" />
      )}
      <nav aria-label={`${title} navigation`} className="grid gap-1 px-3">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            aria-label={label}
            className={({ isActive }) =>
              `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${collapsed ? 'justify-center px-0' : ''} ${
                isActive
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-navy-950'
              }`
            }
            end={path === ''}
            key={label}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            to={path ? path : '.'}
          >
            <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.8} />
            {!collapsed ? <span className="truncate">{label}</span> : null}
          </NavLink>
        ))}
      </nav>
      {!collapsed ? (
        <div className="mx-4 mt-auto mb-4 rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-700">Need assistance?</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
      ) : null}
    </>
  )
}

export function Navbar({
  title,
  basePath,
  navigation,
  onOpenMobileMenu,
  collapsed,
  onToggleSidebar,
}: {
  title: string
  basePath: PortalLayoutProps['basePath']
  navigation: PortalNavItem[]
  onOpenMobileMenu: () => void
  collapsed: boolean
  onToggleSidebar: () => void
}) {
  const location = useLocation()
  const user = useAppSelector(selectAuthUser)
  const isLoading = useAppSelector(selectAuthLoading)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const profilePath = basePath === '/admin' ? 'settings' : 'my-profile'

  const handleLogout = () => {
    void dispatch(logoutUser())
      .unwrap()
      .then(() => notifications.success('You have been logged out.'))
      .catch((error: unknown) => {
        notifications.error(getAuthErrorMessage(error))
      })
      .finally(() => navigate('/login', { replace: true }))
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            aria-label="Open navigation"
            className="lg:hidden"
            iconOnly
            onClick={onOpenMobileMenu}
            variant="ghost"
          >
            <Menu aria-hidden="true" className="size-5" />
          </Button>
          <Button
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex"
            iconOnly
            onClick={onToggleSidebar}
            variant="ghost"
          >
            <ChevronLeft
              aria-hidden="true"
              className={`size-5 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            />
          </Button>
          <div className="min-w-0">
            <Breadcrumbs
              basePath={basePath}
              location={location}
              navigation={navigation}
            />
            <h1 className="truncate text-sm font-semibold text-navy-950 sm:mt-1 sm:text-base">
              {title}
            </h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Button
            aria-label="Notifications (placeholder)"
            iconOnly
            variant="ghost"
          >
            <Activity aria-hidden="true" className="size-5" />
          </Button>
          <div className="mx-1 hidden h-8 w-px bg-slate-200 sm:block" />
          <Dropdown
            label={
              <span className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-slate-50">
                <Avatar name={user?.name ?? 'Account'} size="sm" />
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-slate-800">
                    {user?.name ?? 'Account'}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    {user?.role ?? title}
                  </span>
                </span>
              </span>
            }
          >
            <Link
              className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              to={`${basePath}/${profilePath}`}
            >
              {basePath === '/admin' ? 'Settings' : 'My profile'}
            </Link>
            <button
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
              disabled={isLoading}
              onClick={handleLogout}
              type="button"
            >
              <LogOut aria-hidden="true" className="size-4" />
              {isLoading ? 'Signing out…' : 'Sign out'}
            </button>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}

export function MainContent({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {children}
    </main>
  )
}

export function MobileNavigation({
  open,
  onClose,
  title,
  navigation,
  description,
}: {
  open: boolean
  onClose: () => void
  title: string
  navigation: PortalNavItem[]
  description: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <button
        aria-label="Close navigation"
        className="absolute inset-0 bg-slate-950/40"
        onClick={onClose}
        type="button"
      />
      <aside className="absolute inset-y-0 left-0 flex w-[min(84vw,300px)] flex-col bg-white shadow-xl">
        <Button
          aria-label="Close navigation"
          className="absolute right-3 top-4 z-10"
          iconOnly
          onClick={onClose}
          variant="ghost"
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
        <Sidebar
          collapsed={false}
          description={description}
          navigation={navigation}
          onNavigate={onClose}
          title={title}
        />
      </aside>
    </div>
  )
}

export function PortalLayout({
  title,
  basePath,
  navigation,
}: PortalLayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const currentItem = navigation.find(
    (item) =>
      location.pathname === `${basePath}/${item.path}` ||
      location.pathname.startsWith(`${basePath}/${item.path}/`),
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex ${collapsed ? 'w-[76px]' : 'w-[264px]'}`}
      >
        <Sidebar
          collapsed={collapsed}
          description={portalDescriptions[basePath]}
          navigation={navigation}
          title={title}
        />
      </aside>
      <MobileNavigation
        description={portalDescriptions[basePath]}
        navigation={navigation}
        onClose={() => setMobileOpen(false)}
        open={mobileOpen}
        title={title}
      />
      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]'}`}>
        <Navbar
          basePath={basePath}
          collapsed={collapsed}
          navigation={navigation}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onToggleSidebar={() => setCollapsed((value) => !value)}
          title={currentItem?.label ?? 'Dashboard'}
        />
        <MainContent>
          <Outlet />
        </MainContent>
      </div>
    </div>
  )
}

