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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/lib/errorMessage'
import * as categoryService from '@/services/assetCategory.service'
import type { AssetCategory } from '@/services/assetCategory.service'

export function AssetCategoriesPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = user?.role.permissions.includes('*') || user?.role.permissions.includes('categories:manage')
  const [open, setOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['asset-categories'],
    queryFn: () => categoryService.listCategories(),
  })

  const form = useForm<{ name: string; code: string; description: string }>({
    defaultValues: { name: '', code: '', description: '' },
  })

  const createMutation = useMutation({
    mutationFn: categoryService.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-categories'] })
      toast.success('Category created')
      setOpen(false)
      form.reset()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Could not create category')),
  })

  const columns: DataTableColumn<AssetCategory>[] = [
    { key: 'code', header: 'Code', render: (c) => <span className="font-mono text-xs">{c.code}</span> },
    { key: 'name', header: 'Name', render: (c) => c.name },
    { key: 'description', header: 'Description', render: (c) => c.description || '—' },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <Badge variant={c.status === 'active' ? 'default' : 'secondary'}>{c.status}</Badge>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Asset Categories"
        action={
          canManage ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>New category</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create category</DialogTitle>
              </DialogHeader>
              <form className="space-y-4" onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...form.register('name', { required: true })} />
                </div>
                <div className="space-y-2">
                  <Label>Code</Label>
                  <Input {...form.register('code', { required: true })} placeholder="e.g. LAPTOP" />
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
          ) : null
        }
      />
      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(c) => c._id} />
    </div>
  )
}
