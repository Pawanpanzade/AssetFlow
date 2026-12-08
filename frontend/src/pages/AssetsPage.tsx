import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/lib/errorMessage'
import * as assetCategoryService from '@/services/assetCategory.service'
import * as assetService from '@/services/asset.service'
import * as allocationService from '@/services/allocation.service'
import * as departmentService from '@/services/department.service'
import type { Asset, AssetStatus } from '@/services/asset.service'

const STATUS_OPTIONS: AssetStatus[] = [
  'available',
  'allocated',
  'reserved',
  'under_maintenance',
  'lost',
  'retired',
  'disposed',
]

function statusVariant(status: AssetStatus) {
  if (status === 'available') return 'default'
  if (status === 'disposed' || status === 'lost') return 'destructive'
  return 'secondary'
}

interface AssetFormValues {
  name: string
  category: string
  department: string
  description: string
}

export function AssetsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = user?.role.permissions.includes('*') || user?.role.permissions.includes('assets:manage')
  const canImport = user?.role.permissions.includes('*') || user?.role.permissions.includes('assets:import')
  const canRequest = user?.role.permissions.includes('*') || user?.role.permissions.includes('allocations:request')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string>('')
  const [createOpen, setCreateOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [qrAsset, setQrAsset] = useState<Asset | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['assets', search, status],
    queryFn: () => assetService.listAssets({ search: search || undefined, status: status || undefined }),
  })

  const { data: categories } = useQuery({
    queryKey: ['asset-categories'],
    queryFn: () => assetCategoryService.listCategories(),
  })
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.listDepartments({}),
  })

  const form = useForm<AssetFormValues>({
    defaultValues: { name: '', category: '', department: '', description: '' },
  })

  const createMutation = useMutation({
    mutationFn: assetService.createAsset,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      toast.success('Asset created')
      setCreateOpen(false)
      form.reset()
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'Could not create asset')),
  })

  const importMutation = useMutation({
    mutationFn: assetService.importAssetsCsv,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      toast.success(`Imported ${result.successCount}/${result.totalRows} rows (${result.failedCount} failed)`)
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'CSV import failed')),
  })

  const requestMutation = useMutation({
    mutationFn: (assetId: string) => allocationService.requestAllocation({ assetId, reason: window.prompt('Reason for requesting this asset') ?? '' }),
    onSuccess: () => toast.success('Allocation request submitted'),
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'Could not request allocation')),
  })

  function onCreateSubmit(values: AssetFormValues) {
    if (!values.category) {
      toast.error('Select a category before creating the asset')
      return
    }
    createMutation.mutate({ ...values, department: values.department || null })
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) importMutation.mutate(file)
  }

  const columns: DataTableColumn<Asset>[] = [
    { key: 'assetTag', header: 'Tag', render: (a) => <span className="font-mono text-xs">{a.assetTag}</span> },
    { key: 'name', header: 'Name', render: (a) => a.name },
    { key: 'category', header: 'Category', render: (a) => a.category?.name ?? '—' },
    { key: 'department', header: 'Department', render: (a) => a.department?.name ?? '—' },
    { key: 'serialNumber', header: 'Serial No.', render: (a) => a.serialNumber },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <Badge variant={statusVariant(a.status)}>{a.status.replace('_', ' ')}</Badge>,
    },
    {
      key: 'qr',
      header: 'QR',
      render: (a) => (
        <Button variant="ghost" size="sm" onClick={() => setQrAsset(a)}>
          View
        </Button>
      ),
    },
    ...(canRequest ? [{
      key: 'request',
      header: 'Request',
      render: (a: Asset) => a.status === 'available' ? (
        <Button size="sm" variant="outline" onClick={() => requestMutation.mutate(a._id)}>
          Request
        </Button>
      ) : null,
    }] : []),
  ]

  return (
    <div>
      <PageHeader
        title="Assets"
        action={
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />
            {canImport && (
              <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">Bulk import CSV</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Bulk import assets via CSV</DialogTitle>
                  </DialogHeader>
                  <p className="text-sm text-muted-foreground">
                    Columns required: name, categoryCode, description, purchaseCost. Serial numbers are assigned automatically.
                  </p>
                  <a
                    href={`${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1'}/assets/csv-template`}
                    className="text-sm text-primary underline-offset-4 hover:underline"
                  >
                    Download template
                  </a>
                  <Button onClick={() => fileInputRef.current?.click()} disabled={importMutation.isPending}>
                    {importMutation.isPending ? 'Importing…' : 'Choose CSV file'}
                  </Button>
                </DialogContent>
              </Dialog>
            )}

            {canManage && (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button>New asset</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Register asset</DialogTitle>
                  </DialogHeader>
                  {(categories?.data ?? []).length === 0 && (
                    <p className="text-sm text-destructive">
                      No asset categories exist yet — create one first on the Asset Categories page.
                    </p>
                  )}
                  <form className="space-y-4" onSubmit={form.handleSubmit(onCreateSubmit)}>
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <Input {...form.register('name', { required: true })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Category *</Label>
                      <Select onValueChange={(v) => form.setValue('category', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {(categories?.data ?? []).map((c) => (
                            <SelectItem key={c._id} value={c._id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Select onValueChange={(v) => form.setValue('department', v === 'none' ? '' : v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Assign to department (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No department</SelectItem>
                          {(departments?.data ?? []).map((department) => (
                            <SelectItem key={department._id} value={department._id}>
                              {department.code} — {department.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input {...form.register('description')} />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={createMutation.isPending}>
                        Create
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        }
      />

      <div className="mb-4 flex gap-3">
        <Input
          placeholder="Search tag, name, serial…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Select value={status || 'all'} onValueChange={(v) => setStatus(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace('_', ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(a) => a._id} />

      <Dialog open={!!qrAsset} onOpenChange={(v) => !v && setQrAsset(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{qrAsset?.assetTag}</DialogTitle>
          </DialogHeader>
          {qrAsset?.qrCodeDataUrl && (
            <img src={qrAsset.qrCodeDataUrl} alt={qrAsset.assetTag} className="mx-auto size-48" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
