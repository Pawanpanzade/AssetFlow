import type { ApiEnvelope, Pagination } from '@/types/common.types'
import { apiClient } from './apiClient'

export interface Borrowing {
  _id: string
  requestNumber: string
  status: string
  ownerDecision: string
  purpose: string
  startDate: string
  endDate: string
  asset: { assetTag: string; name: string; status: string } | null
  owner: { firstName: string; lastName: string; email: string } | null
  borrower: { firstName: string; lastName: string; email: string } | null
  handoverConfirmedByOwner: boolean
  handoverConfirmedByBorrower: boolean
  returnConfirmedByOwner: boolean
  returnConfirmedByBorrower: boolean
  cancelledAt: string | null
  cancellationReason: string
}

export async function listBorrowings(): Promise<Borrowing[]> {
  const { data } = await apiClient.get<ApiEnvelope<Borrowing[]> & { pagination?: Pagination }>('/borrowings')
  return data.data
}

export async function createBorrowing(input: {
  ownerId: string
  assetId: string
  purpose: string
  startDate: string
  endDate: string
  remarks?: string
}) {
  const { data } = await apiClient.post<ApiEnvelope<Borrowing>>('/borrowings', input)
  return data.data
}

export async function listEligibleAssets(ownerId: string, search?: string) {
  const { data } = await apiClient.get<ApiEnvelope<Array<{ _id: string; assetTag: string; name: string; serialNumber: string; status: string }>>>(
    '/borrowings/eligible-assets',
    { params: { ownerId, search } },
  )
  return data.data
}

export async function decideBorrowingOwner(id: string, decision: 'approved' | 'rejected', remarks = '') {
  await apiClient.patch(`/borrowings/${id}/owner-decision`, { decision, remarks })
}

export async function cancelBorrowing(id: string, reason: string) {
  await apiClient.patch(`/borrowings/${id}/cancel`, { reason })
}

export async function confirmBorrowingHandover(id: string, condition: 'good' | 'damaged') {
  await apiClient.patch(`/borrowings/${id}/handover`, { condition })
}

export async function returnBorrowing(id: string, condition: 'good' | 'damaged' | 'lost', remarks = '') {
  await apiClient.patch(`/borrowings/${id}/return`, { condition, remarks })
}
