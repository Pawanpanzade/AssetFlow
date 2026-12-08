import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/errorMessage'
import * as departmentService from '@/services/department.service'
import * as userService from '@/services/user.service'
import {
  cancelApproval,
  decideApproval,
  escalateApproval,
  getApprovalHistory,
  listApprovals,
  overrideApproval,
  reassignApproval,
  type ApprovalRequest,
} from '@/services/approval.service'
import { useAuth } from '@/hooks/useAuth'

const types = ['allocation', 'transfer', 'maintenance', 'return', 'booking', 'borrowing']

export function RequestsPage() {
  const { user } = useAuth()
  const isAdmin = Boolean(user?.role.permissions.includes('*'))
  const [requests, setRequests] = useState<ApprovalRequest[]>([])
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', type: '', department: '', requester: '', approver: '', from: '', to: '' })
  const [history, setHistory] = useState<Record<string, Awaited<ReturnType<typeof getApprovalHistory>>>>({})
  const [users, setUsers] = useState<userService.DirectoryUser[]>([])
  const [departments, setDepartments] = useState<departmentService.Department[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  async function loadRequests() {
    setLoading(true)
    try {
      const result = await listApprovals({ search: search.trim() || undefined, ...Object.fromEntries(
        Object.entries(filters).map(([key, value]) => [key, value || undefined]),
      ) })
      setRequests(result.items)
      setError(null)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load requests'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
    void Promise.all([
      userService.listUsers({}),
      departmentService.listDepartments({}),
    ]).then(([userResult, departmentResult]) => {
      setUsers(userResult.data)
      setDepartments(departmentResult.data)
    }).catch(() => undefined)
  }, [filters.status, filters.type, filters.department, filters.requester, filters.approver, filters.from, filters.to])

  async function run(action: () => Promise<unknown>, successMessage?: string) {
    try {
      await action()
      if (successMessage) setError(null)
      await loadRequests()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update request'))
    }
  }

  async function decide(request: ApprovalRequest, decision: 'approved' | 'rejected') {
    const remarks = window.prompt(decision === 'rejected' ? 'Enter the rejection reason' : 'Optional remarks') ?? ''
    if (decision === 'rejected' && !remarks.trim()) return
    await run(() => decideApproval(request._id, decision, remarks))
  }

  async function adminAction(request: ApprovalRequest, action: 'reassign' | 'escalate' | 'cancel' | 'override') {
    if (action === 'reassign') {
      const stage = request.currentStage === 'asset_manager' ? 'asset_manager' : 'department_head'
      const approvers = users.filter((item) => item.role.name === 'Asset Manager' || item.role.name === 'Department Head')
      const value = window.prompt(`Enter replacement approver ID${approvers.length ? ` (available: ${approvers.map((item) => `${item.firstName} ${item.lastName}=${item._id}`).join(', ')})` : ''}`)
      const reason = window.prompt('Enter reassignment reason') ?? ''
      if (value && reason.trim()) await run(() => reassignApproval(request._id, stage, value.trim(), reason))
    } else if (action === 'escalate') {
      const reason = window.prompt('Enter escalation reason') ?? ''
      if (reason.trim()) await run(() => escalateApproval(request._id, reason))
    } else if (action === 'cancel') {
      const reason = window.prompt('Enter cancellation reason') ?? ''
      if (reason.trim()) await run(() => cancelApproval(request._id, reason))
    } else {
      const decision = window.prompt('Resolve as approved or rejected')?.toLowerCase()
      const reason = window.prompt('Enter Admin override reason') ?? ''
      if ((decision === 'approved' || decision === 'rejected') && reason.trim()) {
        await run(() => overrideApproval(request._id, decision, reason))
      }
    }
  }

  function setFilter(key: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Requests</h1>
        <p className="text-sm text-muted-foreground">Review requests, inspect approval details, and manage the workflow.</p>
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        <Input placeholder="Search request number" value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void loadRequests() }} />
        <select className="rounded-md border px-3 text-sm" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option>
          <option value="rejected">Rejected</option><option value="escalated">Escalated</option><option value="cancelled">Cancelled</option>
        </select>
        <select className="rounded-md border px-3 text-sm" value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
          <option value="">All sources</option>{types.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <Button onClick={() => void loadRequests()}>Search</Button>
        <select className="rounded-md border px-3 text-sm" value={filters.department} onChange={(e) => setFilter('department', e.target.value)}>
          <option value="">All departments</option>{departments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
        </select>
        <select className="rounded-md border px-3 text-sm" value={filters.requester} onChange={(e) => setFilter('requester', e.target.value)}>
          <option value="">All requesters</option>{users.map((item) => <option key={item._id} value={item._id}>{item.firstName} {item.lastName}</option>)}
        </select>
        <select className="rounded-md border px-3 text-sm" value={filters.approver} onChange={(e) => setFilter('approver', e.target.value)}>
          <option value="">All approvers</option>{users.map((item) => <option key={item._id} value={item._id}>{item.firstName} {item.lastName}</option>)}
        </select>
        <div className="flex gap-2"><Input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
          <Input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} /></div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading ? <p className="text-sm text-muted-foreground">Loading requests…</p> : requests.length === 0 ? (
        <Card><CardContent className="pt-6 text-sm text-muted-foreground">No requests found.</CardContent></Card>
      ) : <div className="space-y-3">{requests.map((request) => {
        const stage = request.stages.find((item) => item.name === request.currentStage)
        const isExpanded = expanded === request._id
        return <Card key={request._id}>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">{request.requestNumber}</CardTitle>
            <span className="text-sm capitalize text-muted-foreground">{request.status.replace('_', ' ')}</span>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="font-medium">Source:</span> {request.type} · <span className="font-medium">Requester:</span> {request.requester ? `${request.requester.firstName} ${request.requester.lastName}` : 'Unknown user'}</p>
            <p><span className="font-medium">Department:</span> {request.department?.name ?? 'Not assigned'} · <span className="font-medium">Submitted:</span> {new Date(request.createdAt).toLocaleString()}</p>
            <p><span className="font-medium">Current stage:</span> {request.currentStage?.replace('_', ' ') ?? 'Complete'}</p>
            {stage?.approver && <p><span className="font-medium">Assigned approver:</span> {stage.approver.firstName} {stage.approver.lastName} ({stage.approver.email})</p>}
            {stage?.status === 'pending' && Boolean(isAdmin || (stage.approver && stage.approver._id === user?.id)) && <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => void decide(request, 'approved')}>Approve</Button>
              <Button size="sm" variant="destructive" onClick={() => void decide(request, 'rejected')}>Reject</Button></div>}
            <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setExpanded(isExpanded ? null : request._id)}>{isExpanded ? 'Hide details' : 'View details'}</Button>
              <Button size="sm" variant="outline" onClick={async () => { try { setHistory({ ...history, [request._id]: await getApprovalHistory(request._id) }) } catch (err) { setError(getErrorMessage(err, 'Could not load request history')) } }}>{history[request._id] ? 'Refresh history' : 'View history'}</Button>
              {isAdmin && request.status !== 'approved' && request.status !== 'rejected' && request.status !== 'cancelled' && <><Button size="sm" variant="outline" onClick={() => void adminAction(request, 'reassign')}>Reassign</Button>
                <Button size="sm" variant="outline" onClick={() => void adminAction(request, 'escalate')}>Escalate</Button><Button size="sm" variant="outline" onClick={() => void adminAction(request, 'cancel')}>Cancel</Button>
                <Button size="sm" onClick={() => void adminAction(request, 'override')}>Override / resolve</Button></>}</div>
            {isExpanded && <div className="rounded-md bg-muted/40 p-3 text-xs"><p><b>Request ID:</b> {request._id}</p><p><b>Source record:</b> {request.sourceModel ?? request.type} {request.sourceId ?? '—'}</p>
              {request.stages.map((item) => <p key={item.name}><b>{item.name.replace('_', ' ')}:</b> {item.status}{item.remarks ? ` — ${item.remarks}` : ''}</p>)}</div>}
            {history[request._id]?.map((event) => <p key={`${event.createdAt}-${event.action}`} className="border-l-2 pl-2 text-xs text-muted-foreground">{new Date(event.createdAt).toLocaleString()} · {event.action} · {event.remarks || 'No remarks'}</p>)}
          </CardContent>
        </Card>
      })}</div>}
    </div>
  )
}
