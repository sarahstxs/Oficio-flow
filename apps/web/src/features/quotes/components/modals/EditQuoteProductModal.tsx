import type { QuoteLine } from '../../quote-draft'
import AddQuoteProductModal, { type QuoteProductModalProps } from './AddQuoteProductModal'

export default function EditQuoteProductModal({ line, onClose, onSave }: Omit<QuoteProductModalProps, 'product' | 'line'> & { line: QuoteLine }) {
  return <AddQuoteProductModal product={line.product} line={line} onClose={onClose} onSave={onSave} />
}
