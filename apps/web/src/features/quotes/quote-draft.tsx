import { isTutorial } from '../tutorial/tutorial-mode'
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { Outlet, useOutletContext } from 'react-router'
import type { CustomerSummary } from '../clients/customer-api'
import type { QuoteFreight } from './quote-freight'

type QuoteOption = { id: string; label: string; cents: number }
export type QuoteProduct = {
  id: string
  name: string
  unit: string
  cents: number
  categoryId?: string | null
  manualUnitId?: string
  precision?: number
  maximumQuantity?: number
  variants?: QuoteOption[]
  addOns?: QuoteOption[]
}
export type QuoteLine = { id: string; product: QuoteProduct; quantity: number; flavor: string; variantId?: string; extras: string[]; description: string }
export type QuoteDraft = {
  lines: QuoteLine[]
  id?: string
  finalizedAt?: string
  draftId?: string
  draftVersion?: number
  draftKey?: string
  client?: Pick<CustomerSummary, 'id' | 'name'>
  payment: string
  delivery: 'Entrega' | 'Retirada'
  freight?: QuoteFreight
  date: string
  time: string
  notes: string
  discountKind?: 'fixed_amount' | 'percentage'
  discountValue?: string
  depositPercent?: string
  totalAmountOverride?: string
  quoteValidUntil?: string
}

const legacyExtras = [
  { id: 'box', label: 'Caixa para entrega', cents: 200 },
  ...Array.from({ length: 3 }, (_, i) => ({ id: `topper-${i}`, label: 'Topper c/ glitter', cents: 800 })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: `candle-${i}`, label: 'Velas', cents: 2200 })),
]

const draftKey = 'oficio:quote-draft'
const emptyDraft: QuoteDraft = { lines: [], payment: '', delivery: 'Entrega', date: '', time: '', notes: '' }

export function selectedExtras(line: QuoteLine) {
  return (line.product.addOns ?? legacyExtras).filter(({ id }) => line.extras.includes(id))
}

function productSubtotal(line: QuoteLine) {
  const price = line.product.variants?.find(({ id }) => id === line.variantId)?.cents ?? line.product.cents
  return Math.round(price * line.quantity)
}

export function lineTotal(line: QuoteLine) {
  return productSubtotal(line) + selectedExtras(line).reduce((sum, { cents }) => sum + cents, 0)
}

export function quoteTotal(lines: QuoteLine[]) {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0)
}

export function quoteItemsSubtotal(lines: QuoteLine[]) {
  return lines.reduce((sum, line) => sum + productSubtotal(line), 0)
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
  return product.precision === undefined ? (product.unit === 'Kilos' ? 0.5 : 1) : 10 ** -product.precision
}

export function formatAmount(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function readDraft(): QuoteDraft {
  if (isTutorial) return emptyDraft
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
    if (isTutorial) return
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft))
    } catch {
      // Mantém o orçamento editável em memória se o armazenamento estiver indisponível.
    }
  }, [draft])

  function clearDraft() {
    setDraft(emptyDraft)
    if (isTutorial) return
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
