import {
  login,
  register,
  logout,
  getSession,
  getOrders,
  getOrder,
  cancelOrder,
  getManagedEvents,
  getAttendees,
  createRegistration,
  getEvents,
} from './codegen/clients'
import type { Credentials, RegisterBody, CreateRegistrationBody } from './codegen/types'
export type {
  User,
  Order,
  ManagedEvent,
  Attendee,
  AttendeePage,
  CatalogEvent,
  Event as EventContent,
  Localized,
} from './codegen/types'
export { ApiError } from './client'
export { getEvents }
export const service = {
  login: async (body: Credentials) => (await login({ body })).data,
  register: async (body: RegisterBody) => (await register({ body })).data,
  logout: async () => (await logout()).data,
  session: async (signal?: AbortSignal) => (await getSession({ signal })).data,
  orders: async (signal?: AbortSignal) => (await getOrders({ signal })).data,
  order: async (id: string, signal?: AbortSignal) =>
    (await getOrder({ path: { id }, signal })).data,
  cancel: async (id: string) => (await cancelOrder({ path: { id } })).data,
  managedEvents: async (signal?: AbortSignal) => (await getManagedEvents({ signal })).data,
  attendees: async (eventId: string, q: string, page: number, signal?: AbortSignal) =>
    (await getAttendees({ path: { eventId }, query: { q, page }, signal })).data,
  book: async (body: CreateRegistrationBody, key: string) =>
    (await createRegistration({ body, headers: { 'Idempotency-Key': key } })).data,
}
