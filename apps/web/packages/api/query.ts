import { queryOptions } from '@tanstack/react-query'
import { service } from './index'
export const queries = {
  session: () =>
    queryOptions({
      queryKey: ['session'],
      queryFn: ({ signal }) => service.session(signal),
      retry: false,
    }),
  orders: () =>
    queryOptions({ queryKey: ['orders'], queryFn: ({ signal }) => service.orders(signal) }),
  order: (id: string) =>
    queryOptions({
      queryKey: ['orders', id],
      queryFn: ({ signal }) => service.order(id, signal),
      refetchInterval: 4000,
    }),
  managedEvents: () =>
    queryOptions({
      queryKey: ['organizer', 'events'],
      queryFn: ({ signal }) => service.managedEvents(signal),
    }),
  attendees: (id: string, q: string, page: number) =>
    queryOptions({
      queryKey: ['organizer', id, 'attendees', q, page],
      queryFn: ({ signal }) => service.attendees(id, q, page, signal),
    }),
}
