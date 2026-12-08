import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import * as assetService from '@/services/asset.service'
import * as auditService from '@/services/audit.service'
import type { AuditCycle } from '@/services/audit.service'
import * as userService from '@/services/user.service'

function AuditCycleCard({ cycle }: { cycle: AuditCycle }) {
  const queryClient = useQueryClient()
  const { data: details } = useQuery({
    queryKey: ['audit-details', cycle._id],
    queryFn: () => auditService.listAuditDetails(cycle._id),
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['audit-details', cycle._id] })
    queryClient.invalidateQueries({ queryKey: ['audits'] })
    queryClient.invalidateQueries({ queryKey: ['assets'] })
  }

  const startMutation = useMutation({
    mutationFn: () => auditService.startAuditCycle(cycle._id),
    onSuccess: invalidate,
  })
  const closeMutation = useMutation({
    mutationFn: () => auditService.closeAuditCycle(cycle._id),
    onSuccess: () => {
      invalidate()
      toast.success('Audit cycle closed')
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(message ?? 'Could not close cycle')
    },
  })
  const verifyMutation = useMutation({
    mutationFn: ({ detailId, verifiedStatus }: { detailId: string; verifiedStatus: 'verified' | 'missing' | 'damaged' }) =>
      auditService.verifyAuditDetail(cycle._id, detailId, { verifiedStatus }),
    onSuccess: invalidate,
  })

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          {cycle.name} <Badge variant="secondary" className="ml-2 align-middle">{cycle.status}</Badge>
        </CardTitle>
        <div className="flex gap-2">
          {cycle.status === 'planned' && (
            <Button size="sm" onClick={() => startMutation.mutate()}>
              Start
            </Button>
          )}
          {cycle.status === 'in_progress' && (
            <Button size="sm" onClick={() => closeMutation.mutate()}>
              Close
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {(details ?? []).map((d) => (
          <div key={d._id} className="flex items-center justify-between border-b py-1.5 text-sm last:border-0">
            <span>
              {d.asset ? `${d.asset.assetTag} — ${d.asset.name}` : 'Unknown asset'}
            </span>
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  d.verifiedStatus === 'verified' ? 'default' : d.verifiedStatus === 'pending' ? 'secondary' : 'destructive'
                }
              >
                {d.verifiedStatus}
              </Badge>
              {d.verifiedStatus === 'pending' && (
                <>
                  <Button size="sm" variant="outline" onClick={() => verifyMutation.mutate({ detailId: d._id, verifiedStatus: 'verified' })}>
                    Verify
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => verifyMutation.mutate({ detailId: d._id, verifiedStatus: 'missing' })}>
                    Missing
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => verifyMutation.mutate({ detailId: d._id, verifiedStatus: 'damaged' })}>
                    Damaged
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
        {(details ?? []).length === 0 && <p className="text-sm text-muted-foreground">No assets in this cycle.</p>}
      </CardContent>
    </Card>
  )
}

export function AuditsPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([])

  const { data: cycles, isLoading } = useQuery({ queryKey: ['audits'], queryFn: auditService.listAuditCycles })
  const { data: assets } = useQuery({ queryKey: ['assets', 'audit-pick'], queryFn: () => assetService.listAssets({}) })
  const { data: users } = useQuery({ queryKey: ['users', ''], queryFn: () => userService.listUsers({}) })

  const form = useForm<{ name: string; startDate: string; endDate: string; auditorId: string }>({
    defaultValues: { name: '', startDate: '', endDate: '', auditorId: '' },
  })

  const createMutation = useMutation({
    mutationFn: () =>
      auditService.createAuditCycle({ ...form.getValues(), assetIds: selectedAssetIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audits'] })
      toast.success('Audit cycle created')
      setOpen(false)
      form.reset()
      setSelectedAssetIds([])
    },
    onError: () => toast.error('Could not create audit cycle'),
  })

  return (
    <div>
      <PageHeader
        title="Audit Management"
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>New audit cycle</Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create audit cycle</DialogTitle>
              </DialogHeader>
              <form
                className="space-y-4"
                onSubmit={form.handleSubmit(() => createMutation.mutate())}
              >
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...form.register('name', { required: true })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Start date</Label>
                    <Input type="date" {...form.register('startDate', { required: true })} />
                  </div>
                  <div className="space-y-2">
                    <Label>End date</Label>
                    <Input type="date" {...form.register('endDate', { required: true })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Auditor</Label>
                  <Select onValueChange={(v) => form.setValue('auditorId', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select auditor" />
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
                  <Label>Assets to include</Label>
                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                    {(assets?.data ?? []).map((a) => (
                      <label key={a._id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={selectedAssetIds.includes(a._id)}
                          onCheckedChange={(checked) =>
                            setSelectedAssetIds((prev) =>
                              checked ? [...prev, a._id] : prev.filter((id) => id !== a._id),
                            )
                          }
                        />
                        {a.assetTag} — {a.name}
                      </label>
                    ))}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending || selectedAssetIds.length === 0}>
                    Create
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      <div className="space-y-4">
        {(cycles ?? []).map((cycle) => (
          <AuditCycleCard key={cycle._id} cycle={cycle} />
        ))}
      </div>
    </div>
  )
}
