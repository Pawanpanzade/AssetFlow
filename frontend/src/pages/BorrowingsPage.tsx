import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/errorMessage'
import * as userService from '@/services/user.service'
import {
  confirmBorrowingHandover,
  createBorrowing,
  cancelBorrowing,
  decideBorrowingOwner,
  listBorrowings,
  listEligibleAssets,
  returnBorrowing,
  type Borrowing,
} from '@/services/borrowing.service'

export function BorrowingsPage() {
  const [items, setItems] = useState<Borrowing[]>([])
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ ownerId: '', assetId: '', purpose: '', startDate: '', endDate: '', remarks: '' })
  const { data: users } = useQuery({ queryKey: ['users', 'directory'], queryFn: () => userService.listUsers({}) })
  const { data: eligibleAssets } = useQuery({
    queryKey: ['borrowing', 'eligible-assets', form.ownerId],
    queryFn: () => listEligibleAssets(form.ownerId),
    enabled: Boolean(form.ownerId),
  })

  async function load() {
    try {
      setItems(await listBorrowings())
      setError(null)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load borrowing requests'))
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function run(action: () => Promise<void>) {
    try {
      await action()
      await load()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update borrowing request'))
    }

  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    try {
      await createBorrowing(form)
      setForm({ ownerId: '', assetId: '', purpose: '', startDate: '', endDate: '', remarks: '' })
      await load()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit borrowing request'))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Asset Borrowing</h1>
        <p className="text-sm text-muted-foreground">
          Review owner consent, handovers, active borrowings, and returns.
        </p>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="text-base">Request an internal borrowing</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={submit}>
            <div className="space-y-1">
              <Label>Asset owner</Label>
              <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
                <option value="">Select owner</option>
                {(users?.data ?? []).map((item) => <option key={item._id} value={item._id}>{item.firstName} {item.lastName} ({item.email})</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Allocated asset</Label>
              <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })}>
                <option value="">Select asset</option>
                {(eligibleAssets ?? []).map((item) => <option key={item._id} value={item._id}>{item.assetTag} — {item.name}</option>)}
              </select>
            </div>
            <Input required placeholder="Purpose" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
            <Input required type="datetime-local" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <Input required type="datetime-local" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            <Input placeholder="Remarks (optional)" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
            <Button className="md:col-span-2" type="submit">Submit borrowing request</Button>
          </form>
        </CardContent>
      </Card>
      {items.length === 0 ? (
        <Card><CardContent className="pt-6 text-sm text-muted-foreground">No borrowing requests found.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">{item.requestNumber}</CardTitle>
                <span className="text-sm capitalize text-muted-foreground">{item.status.replace('_', ' ')}</span>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>{item.asset ? `${item.asset.name} (${item.asset.assetTag})` : 'Unknown asset'} · {item.purpose}</p>
                <p className="text-muted-foreground">
                  Owner: {item.owner ? `${item.owner.firstName} ${item.owner.lastName}` : 'Unknown user'} · Borrower: {item.borrower ? `${item.borrower.firstName} ${item.borrower.lastName}` : 'Unknown user'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {item.status === 'awaiting_owner' && (
                    <>
                      <Button size="sm" onClick={() => void run(() => decideBorrowingOwner(item._id, 'approved'))}>Consent</Button>
                      <Button size="sm" variant="destructive" onClick={() => void run(() => decideBorrowingOwner(item._id, 'rejected', 'Owner declined'))}>Decline</Button>
                    </>
                  )}
                  {['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover'].includes(item.status) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void run(() => cancelBorrowing(item._id, 'Cancelled by user'))}
                    >
                      Cancel
                    </Button>
                  )}
                  {item.status === 'awaiting_handover' && (
                    <Button size="sm" onClick={() => void run(() => confirmBorrowingHandover(item._id, 'good'))}>Confirm handover</Button>
                  )}
                  {(item.status === 'active' || item.status === 'overdue') && (
                    <Button size="sm" onClick={() => void run(() => returnBorrowing(item._id, 'good'))}>Confirm return</Button>
                  )}
                  {item.status === 'awaiting_return_confirmation' && (
                    <Button size="sm" onClick={() => void run(() => returnBorrowing(item._id, 'good'))}>Confirm return received</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
