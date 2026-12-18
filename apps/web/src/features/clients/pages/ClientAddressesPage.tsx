import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { authError, authRequest } from '../../auth/auth-api'
import { usePostalAddress } from '../../business/use-postal-address'
import { customerPath, useCustomerData, type CustomerAddress } from '../customer-api'
import { ClientPageLayout, CustomerFeedback } from './client-pages'
import './create-client-page.css'

const fields = [
  { name: 'label', label: 'Identificação (opcional)', maxLength: 60 },
  { name: 'postalCode', label: 'CEP', maxLength: 9, required: true, pattern: '[0-9]{5}-?[0-9]{3}' },
  { name: 'street', label: 'Rua', maxLength: 160, required: true },
  { name: 'streetNumber', label: 'Número', maxLength: 30, required: true },
  { name: 'addressLine2', label: 'Complemento (opcional)', maxLength: 120 },
  { name: 'district', label: 'Bairro', maxLength: 100, required: true },
  { name: 'city', label: 'Cidade', maxLength: 100, required: true },
  { name: 'stateCode', label: 'Estado', maxLength: 50, required: true },
] as const

export default function ClientAddressesPage() {
  const { clientId } = useParams()
  const path = clientId ? customerPath(clientId) + '/addresses' : undefined
  const result = useCustomerData<CustomerAddress[]>(path)
  const [editing, setEditing] = useState<CustomerAddress | 'new'>()

  return (
    <ClientPageLayout title="Endereços do cliente" variant="create">
      {path && editing ? <AddressForm key={editing === 'new' ? 'new' : editing.id} path={path}
        address={editing === 'new' ? undefined : editing} onCancel={() => setEditing(undefined)}
        onSaved={() => { setEditing(undefined); result.reload() }} /> : (
        <div className="client-addresses">
          <CustomerFeedback {...result} empty={result.data?.length === 0 ? 'Nenhum endereço cadastrado.' : undefined} />
          {result.data?.map((address) => (
            <article className="initial-card" key={address.id}>
              <h2>{address.label || address.street}{address.isDefault && ' (padrão)'}</h2>
              <p>{[address.street, address.streetNumber, address.addressLine2, address.district, address.city, address.stateCode, address.postalCode].filter(Boolean).join(', ')}</p>
              <button type="button" onClick={() => setEditing(address)}>Editar endereço</button>
            </article>
          ))}
          {result.data && <button type="button" className="client-address-add" onClick={() => setEditing('new')}>Adicionar endereço</button>}
        </div>
      )}
    </ClientPageLayout>
  )
}

function AddressForm({ path, address, onCancel, onSaved }: {
  path: string
  address?: CustomerAddress
  onCancel: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { field, postalCode, status } = usePostalAddress({
    zip: address?.postalCode ?? '',
    street: address?.street ?? '',
    district: address?.district ?? '',
    city: address?.city ?? '',
    state: address?.stateCode ?? '',
  })
  const lookupFields = {
    postalCode,
    street: field('street'),
    district: field('district'),
    city: field('city'),
    stateCode: field('state'),
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const fieldsInput = Object.fromEntries(fields.map(({ name }) => [name, String(data.get(name) ?? '').trim() || null]))
    setSaving(true)
    setError('')
    try {
      await authRequest(address ? path + '/' + encodeURIComponent(address.id) : path,
        address ? 'PATCH' : 'POST', { ...fieldsInput, isDefault: data.has('isDefault') })
      onSaved()
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="client-create-form" onSubmit={save}>
      <div className="client-create-fields">
        {fields.map(({ name, label, ...input }) => {
          const bindings = name in lookupFields
            ? lookupFields[name as keyof typeof lookupFields]
            : { defaultValue: address?.[name] ?? '' }
          return (
            <label key={name}>
              {label}
              <input name={name} {...input} {...bindings} aria-describedby={name === 'postalCode' ? 'client-postal-status' : undefined} />
              {name === 'postalCode' && <span id="client-postal-status" role="status">{status}</span>}
            </label>
          )
        })}
        <label className="client-address-default">
          <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} /> Usar como endereço padrão
        </label>
      </div>
      <div className="client-create-footer client-address-footer">
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar endereço'}</button>
        <button type="button" disabled={saving} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}
