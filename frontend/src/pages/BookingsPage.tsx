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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import * as bookingService from '@/services/booking.service'
import type { Booking } from '@/services/booking.service'

export function BookingsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManageResources =
    user?.role.permissions.includes('*') || user?.role.permissions.includes('bookings:manage_resources')

  const [bookOpen, setBookOpen] = useState(false)
  const [resourceOpen, setResourceOpen] = useState(false)

  const { data: resources } = useQuery({ queryKey: ['resources'], queryFn: () => bookingService.listResources() })
  const { data: bookings, isLoading } = useQuery({ queryKey: ['bookings'], queryFn: () => bookingService.listBookings() })

  const resourceForm = useForm<{ name: string; type: string; location: string }>({
    defaultValues: { name: '', type: 'meeting_room', location: '' },
  })
  const bookingForm = useForm<{ resourceId: string; purpose: string; startTime: string; endTime: string }>({
    defaultValues: { resourceId: '', purpose: '', startTime: '', endTime: '' },
  })

  const createResourceMutation = useMutation({
    mutationFn: bookingService.createResource,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] })
      toast.success('Resource created')
      setResourceOpen(false)
      resourceForm.reset()
    },
    onError: () => toast.error('Could not create resource'),
  })

  const createBookingMutation = useMutation({
    mutationFn: bookingService.createBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast.success('Booking confirmed')
      setBookOpen(false)
      bookingForm.reset()
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(message ?? 'Booking failed — time slot may already be taken')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: bookingService.cancelBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast.success('Booking cancelled')
    },
    onError: () => toast.error('Could not cancel booking'),
  })

  const columns: DataTableColumn<Booking>[] = [
    { key: 'resource', header: 'Resource', render: (b) => b.resource?.name ?? 'Unknown resource' },
    { key: 'purpose', header: 'Purpose', render: (b) => b.purpose || '—' },
    { key: 'start', header: 'Start', render: (b) => new Date(b.startTime).toLocaleString() },
    { key: 'end', header: 'End', render: (b) => new Date(b.endTime).toLocaleString() },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <Badge variant={b.status === 'confirmed' ? 'default' : 'secondary'}>{b.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (b) =>
        b.status === 'confirmed' ? (
          <Button size="sm" variant="outline" onClick={() => cancelMutation.mutate(b._id)}>
            Cancel
          </Button>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Resource Booking"
        description="Meeting rooms, vehicles, projectors — time-slot booking"
        action={
          <div className="flex gap-2">
            {canManageResources && (
              <Dialog open={resourceOpen} onOpenChange={setResourceOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">New resource</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add resource</DialogTitle>
                  </DialogHeader>
                  <form
                    className="space-y-4"
                    onSubmit={resourceForm.handleSubmit((v) => createResourceMutation.mutate(v))}
                  >
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <Input {...resourceForm.register('name', { required: true })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <Select onValueChange={(v) => resourceForm.setValue('type', v)} defaultValue="meeting_room">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="meeting_room">Meeting room</SelectItem>
                          <SelectItem value="vehicle">Vehicle</SelectItem>
                          <SelectItem value="projector">Projector</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Input {...resourceForm.register('location')} />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={createResourceMutation.isPending}>
                        Create
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}

            <Dialog open={bookOpen} onOpenChange={setBookOpen}>
              <DialogTrigger asChild>
                <Button>New booking</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Book a resource</DialogTitle>
                </DialogHeader>
                <form
                  className="space-y-4"
                  onSubmit={bookingForm.handleSubmit((v) => createBookingMutation.mutate(v))}
                >
                  <Select onValueChange={(v) => bookingForm.setValue('resourceId', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select resource" />
                    </SelectTrigger>
                    <SelectContent>
                      {(resources ?? []).map((r) => (
                        <SelectItem key={r._id} value={r._id}>
                          {r.name} ({r.type.replace('_', ' ')})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="space-y-2">
                    <Label>Purpose</Label>
                    <Input {...bookingForm.register('purpose')} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Start</Label>
                      <Input type="datetime-local" {...bookingForm.register('startTime', { required: true })} />
                    </div>
                    <div className="space-y-2">
                      <Label>End</Label>
                      <Input type="datetime-local" {...bookingForm.register('endTime', { required: true })} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={createBookingMutation.isPending}>
                      Book
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />
      <DataTable columns={columns} rows={bookings?.data ?? []} isLoading={isLoading} getRowKey={(b) => b._id} />
    </div>
  )
}
