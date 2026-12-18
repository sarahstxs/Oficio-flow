import { useState, type FormEvent } from 'react'
import { currency } from '../../../orders/pages/order-demo'
import { sampleDescription, type ProductOption } from '../../pages/product-settings'
import { authError } from '../../../auth/auth-api'
import { CatalogSheet } from './CatalogSheet'

export type OptionFormProps = {
  onClose: () => void
  onSave: (entry: ProductOption) => void | Promise<void>
}

export function ProductOptionForm({ title, entry, onClose, onSave }: OptionFormProps & { title: string; entry?: ProductOption }) {
  const [error, setError] = useState('')

  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const rawPrice = String(fields.get('price') ?? '').trim().replace(/^R\$\s*/, '')
    const normalized = rawPrice.includes(',') ? rawPrice.replaceAll('.', '').replace(',', '.') : rawPrice
    const price = Number(normalized)

    if (!name || !/^\d+(\.\d{1,2})?$/.test(normalized) || !Number.isFinite(price)) {
      setError('Preencha o nome e informe um valor válido.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave({ id: entry?.id ?? crypto.randomUUID(), name, price, description: String(fields.get('description') ?? '').trim() })
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <CatalogSheet title={title} className="catalog-sheet--form" onClose={onClose}>
      <form className="catalog-option-form" onSubmit={submit}>
        <div className="catalog-option-fields">
          <label>Nome<input name="name" defaultValue={entry?.name} placeholder="Boneco da barbie" required /></label>
          <label>Valor (adicional)<input name="price" inputMode="decimal" defaultValue={entry ? currency.format(entry.price) : undefined} placeholder="R$ 34,00" required /></label>
          <label>Descrição<textarea name="description" defaultValue={entry?.description} placeholder={sampleDescription} /></label>
        </div>
        <div className="catalog-option-form-footer">
          {error && <p role="alert">{error}</p>}
          <button className="catalog-primary" type="submit" disabled={saving}>Salvar produto</button>
        </div>
      </form>
    </CatalogSheet>
  )
}
