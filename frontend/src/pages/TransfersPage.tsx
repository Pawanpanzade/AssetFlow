import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import * as transferService from '@/services/transfer.service'
import type { TransferRequest } from '@/services/transfer.service'

function statusVariant(status: string) {
  if (status === 'completed') return 'default'
  if (status === 'rejected') return 'destructive'
  return 'secondary'
}

export function TransfersPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canApprove = user?.role.permissions.includes('*') || user?.role.permissions.includes('transfers:approve')

  const { data, isLoading } = useQuery({
    queryKey: ['transfers'],
    queryFn: () => transferService.listTransfers(),
  })

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'approved' | 'rejected' }) =>
      transferService.decideTransfer(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transfers'] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      queryClient.invalidateQueries({ queryKey: ['allocations'] })
      toast.success('Transfer request updated')
    },
    onError: () => toast.error('Could not update transfer request'),
  })

  const columns: DataTableColumn<TransferRequest>[] = [
    { key: 'asset', header: 'Asset', render: (t) => t.asset ? `${t.asset.assetTag} — ${t.asset.name}` : 'Unknown asset' },
    { key: 'from', header: 'From', render: (t) => t.fromEmployee ? `${t.fromEmployee.firstName} ${t.fromEmployee.lastName}` : 'Unknown user' },
    { key: 'to', header: 'To', render: (t) => t.toEmployee ? `${t.toEmployee.firstName} ${t.toEmployee.lastName}` : 'Unknown user' },
    { key: 'reason', header: 'Reason', render: (t) => t.reason || '—' },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <Badge variant={statusVariant(t.status)}>{t.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (t) =>
        t.status === 'pending' && canApprove ? (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => decideMutation.mutate({ id: t._id, decision: 'approved' })}>
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => decideMutation.mutate({ id: t._id, decision: 'rejected' })}
            >
              Reject
            </Button>
          </div>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Transfer Requests"
        description="Request transfer from an asset's allocated-assets page; approvals happen here"
      />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(t) => t._id} />
    </div>
  )
}
