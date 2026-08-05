import { useQuery } from '@tanstack/react-query'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import * as activityLogService from '@/services/activityLog.service'
import type { ActivityLog } from '@/services/activityLog.service'

export function ActivityLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['activity-logs'],
    queryFn: () => activityLogService.listActivityLogs(),
  })

  const columns: DataTableColumn<ActivityLog>[] = [
    { key: 'action', header: 'Action', render: (l) => l.action },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) => (l.actor ? `${l.actor.firstName} ${l.actor.lastName}` : 'System / anonymous'),
    },
    { key: 'targetType', header: 'Target', render: (l) => l.targetType },
    { key: 'when', header: 'When', render: (l) => new Date(l.createdAt).toLocaleString() },
  ]

  return (
    <div>
      <PageHeader title="Activity Logs" description="System-wide audit trail" />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(l) => l._id} />
    </div>
  )
}
