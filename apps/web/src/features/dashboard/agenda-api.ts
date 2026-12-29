import { useCachedQuery } from '../data/use-cached-query'
import type { CustomerOrder } from '../clients/customer-api'

export type DashboardData = { date: string; deliveries: CustomerOrder[]; totalToday: number }
export type CalendarEvent = {
  orderId: string
  orderNumber: string
  customerId: string
  customerName: string
  date: string
  time: string | null
  status: string
  fulfillmentType: 'delivery' | 'pickup'
}

export function useAgendaData<T>(path?: string) {
  const result = useCachedQuery<T>(path)
  return path && !result.loading ? result : undefined
}

export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function dateFromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}
