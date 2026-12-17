import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { Outlet, useOutletContext } from 'react-router'
import type { CustomerSummary } from '../clients/customer-api'
import type { QuoteFreight } from './quote-freight'

export const quoteGroups = [
  { value: 'items', label: 'Itens' },
  { value: 'sides', label: 'Acompanhamentos' },
  { value: 'extras', label: 'Extras' },
] as const

export type QuoteGroup = (typeof quoteGroups)[number]['value']
export type QuoteProduct = { id: string; name: string; unit: 'Kilos' | 'Unidades'; cents: number; group: QuoteGroup }
export type QuoteLine = { id: string; product: QuoteProduct; quantity: number; flavor: string; extras: string[]; description: string }
export type QuoteDraft = {
  lines: QuoteLine[]
  id?: string
  finalizedAt?: string
  client?: Pick<CustomerSummary, 'id' | 'name'>
  payment: string
  delivery: 'Entrega' | 'Retirada'
  freight?: QuoteFreight
  date: string
  time: string
  notes: string
}

export const quoteProducts: QuoteProduct[] = [
  ...Array.from({ length: 16 }, (_, i): QuoteProduct => ({
    id: String(i + 1),
    name: i % 2 === 0 ? 'Bolo personalizado' : 'Cupcake',
    unit: i % 2 === 0 ? 'Kilos' : 'Unidades',
    cents: i === 1 ? 999 : 5999,
    group: 'items',
  })),
  { id: 'docinhos', name: 'Docinhos', unit: 'Unidades', cents: 250, group: 'sides' },
  { id: 'brigadeiros', name: 'Brigadeiros', unit: 'Unidades', cents: 300, group: 'sides' },
  { id: 'velas', name: 'Velas', unit: 'Unidades', cents: 2200, group: 'extras' },
  { id: 'caixa', name: 'Caixa para entrega', unit: 'Unidades', cents: 200, group: 'extras' },
]

export const productExtras = [
  { id: 'box', label: 'Caixa para entrega', cents: 200 },
  ...Array.from({ length: 3 }, (_, i) => ({ id: `topper-${i}`, label: 'Topper c/ glitter', cents: 800 })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: `candle-${i}`, label: 'Velas', cents: 2200 })),
]

const draftKey = 'oficio:quote-draft'
const emptyDraft: QuoteDraft = { lines: [], payment: '', delivery: 'Entrega', date: '', time: '', notes: '' }

export function lineTotal(line: QuoteLine) {
  const extras = productExtras.filter(({ id }) => line.extras.includes(id)).reduce((sum, { cents }) => sum + cents, 0)
  return Math.round(line.product.cents * line.quantity) + extras
}

export function quoteTotal(lines: QuoteLine[]) {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0)
}

export function quoteItemsSubtotal(lines: QuoteLine[]) {
  return lines.reduce((sum, line) => sum + Math.round(line.product.cents * line.quantity), 0)
}

export function canFinalizeQuote(draft: QuoteDraft) {
  return Boolean(draft.lines.length && draft.client && draft.payment && draft.date && draft.time)
}

export function finalizeQuoteDraft(draft: QuoteDraft): QuoteDraft {
  return {
    ...draft,
    id: draft.id ?? crypto.randomUUID(),
    finalizedAt: draft.finalizedAt ?? new Date().toISOString(),
    freight: draft.delivery === 'Entrega' ? draft.freight : undefined,
  }
}

export function minimumQuantity(product: QuoteProduct) {
  return product.unit === 'Kilos' ? 0.5 : 1
}

export function formatAmount(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function readDraft(): QuoteDraft {
  try {
    const stored = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null')
    return Array.isArray(stored?.lines) ? { ...emptyDraft, ...stored } : emptyDraft
  } catch {
    return emptyDraft
  }
}

export function quoteOrigin(from: unknown) {
  return typeof from === 'string' && ['/dashboard', '/orders', '/calendar', '/catalog', '/clients'].includes(from) ? from : '/dashboard'
}

export function QuoteDraftLayout() {
  const [draft, setDraft] = useState(readDraft)

  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft))
    } catch {
      // Mantém o orçamento editável em memória se o armazenamento estiver indisponível.
    }
  }, [draft])

  function clearDraft() {
    setDraft(emptyDraft)
    try {
      sessionStorage.removeItem(draftKey)
    } catch {
      // O rascunho em memória já foi limpo.
    }
  }

  return <Outlet context={{ draft, setDraft, clearDraft }} />
}

export function useQuoteDraft() {
  return useOutletContext<{ draft: QuoteDraft; setDraft: Dispatch<SetStateAction<QuoteDraft>>; clearDraft: () => void }>()
}
