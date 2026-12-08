import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface Resource {
  _id: string
  name: string
  type: 'meeting_room' | 'vehicle' | 'projector' | 'other'
  location: string
  capacity: number | null
  status: 'available' | 'inactive'
}

export interface Booking {
  _id: string
  resource: { _id: string; name: string; type: string; location: string } | null
  bookedBy: { _id: string; firstName: string; lastName: string } | null
  purpose: string
  startTime: string
  endTime: string
  status: 'confirmed' | 'cancelled'
}

export async function listResources(status?: string) {
  const { data } = await apiClient.get<ApiEnvelope<Resource[]>>('/bookings/resources', {
    params: { status },
  })
  return data.data
}

export async function createResource(input: { name: string; type: string; location?: string; capacity?: number }) {
  const { data } = await apiClient.post<ApiEnvelope<Resource>>('/bookings/resources', input)
  return data.data
}

export async function listBookings(params: { resource?: string; from?: string; to?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<Booking[]>>('/bookings', { params })
  return data
}

export async function createBooking(input: {
  resourceId: string
  purpose?: string
  startTime: string
  endTime: string
}) {
  const { data } = await apiClient.post<ApiEnvelope<Booking>>('/bookings', input)
  return data.data
}

export async function cancelBooking(id: string) {
  await apiClient.patch(`/bookings/${id}/cancel`)
}
