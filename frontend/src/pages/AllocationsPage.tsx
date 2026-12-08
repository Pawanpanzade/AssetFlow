import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import * as allocationService from '@/services/allocation.service'
import * as assetService from '@/services/asset.service'
import * as userService from '@/services/user.service'
import type { Allocation } from '@/services/allocation.service'

export function AllocationsPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['allocations'],
    queryFn: () => allocationService.listAllocations(),
  })

  const { data: availableAssets } = useQuery({
    queryKey: ['assets', 'available'],
    queryFn: () => assetService.listAssets({ status: 'available' }),
  })

  const { data: users } = useQuery({ queryKey: ['users', ''], queryFn: () => userService.listUsers({}) })

  const form = useForm<{ assetId: string; employeeId: string; notes: string }>({
    defaultValues: { assetId: '', employeeId: '', notes: '' },
  })

  const allocateMutation = useMutation({
    mutationFn: allocationService.allocateAsset,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allocations'] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      toast.success('Asset allocated')
      setOpen(false)
      form.reset()
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(message ?? 'Could not allocate asset')
    },
  })

  const columns: DataTableColumn<Allocation>[] = [
    { key: 'asset', header: 'Asset', render: (a) => a.asset ? `${a.asset.assetTag} — ${a.asset.name}` : 'Unknown asset' },
    { key: 'employee', header: 'Employee', render: (a) => a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : 'Unknown user' },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <Badge variant={a.status === 'active' ? 'default' : 'secondary'}>{a.status}</Badge>,
    },
    { key: 'allocatedAt', header: 'Allocated', render: (a) => new Date(a.allocatedAt).toLocaleDateString() },
  ]

  return (
    <div>
      <PageHeader
        title="Asset Allocations"
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Allocate asset</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Allocate asset to employee</DialogTitle>
              </DialogHeader>
              <form className="space-y-4" onSubmit={form.handleSubmit((v) => allocateMutation.mutate(v))}>
                <Select onValueChange={(v) => form.setValue('assetId', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select available asset" />
                  </SelectTrigger>
                  <SelectContent>
                    {(availableAssets?.data ?? []).map((a) => (
                      <SelectItem key={a._id} value={a._id}>
                        {a.assetTag} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select onValueChange={(v) => form.setValue('employeeId', v)}>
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
                <DialogFooter>
                  <Button type="submit" disabled={allocateMutation.isPending}>
                    Allocate
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(a) => a._id} />
    </div>
  )
}
