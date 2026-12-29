import { useLayoutEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { customerPath, useCustomerData, type Customer } from '../customer-api'
import './client-pages.css'

export function useSelectedClient() {
  const { clientId } = useParams()
  return useCustomerData<Customer>(clientId ? customerPath(clientId) : undefined)
}

export function CustomerFeedback({ loading, error, reload, empty }: {
  loading: boolean
  error?: string
  reload: () => void
  empty?: string
}) {
  if (loading) return <p className="client-subpage-empty" role="status">Carregando…</p>
  if (error) return (
    <p className="client-subpage-empty" role="alert">
      {error} <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={reload}>Tentar novamente</button>
    </p>
  )
  return empty ? <p className="client-subpage-empty" role="status">{empty}</p> : null
}

export function ClientPageLayout({ title, variant, children }: { title: string; variant: 'notes' | 'orders' | 'create'; children: ReactNode }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [variant])

  return (
    <div className={`client-subpage client-subpage--${variant}`}>
      <main className="client-subpage-content">
        <header className="client-subpage-header">
          <Link to="/clients" aria-label="Voltar à lista de clientes">
            <span aria-hidden="true" />
          </Link>
          <h1>{title}</h1>
        </header>
        {children}
      </main>
    </div>
  )
}
