import { useState, type FormEvent } from 'react'
import { authError, authRequest } from '../../auth/auth-api'
import { customerPath, type Customer } from '../customer-api'
import { ClientPageLayout, CustomerFeedback, useSelectedClient } from './client-pages'

export default function ClientNotesPage() {
  const result = useSelectedClient()

  return (
    <ClientPageLayout title="Anotações" variant="notes">
      {result.data ? <NotesEditor key={result.data.id} client={result.data} /> : <CustomerFeedback {...result} />}
    </ClientPageLayout>
  )
}

function NotesEditor({ client }: { client: Customer }) {
  const [notes, setNotes] = useState(client.notes ?? '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function saveNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await authRequest(customerPath(client.id) + '/notes', 'PUT', { notes })
      setMessage('Anotações salvas.')
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="client-notes-form" onSubmit={saveNotes}>
      <label htmlFor="client-notes">{client.name}</label>
      <textarea id="client-notes" placeholder="Escreva suas anotações" value={notes} disabled={saving}
        onChange={(event) => { setNotes(event.target.value); setMessage(''); setError('') }} />
      <div className="client-notes-footer">
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar anotações'}</button>
      </div>
    </form>
  )
}
