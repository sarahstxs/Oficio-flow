import { useEffect, useState } from 'react'
import { authError, authRequest } from '../auth/auth-api'

export type CustomerSummary = {
  id: string
  name: string
  phone: string | null
  email: string | null
  active: boolean
  orderCount: number
}

export type Customer = CustomerSummary & { notes: string | null }
export type CustomerInput = { name: string; phone: string | null; email: string | null; notes?: string }

export type CustomerAddress = {
  id: string
  postalCode: string | null
  street: string
  streetNumber: string | null
  district: string | null
  city: string
  stateCode: string | null
  countryCode: string
  addressLine2: string | null
  label: string | null
  isDefault: boolean
}

export const orderStatuses = {
  draft: 'Rascunho',
  awaiting_response: 'Aguardando resposta',
  awaiting_deposit: 'Aguardando entrada',
  confirmed: 'Confirmado',
  in_production: 'Em produção',
  ready_for_delivery: 'Pronto',
  completed: 'Concluído',
  declined: 'Recusado',
  cancelled: 'Cancelado',
}

export type OrderStatus = keyof typeof orderStatuses
export type CustomerOrder = {
  id: string
  orderNumber: string
  customer: Pick<CustomerSummary, 'id' | 'name'>
  status: OrderStatus
  paymentSummary: {
    depositAmount: string
    receivedAmount: string
    pendingAmount: string
    state: 'awaiting' | 'partial' | 'paid'
    hasFirstPayment: boolean
  }
  fulfillmentType: 'delivery' | 'pickup'
  deliveryDate: string | null
  deliveryTime: string | null
  totalAmount: string
  itemCount: number
  createdAt: string
}

export type CustomerOrderDetails = {
  summary: CustomerOrder
  items: {
    id: string
    name: string
    variant: string | null
    description: string | null
    quantity: string
    unit: string
    unitPrice: string
    subtotal: string
  }[]
  destination: {
    street: string | null
    streetNumber: string | null
    addressLine2: string | null
    district: string | null
    city: string | null
    stateCode: string | null
    postalCode: string | null
  }
  subtotal: string
  discount: string
  deliveryFee: string
  preferredPaymentMethod: string | null
  customerNotes: string | null
}

export type CustomerPage<T> = { items: T[]; page: number; size: number; totalElements: number; totalPages: number }

export function customerPath(id: string) {
  return '/customers/' + encodeURIComponent(id)
}

export function customerListPath(search: string, filter: string, page: number) {
  const params = new URLSearchParams({ q: search.trim(), page: String(page) })
  if (filter !== 'all') params.set('active', String(filter === 'active'))
  return '/customers?' + params
}

export function useCustomerData<T>(path?: string, delay = 0) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ path: string; attempt: number; data?: T; error?: string }>()
  const current = result?.path === path && result?.attempt === attempt ? result : undefined

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      authRequest<T>(path, 'GET', undefined, controller.signal)
        .then((data) => { if (!controller.signal.aborted) setResult({ path, attempt, data }) })
        .catch((error) => { if (!controller.signal.aborted) setResult({ path, attempt, error: authError(error) }) })
    }, delay)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [path, delay, attempt])

  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(path && !current),
    reload: () => setAttempt((value) => value + 1),
  }
}
