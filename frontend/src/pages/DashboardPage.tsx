import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import * as dashboardService from '@/services/dashboard.service'

const STATUS_STYLES: Record<string, { bar: string; label: string }> = {
  available: { bar: 'bg-emerald-500', label: 'Available' },
  allocated: { bar: 'bg-blue-600', label: 'Allocated' },
  reserved: { bar: 'bg-amber-500', label: 'Reserved' },
  under_maintenance: { bar: 'bg-orange-500', label: 'Maintenance' },
  lost: { bar: 'bg-red-600', label: 'Lost' },
  retired: { bar: 'bg-slate-500', label: 'Retired' },
  disposed: { bar: 'bg-slate-800', label: 'Disposed' },
}

function KpiCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-2xl font-semibold">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const { user } = useAuth()

  const { data: kpis } = useQuery({ queryKey: ['dashboard-kpis'], queryFn: dashboardService.fetchKpis })
  const { data: byCategory } = useQuery({
    queryKey: ['report-by-category'],
    queryFn: dashboardService.fetchByCategoryReport,
  })
  const { data: byStatus } = useQuery({
    queryKey: ['report-by-status'],
    queryFn: dashboardService.fetchByStatusReport,
  })

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.firstName}`}
        description={user?.role.displayName}
        action={
          user?.role.name === 'admin' ? (
            <Button type="button" onClick={() => void dashboardService.downloadPdfReport()}>
              <Download className="mr-2 h-4 w-4" /> Download report
            </Button>
          ) : undefined
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-8">
        <KpiCard label="Total Assets" value={kpis?.totalAssets ?? 0} />
        <KpiCard label="Available" value={kpis?.availableAssets ?? 0} />
        <KpiCard label="Allocated" value={kpis?.allocatedAssets ?? 0} />
        <KpiCard label="Maintenance Today" value={kpis?.maintenanceToday ?? 0} />
        <KpiCard label="Active Bookings" value={kpis?.activeBookings ?? 0} />
        <KpiCard label="Pending Transfers" value={kpis?.pendingTransfers ?? 0} />
        <KpiCard label="Pending Approvals" value={kpis?.pendingApprovals ?? 0} />
        <KpiCard label="Pending Borrowing" value={kpis?.pendingBorrowings ?? 0} />
        <KpiCard label="Overdue Borrowing" value={kpis?.overdueBorrowings ?? 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assets by category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(byCategory ?? []).map((item) => {
              const maximum = Math.max(...(byCategory ?? []).map((entry) => entry.count), 1)
              return (
                <div key={item.category}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{item.category}</span>
                    <span className="tabular-nums text-muted-foreground">{item.count}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                    <div className="h-full bg-blue-600" style={{ width: `${(item.count / maximum) * 100}%` }} />
                  </div>
                </div>
              )
            })}
            {(byCategory ?? []).length === 0 && <p className="text-sm text-muted-foreground">No asset categories found.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assets by status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {(byStatus ?? []).map((item) => {
                const style = STATUS_STYLES[item.status] ?? { bar: 'bg-slate-600', label: item.status }
                return (
                  <div key={item.status} className="flex items-center justify-between rounded-md border px-3 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className={`h-3 w-3 rounded-sm ${style.bar}`} />
                      <span>{style.label}</span>
                    </div>
                    <span className="text-xl font-semibold tabular-nums">{item.count}</span>
                  </div>
                )
              })}
            </div>
            {(byStatus ?? []).length === 0 && <p className="text-sm text-muted-foreground">No assets have been registered.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
