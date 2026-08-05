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
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/lib/errorMessage'
import * as departmentService from '@/services/department.service'
import type { Department } from '@/services/department.service'

interface DepartmentFormValues {
  name: string
  code: string
  description: string
}

export function DepartmentsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = user?.role.permissions.includes('*') || user?.role.permissions.includes('departments:manage')
  const [open, setOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.listDepartments({}),
  })

  const form = useForm<DepartmentFormValues>({
    defaultValues: { name: '', code: '', description: '' },
  })

  const createMutation = useMutation({
    mutationFn: departmentService.createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      toast.success('Department created')
      setOpen(false)
      form.reset()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Could not create department')),
  })

  const columns: DataTableColumn<Department>[] = [
    { key: 'code', header: 'Code', render: (d) => <span className="font-mono text-xs">{d.code}</span> },
    { key: 'name', header: 'Name', render: (d) => d.name },
    {
      key: 'head',
      header: 'Head',
      render: (d) => (d.head ? `${d.head.firstName} ${d.head.lastName}` : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => <Badge variant={d.status === 'active' ? 'default' : 'secondary'}>{d.status}</Badge>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Organization departments"
        action={
          canManage ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>New department</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create department</DialogTitle>
              </DialogHeader>
              <form
                className="space-y-4"
                onSubmit={form.handleSubmit((values) => createMutation.mutate(values))}
              >
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...form.register('name', { required: true })} />
                </div>
                <div className="space-y-2">
                  <Label>Code</Label>
                  <Input {...form.register('code', { required: true })} placeholder="e.g. ENG" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea {...form.register('description')} />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Creating…' : 'Create'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        rows={data?.data ?? []}
        isLoading={isLoading}
        getRowKey={(d) => d._id}
      />
    </div>
  )
}
