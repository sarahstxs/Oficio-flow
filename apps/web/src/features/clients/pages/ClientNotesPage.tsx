import { useState, type FormEvent } from 'react'
import { ClientPageLayout, useSelectedClient } from './client-pages'

type SaveStatus = 'saved' | 'error' | null

export default function ClientNotesPage() {
  const client = useSelectedClient()

  return (
    <ClientPageLayout title="Anotações" variant="notes">
      {client ? <NotesEditor key={client.id} clientId={client.id} name={client.name} initialNotes={client.initialNotes} />
        : <p className="client-subpage-empty">Cliente não encontrado.</p>}
    </ClientPageLayout>
  )
}

function NotesEditor({ clientId, name, initialNotes = '' }: { clientId: string; name: string; initialNotes?: string }) {
  const storageKey = `oficio:client-notes:${clientId}`
  const [notes, setNotes] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? initialNotes
    } catch {
      return initialNotes
    }
  })
  const [status, setStatus] = useState<SaveStatus>(null)

  function saveNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // As anotações ficam neste navegador até a integração com a API.
    try {
      window.localStorage.setItem(storageKey, notes)
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="client-notes-form" onSubmit={saveNotes}>
      <label htmlFor="client-notes">{name}</label>
      <textarea
        id="client-notes"
        aria-label={`Anotações de ${name}`}
        placeholder="Escreva suas anotações"
        value={notes}
        onChange={(event) => { setNotes(event.target.value); setStatus(null) }}
      />
      <div className="client-notes-footer">
        {status && (
          <p role="status">{status === 'saved' ? 'Anotações salvas.' : 'Não foi possível salvar neste navegador.'}</p>
        )}
        <button type="submit">Salvar anotações</button>
      </div>
    </form>
  )
}
