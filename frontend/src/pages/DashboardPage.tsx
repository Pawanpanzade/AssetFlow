import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import * as dashboardService from '@/services/dashboard.service'

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2']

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
      <PageHeader title={`Welcome, ${user?.firstName}`} description={user?.role.displayName} />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Total Assets" value={kpis?.totalAssets ?? 0} />
        <KpiCard label="Available" value={kpis?.availableAssets ?? 0} />
        <KpiCard label="Allocated" value={kpis?.allocatedAssets ?? 0} />
        <KpiCard label="Maintenance Today" value={kpis?.maintenanceToday ?? 0} />
        <KpiCard label="Active Bookings" value={kpis?.activeBookings ?? 0} />
        <KpiCard label="Pending Transfers" value={kpis?.pendingTransfers ?? 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assets by category</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart width={480} height={280} data={byCategory ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} />
              <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assets by status</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <PieChart width={360} height={280}>
              <Pie data={byStatus ?? []} dataKey="count" nameKey="status" outerRadius={100} label>
                {(byStatus ?? []).map((entry, index) => (
                  <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
