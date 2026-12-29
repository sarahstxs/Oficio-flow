import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { authError, authRequest } from '../../auth/auth-api'
import { customerPath, useCustomerData, type Customer, type CustomerInput } from '../customer-api'
import { ClientPageLayout, CustomerFeedback } from './client-pages'
import { Link } from 'react-router'
import './create-client-page.css'

export default function CreateClientPage() {
  const { clientId } = useParams()
  const result = useCustomerData<Customer>(clientId ? customerPath(clientId) : undefined)

  return (
    <ClientPageLayout title={clientId ? 'Editar cliente' : 'Adicionar cliente'} variant="create">
      {clientId && !result.data ? <CustomerFeedback {...result} />
        : <ClientForm key={clientId ?? 'new'} client={result.data} />}
    </ClientPageLayout>
  )
}

function ClientForm({ client }: { client?: Customer }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    if (!field('name')) {
      setError('Informe o nome do cliente.')
      return
    }
    const input: CustomerInput = { name: field('name'), phone: field('phone') || null, email: field('email') || null }
    setError('')
    setSaving(true)
    try {
      if (client) {
        await authRequest(customerPath(client.id), 'PATCH', { ...input, active: data.get('active') === 'true' })
      } else {
        await authRequest('/customers', 'POST', { ...input, notes: String(data.get('notes') ?? ''),
          authorizationConfirmed: data.has('authorizationConfirmed') })
      }
      navigate('/clients', { replace: true })
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="client-create-form" onSubmit={handleSubmit} onChange={() => setError('')}>
      <div className="client-create-fields">
        <label>
          Nome
          <input name="name" type="text" autoComplete="name" placeholder="Nome do cliente" defaultValue={client?.name} maxLength={160} required />
        </label>
        <label>
          Telefone (opcional)
          <input name="phone" type="tel" autoComplete="tel" placeholder="(11) 99999-9999" defaultValue={client?.phone ?? ''} maxLength={30} />
        </label>
        <label>
          E-mail (opcional)
          <input name="email" type="email" autoComplete="email" placeholder="doces@oficio.com.br" defaultValue={client?.email ?? ''} maxLength={254} />
        </label>
        {client ? (
          <label>
            Situação
            <select name="active" defaultValue={String(client.active)}>
              <option value="true">Ativo</option>
              <option value="false">Inativo</option>
            </select>
          </label>
        ) : (
          <label>
            Anotações
            <textarea name="notes" maxLength={4000} placeholder="Evite incluir dados sensíveis" />
          </label>
        )}
      </div>
      <div className="client-create-footer">
        {!client && <label className="legal-check">
          <input type="checkbox" name="authorizationConfirmed" required />
          <span>Confirmo que posso cadastrar estes dados para atender o cliente. <Link to="/legal/privacidade" target="_blank" rel="noopener">Ver política de privacidade (nova aba)</Link>.</span>
        </label>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? 'Salvando…' : client ? 'Salvar cliente' : 'Cadastrar cliente'}</button>
      </div>
    </form>
  )
}
