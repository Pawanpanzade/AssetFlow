import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import * as maintenanceService from '@/services/maintenance.service'
import type { MaintenanceRequest } from '@/services/maintenance.service'

function statusVariant(status: string) {
  if (status === 'resolved') return 'default'
  if (status === 'rejected') return 'destructive'
  return 'secondary'
}

export function MaintenancePage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = user?.role.permissions.includes('*') || user?.role.permissions.includes('maintenance:manage')
  const [technicianInput, setTechnicianInput] = useState<Record<string, string>>({})

  const { data, isLoading } = useQuery({
    queryKey: ['maintenance'],
    queryFn: () => maintenanceService.listMaintenance(),
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['maintenance'] })
    queryClient.invalidateQueries({ queryKey: ['assets'] })
  }

  const decideMutation = useMutation({
    mutationFn: ({ id, decision, tech }: { id: string; decision: 'approved' | 'rejected'; tech?: string }) =>
      maintenanceService.decideMaintenance(id, decision, tech),
    onSuccess: () => {
      invalidate()
      toast.success('Request updated')
    },
    onError: () => toast.error('Could not update request'),
  })

  const progressMutation = useMutation({
    mutationFn: maintenanceService.progressMaintenance,
    onSuccess: () => {
      invalidate()
      toast.success('Marked in progress')
    },
  })

  const resolveMutation = useMutation({
    mutationFn: (id: string) => maintenanceService.resolveMaintenance(id),
    onSuccess: () => {
      invalidate()
      toast.success('Marked resolved')
    },
  })

  const columns: DataTableColumn<MaintenanceRequest>[] = [
    { key: 'asset', header: 'Asset', render: (m) => m.asset ? `${m.asset.assetTag} — ${m.asset.name}` : 'Unknown asset' },
    { key: 'issue', header: 'Issue', render: (m) => m.issueDescription },
    { key: 'requestedBy', header: 'Requested by', render: (m) => m.requestedBy ? `${m.requestedBy.firstName} ${m.requestedBy.lastName}` : 'Unknown user' },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <Badge variant={statusVariant(m.status)}>{m.status.replace('_', ' ')}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (m) => {
        if (!canManage) return null
        if (m.status === 'requested') {
          return (
            <div className="flex gap-2">
              <Input
                placeholder="Technician"
                className="h-8 w-32"
                value={technicianInput[m._id] ?? ''}
                onChange={(e) => setTechnicianInput((prev) => ({ ...prev, [m._id]: e.target.value }))}
              />
              <Button
                size="sm"
                onClick={() =>
                  decideMutation.mutate({ id: m._id, decision: 'approved', tech: technicianInput[m._id] })
                }
              >
                Approve
              </Button>
              <Button size="sm" variant="outline" onClick={() => decideMutation.mutate({ id: m._id, decision: 'rejected' })}>
                Reject
              </Button>
            </div>
          )
        }
        if (m.status === 'approved') {
          return (
            <Button size="sm" onClick={() => progressMutation.mutate(m._id)}>
              Start work
            </Button>
          )
        }
        if (m.status === 'in_progress') {
          return (
            <Button size="sm" onClick={() => resolveMutation.mutate(m._id)}>
              Mark resolved
            </Button>
          )
        }
        return null
      },
    },
  ]

  return (
    <div>
      <PageHeader title="Maintenance Requests" description="Report issues from My Assets; workflow managed here" />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(m) => m._id} />
    </div>
  )
}
