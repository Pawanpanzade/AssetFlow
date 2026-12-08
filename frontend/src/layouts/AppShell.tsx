import {
  Boxes,
  Building2,
  CalendarClock,
  ClipboardCheck,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Repeat,
  Search,
  ShieldCheck,
  Undo2,
  UserCog,
  Users,
  Wrench,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { NotificationsBell } from '@/components/NotificationsBell'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  permission?: string
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-assets', label: 'My Assets', icon: PackageCheck },
  { to: '/departments', label: 'Departments', icon: Building2, permission: 'departments:view' },
  { to: '/employees', label: 'Employee Directory', icon: Users, permission: 'users:view_directory' },
  { to: '/roles', label: 'Roles & Permissions', icon: ShieldCheck, permission: 'roles:manage' },
  { to: '/asset-categories', label: 'Asset Categories', icon: Boxes, permission: 'categories:view' },
  { to: '/assets', label: 'Assets', icon: Boxes, permission: 'assets:view' },
  { to: '/allocations', label: 'Allocations', icon: UserCog, permission: 'allocations:view' },
  { to: '/transfers', label: 'Transfers', icon: Repeat, permission: 'transfers:view' },
  { to: '/returns', label: 'Returns', icon: Undo2, permission: 'returns:view' },
  { to: '/bookings', label: 'Resource Booking', icon: CalendarClock, permission: 'bookings:view' },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench, permission: 'maintenance:view' },
  { to: '/audits', label: 'Audits', icon: ClipboardCheck, permission: 'audits:view' },
  { to: '/activity-logs', label: 'Activity Logs', icon: History, permission: 'activity_logs:view' },
  { to: '/requests', label: 'Requests', icon: ClipboardCheck, permission: 'approvals:view' },
  { to: '/borrowings', label: 'Borrowing', icon: Repeat, permission: 'assets:view' },
]

function hasPermission(userPermissions: string[], required?: string): boolean {
  if (!required) return true
  return userPermissions.includes('*') || userPermissions.includes(required)
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const permissions = user?.role.permissions ?? []

  function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`)
    }
  }

  return (
    <div className="flex min-h-svh">
      <aside
        className={cn(
          'flex flex-col border-r bg-card transition-all',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <Button variant="ghost" size="icon-sm" onClick={() => setCollapsed((c) => !c)}>
            <Menu className="size-4" />
          </Button>
          {!collapsed && <span className="font-semibold">AssetFlow</span>}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {NAV_ITEMS.filter((item) => hasPermission(permissions, item.permission)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
                  isActive && 'bg-accent font-medium',
                )
              }
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t p-2">
          <Button variant="ghost" className="w-full justify-start gap-3" onClick={() => logout()}>
            <LogOut className="size-4" />
            {!collapsed && <span>Log out</span>}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
          <form onSubmit={onSearchSubmit} className="flex max-w-sm flex-1 items-center gap-2">
            <Search className="size-4 text-muted-foreground" />
            <Input
              placeholder="Search assets, employees, departments…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8"
            />
          </form>

          <div className="flex items-center gap-3">
            <NotificationsBell />
            <div className="text-right text-sm">
              <div className="font-medium">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="text-xs text-muted-foreground">{user?.role.displayName}</div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
