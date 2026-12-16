import { useState, type FormEvent } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import { ClientPageLayout, type ClientOutlet } from './client-pages'
import './create-client-page.css'

export default function CreateClientPage() {
  const { addClient } = useOutletContext<ClientOutlet>()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()

    if (!name) {
      setError('Informe o nome do cliente.')
      return
    }

    const saved = addClient({
      name,
      phone: String(data.get('phone') ?? '').trim(),
      email: String(data.get('email') ?? '').trim() || undefined,
      initialNotes: String(data.get('notes') ?? ''),
    })

    if (!saved) {
      setError('Não foi possível salvar o cliente neste navegador.')
      return
    }

    navigate('/clients', { replace: true })
  }

  return (
    <ClientPageLayout title="Adicionar cliente" variant="create">
      <form className="client-create-form" onSubmit={handleSubmit} onChange={() => { if (error) setError('') }}>
        <div className="client-create-fields">
          <label>
            Nome
            <input name="name" type="text" autoComplete="name" placeholder="Nome do cliente" maxLength={120} required />
          </label>
          <label>
            Telefone (opcional)
            <input name="phone" type="tel" autoComplete="tel" placeholder="(11) 99999-9999" maxLength={30} />
          </label>
          <label>
            E-mail (opcional)
            <input name="email" type="email" autoComplete="email" placeholder="doces@oficio.com.br" maxLength={254} />
          </label>
          <label>
            Anotações
            <textarea name="notes" placeholder="Digite suas anotações aqui" />
          </label>
        </div>

        <div className="client-create-footer">
          {error && <p role="alert">{error}</p>}
          <button type="submit">Cadastrar cliente</button>
        </div>
      </form>
    </ClientPageLayout>
  )
}
