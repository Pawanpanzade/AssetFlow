import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { DataTable, type DataTableColumn } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import * as roleService from '@/services/role.service'
import * as userService from '@/services/user.service'
import type { DirectoryUser } from '@/services/user.service'

export function EmployeesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => userService.listUsers({ search: search || undefined }),
  })

  const { data: roles } = useQuery({ queryKey: ['roles'], queryFn: roleService.listRoles })

  const assignRoleMutation = useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      roleService.assignUserRole(userId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Role updated')
    },
    onError: () => toast.error('Could not update role'),
  })

  const columns: DataTableColumn<DirectoryUser>[] = [
    { key: 'name', header: 'Name', render: (u) => `${u.firstName} ${u.lastName}` },
    { key: 'email', header: 'Email', render: (u) => u.email },
    {
      key: 'department',
      header: 'Department',
      render: (u) => u.department?.name ?? '—',
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <Select
          value={u.role._id}
          onValueChange={(roleId) => assignRoleMutation.mutate({ userId: u._id, roleId })}
        >
          <SelectTrigger className="h-8 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(roles ?? []).map((r) => (
              <SelectItem key={r._id} value={r._id}>
                {r.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <Badge variant={u.status === 'active' ? 'default' : 'secondary'}>{u.status}</Badge>,
    },
  ]

  return (
    <div>
      <PageHeader title="Employee Directory" description="All employee accounts and role assignment" />

      <div className="mb-4 max-w-sm">
        <Input
          placeholder="Search name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable columns={columns} rows={data?.data ?? []} isLoading={isLoading} getRowKey={(u) => u._id} />
    </div>
  )
}
