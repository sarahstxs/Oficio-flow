import { useLayoutEffect, type ReactNode } from 'react'
import { Link, useOutletContext, useParams } from 'react-router'
import './client-pages.css'

export type Client = {
  id: string
  name: string
  phone: string
  email?: string
  orders: number
  active: boolean
}

export function useSelectedClient() {
  const { clientId } = useParams()
  const { clients } = useOutletContext<{ clients: Client[] }>()
  return clients.find((client) => client.id === clientId)
}

export function ClientPageLayout({ title, variant, children }: { title: string; variant: 'notes' | 'orders'; children: ReactNode }) {
  useLayoutEffect(() => {
    // As páginas de detalhes começam no topo ao sair da lista de clientes.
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
