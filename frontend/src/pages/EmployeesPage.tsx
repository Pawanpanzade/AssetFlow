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
import * as departmentService from '@/services/department.service'
import type { DirectoryUser } from '@/services/user.service'
import { useAuth } from '@/hooks/useAuth'

export function EmployeesPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = user?.role.permissions.includes('*') || user?.role.permissions.includes('users:manage')
  const canManageRoles = user?.role.permissions.includes('*') || user?.role.permissions.includes('users:manage_roles')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => userService.listUsers({ search: search || undefined }),
  })

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: roleService.listRoles,
    enabled: Boolean(canManageRoles),
  })
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.listDepartments({}),
  })

  const assignRoleMutation = useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      roleService.assignUserRole(userId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Role updated')
    },
    onError: () => toast.error('Could not update role'),
  })

  const updateDepartmentMutation = useMutation({
    mutationFn: ({ userId, department }: { userId: string; department: string | null }) =>
      userService.updateUser(userId, { department }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Department updated')
    },
    onError: () => toast.error('Could not update department'),
  })

  const columns: DataTableColumn<DirectoryUser>[] = [
    { key: 'name', header: 'Name', render: (u) => `${u.firstName} ${u.lastName}` },
    { key: 'email', header: 'Email', render: (u) => u.email },
    {
      key: 'department',
      header: 'Department',
      render: (u) => canManage ? (
        <Select
          value={u.department?._id ?? 'none'}
          onValueChange={(department) =>
            updateDepartmentMutation.mutate({
              userId: u._id,
              department: department === 'none' ? null : department,
            })
          }
        >
          <SelectTrigger className="h-8 w-40">
            <SelectValue placeholder="No department" />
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
      ) : u.department?.name ?? '—',
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => canManageRoles ? (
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
      ) : (
        <Badge variant="outline">{u.role.displayName}</Badge>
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
