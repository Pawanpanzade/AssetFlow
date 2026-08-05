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
import { ALL_PERMISSIONS } from '@/constants/permissions'
import * as roleService from '@/services/role.service'
import type { Role } from '@/services/role.service'

function RolePermissionsCard({ role }: { role: Role }) {
  const queryClient = useQueryClient()
  const [permissions, setPermissions] = useState<string[]>(role.permissions)

  const updateMutation = useMutation({
    mutationFn: () => roleService.updateRole(role._id, { permissions }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      toast.success('Permissions updated')
    },
    onError: () => toast.error('Could not update permissions'),
  })

  const isWildcard = permissions.includes('*')

  function toggle(permission: string) {
    setPermissions((prev) =>
      prev.includes(permission) ? prev.filter((p) => p !== permission) : [...prev, permission],
    )
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          {role.displayName}
          {role.isSystemRole && (
            <Badge variant="secondary" className="ml-2 align-middle">
              system
            </Badge>
          )}
        </CardTitle>
        <Button
          size="sm"
          disabled={isWildcard || updateMutation.isPending}
          onClick={() => updateMutation.mutate()}
        >
          Save
        </Button>
      </CardHeader>
      <CardContent>
        {isWildcard ? (
          <p className="text-sm text-muted-foreground">This role has all permissions (wildcard).</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ALL_PERMISSIONS.map((perm) => (
              <label key={perm} className="flex items-center gap-2 text-sm">
                <Checkbox checked={permissions.includes(perm)} onCheckedChange={() => toggle(perm)} />
                {perm}
              </label>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function RolesPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)

  const { data: roles, isLoading } = useQuery({ queryKey: ['roles'], queryFn: roleService.listRoles })

  const form = useForm<{ name: string; displayName: string }>({
    defaultValues: { name: '', displayName: '' },
  })

  const createMutation = useMutation({
    mutationFn: (values: { name: string; displayName: string }) =>
      roleService.createRole({ ...values, permissions: [] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      toast.success('Role created')
      setOpen(false)
      form.reset()
    },
    onError: () => toast.error('Could not create role'),
  })

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        description="Database-driven roles — edit permissions or add custom roles"
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>New role</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create custom role</DialogTitle>
              </DialogHeader>
              <form className="space-y-4" onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
                <div className="space-y-2">
                  <Label>Internal name (slug)</Label>
                  <Input {...form.register('name', { required: true })} placeholder="e.g. auditor" />
                </div>
                <div className="space-y-2">
                  <Label>Display name</Label>
                  <Input {...form.register('displayName', { required: true })} placeholder="e.g. Auditor" />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending}>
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
        {(roles ?? []).map((role) => (
          <RolePermissionsCard key={role._id} role={role} />
        ))}
      </div>
    </div>
  )
}
