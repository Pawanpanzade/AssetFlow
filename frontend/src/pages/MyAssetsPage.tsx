import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { getErrorMessage } from '@/lib/errorMessage'
import * as allocationService from '@/services/allocation.service'
import type { Allocation } from '@/services/allocation.service'
import * as maintenanceService from '@/services/maintenance.service'
import * as returnService from '@/services/return.service'
import * as transferService from '@/services/transfer.service'
import * as userService from '@/services/user.service'

type DialogMode = 'transfer' | 'return' | 'maintenance' | null

export function MyAssetsPage() {
  const queryClient = useQueryClient()
  const [dialogMode, setDialogMode] = useState<DialogMode>(null)
  const [activeAsset, setActiveAsset] = useState<Allocation | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['allocations', 'mine'],
    queryFn: allocationService.listMyAllocations,
  })

  const { data: users } = useQuery({ queryKey: ['users', ''], queryFn: () => userService.listUsers({}) })

  const transferForm = useForm<{ toEmployeeId: string; reason: string }>({
    defaultValues: { toEmployeeId: '', reason: '' },
  })
  const returnForm = useForm<{ reason: string }>({ defaultValues: { reason: '' } })
  const maintenanceForm = useForm<{ issueDescription: string }>({ defaultValues: { issueDescription: '' } })

  function closeDialog() {
    setDialogMode(null)
    setActiveAsset(null)
    transferForm.reset()
    returnForm.reset()
    maintenanceForm.reset()
  }

  const transferMutation = useMutation({
    mutationFn: (v: { toEmployeeId: string; reason: string }) => {
      if (!activeAsset?.asset) return Promise.reject(new Error('This allocation has no associated asset'))
      return transferService.requestTransfer({ assetId: activeAsset.asset._id, ...v })
    },
    onSuccess: () => {
      toast.success('Transfer requested')
      closeDialog()
    },
    onError: () => toast.error('Could not request transfer'),
  })

  const returnMutation = useMutation({
    mutationFn: (v: { reason: string }) => {
      if (!activeAsset?.asset) return Promise.reject(new Error('This allocation has no associated asset'))
      return returnService.requestReturn({ assetId: activeAsset.asset._id, ...v })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allocations', 'mine'] })
      toast.success('Return requested')
      closeDialog()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Could not request return')),
  })

  const maintenanceMutation = useMutation({
    mutationFn: (v: { issueDescription: string }) => {
      if (!activeAsset?.asset) return Promise.reject(new Error('This allocation has no associated asset'))
      return maintenanceService.requestMaintenance({ assetId: activeAsset.asset._id, ...v })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allocations', 'mine'] });
      toast.success('Maintenance requested')
      closeDialog()
    },
    onError: () => toast.error('Could not request maintenance'),
  })

  const columns: DataTableColumn<Allocation>[] = [
    { key: 'asset', header: 'Asset', render: (a) => a.asset ? `${a.asset.assetTag} — ${a.asset.name}` : 'Unknown asset' },
    { key: 'status', header: 'Status', render: (a) => a.asset?.status ?? 'Unknown' },
    {
      key: 'actions',
      header: '',
      render: (a) => !a.asset ? 'No actions available' : (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { setActiveAsset(a); setDialogMode('transfer') }}>
            Transfer
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setActiveAsset(a); setDialogMode('return') }}>
            Return
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setActiveAsset(a); setDialogMode('maintenance') }}>
            Report issue
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title="My Assets" description="Assets currently allocated to you" />
      <DataTable columns={columns} rows={data ?? []} isLoading={isLoading} getRowKey={(a) => a._id} />

      <Dialog open={dialogMode === 'transfer'} onOpenChange={(v) => !v && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request transfer — {activeAsset?.asset?.assetTag ?? 'Unknown asset'}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={transferForm.handleSubmit((v) => transferMutation.mutate(v))}
          >
            <div className="space-y-2">
              <Label>Transfer to</Label>
              <Select onValueChange={(v) => transferForm.setValue('toEmployeeId', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {(users?.data ?? []).map((u) => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.firstName} {u.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea {...transferForm.register('reason')} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={transferMutation.isPending}>
                Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogMode === 'return'} onOpenChange={(v) => !v && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request return — {activeAsset?.asset?.assetTag ?? 'Unknown asset'}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={returnForm.handleSubmit((v) => returnMutation.mutate(v))}>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea {...returnForm.register('reason')} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={returnMutation.isPending}>
                Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogMode === 'maintenance'} onOpenChange={(v) => !v && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report issue — {activeAsset?.asset?.assetTag ?? 'Unknown asset'}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={maintenanceForm.handleSubmit((v) => maintenanceMutation.mutate(v))}
          >
            <div className="space-y-2">
              <Label>Issue description</Label>
              <Textarea {...maintenanceForm.register('issueDescription', { required: true })} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={maintenanceMutation.isPending}>
                Submit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
