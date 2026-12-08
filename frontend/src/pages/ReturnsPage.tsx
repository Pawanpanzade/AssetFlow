import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import * as returnService from '@/services/return.service'
import type { AssetReturn } from '@/services/return.service'

function statusVariant(status: string) {
  if (status === 'completed') return 'default'
  if (status === 'rejected') return 'destructive'
  return 'secondary'
}

export function ReturnsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canApprove = user?.role.permissions.includes('*') || user?.role.permissions.includes('returns:approve')

  const { data, isLoading } = useQuery({ queryKey: ['returns'], queryFn: () => returnService.listReturns() })

  const decideMutation = useMutation({
    mutationFn: ({ id, decision, condition }: { id: string; decision: 'approved' | 'rejected'; condition?: string }) =>
      returnService.decideReturn(id, decision, condition),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['returns'] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      toast.success('Return request updated')
    },
    onError: () => toast.error('Could not update return request'),
  })

  const columns: DataTableColumn<AssetReturn>[] = [
    { key: 'asset', header: 'Asset', render: (r) => r.asset ? `${r.asset.assetTag} — ${r.asset.name}` : 'Unknown asset' },
    { key: 'employee', header: 'Employee', render: (r) => r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : 'Unknown user' },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || '—' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (r) =>
        r.status === 'pending' && canApprove ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => decideMutation.mutate({ id: r._id, decision: 'approved', condition: 'good' })}
            >
              Approve (good)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => decideMutation.mutate({ id: r._id, decision: 'approved', condition: 'damaged' })}
            >
              Approve (damaged)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => decideMutation.mutate({ id: r._id, decision: 'rejected' })}
            >
              Reject
            </Button>
          </div>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader title="Asset Returns" description="Initiate returns from My Assets; approvals happen here" />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(r) => r._id} />
    </div>
  )
}
