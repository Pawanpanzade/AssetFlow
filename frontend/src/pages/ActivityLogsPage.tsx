import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import * as activityLogService from '@/services/activityLog.service'
import type { ActivityLog } from '@/services/activityLog.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function ActivityLogsPage() {
  const [filters, setFilters] = useState({ userSearch: '', action: '', targetType: '', from: '', to: '', sort: 'newest' })
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['activity-logs', filters],
    queryFn: () => activityLogService.listActivityLogs(filters),
    refetchOnMount: 'always',
  })

  const columns: DataTableColumn<ActivityLog>[] = [
    { key: 'action', header: 'Action', render: (l) => l.action },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) => (l.actor ? `${l.actor.firstName} ${l.actor.lastName}` : 'System / anonymous'),
    },
    { key: 'targetType', header: 'Target', render: (l) => l.targetType },
    { key: 'changes', header: 'Changes', render: (l) => l.before || l.after ? JSON.stringify({ before: l.before, after: l.after }) : '—' },
    { key: 'when', header: 'When', render: (l) => new Date(l.createdAt).toLocaleString() },
  ]

  return (
    <div>
      <PageHeader title="Activity Logs" description="System-wide audit trail" />
      <div className="mb-4 grid gap-2 md:grid-cols-6">
        <Input placeholder="User name or email" value={filters.userSearch} onChange={(e) => setFilters({ ...filters, userSearch: e.target.value })} />
        <Input placeholder="Action" value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} />
        <Input placeholder="Target type" value={filters.targetType} onChange={(e) => setFilters({ ...filters, targetType: e.target.value })} />
        <Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        <Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        <Button variant="outline" onClick={() => setFilters({ userSearch: '', action: '', targetType: '', from: '', to: '', sort: 'newest' })}>Clear</Button>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>Refresh</Button>
      </div>
      {isError && (
        <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          Unable to load activity logs: {error instanceof Error ? error.message : 'Please try again.'}
        </div>
      )}
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(l) => l._id} />
    </div>
  )
}
