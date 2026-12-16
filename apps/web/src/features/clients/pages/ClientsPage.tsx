import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useOutlet, useSearchParams } from 'react-router'
import InitialPageLayout, { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import ClientDetailsModal from '../components/modals/ClientDetailsModal'
import type { Client, ClientOutlet, NewClient } from './client-pages'
import { clientsStorageKey, matchesClientSearch, readCreatedClients, sampleClients } from './client-directory'
import './clients-page.css'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
] as const

type Filter = (typeof filters)[number]['value']

export default function ClientsPage() {
  const [createdClients, setCreatedClients] = useState(readCreatedClients)
  const clients = [...createdClients, ...sampleClients]
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedClient, setSelectedClient] = useState<Client>()
  const [params] = useSearchParams()
  const detailPage = useOutlet({ clients, addClient } satisfies ClientOutlet)
  const showingDetailPage = detailPage !== null
  const listRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    // Ao pesquisar ou filtrar, mantém o início da lista visível.
    listRef.current?.scrollTo(0, 0)
  }, [search, filter, showingDetailPage])

  const visibleClients = clients.filter((client) => {
    const matchesStatus = filter === 'all' || client.active === (filter === 'active')
    return matchesStatus && matchesClientSearch(client, search)
  })

  function addClient(data: NewClient) {
    const client = { ...data, id: crypto.randomUUID(), orders: 0, active: true }

    // O cadastro fica no navegador enquanto a API não está conectada.
    try {
      const next = [client, ...readCreatedClients()]
      window.localStorage.setItem(clientsStorageKey, JSON.stringify(next))
      setCreatedClients(next)
      setSearch('')
      setFilter('all')
      return true
    } catch {
      return false
    }
  }

  if (detailPage) return detailPage
  if (params.has('new')) return <Navigate to="/clients/new" replace />

  return (
    <InitialPageLayout tab="clients">
      <section className="initial-clients" aria-label="Lista de clientes">
        <div className="initial-client-toolbar">
          <label className="initial-client-search">
            <InitialIcon name="search" />
            <input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <Link className="initial-client-add" to="/clients/new">
            <InitialIcon name="plus" /> Add. Cliente
          </Link>
        </div>

        <div className="initial-client-filters" role="group" aria-label="Filtrar clientes por situação">
          {filters.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>

        <div ref={listRef} className="initial-client-list initial-scroll-list" role="region" aria-label="Cartões de clientes" tabIndex={0}>
          {visibleClients.length === 0 && <p className="initial-empty" role="status">Nenhum cliente encontrado.</p>}
          {visibleClients.map((client) => (
            <article className="initial-card initial-client-card" key={client.id}>
              <div className="initial-card-top">
                <h3>{client.name}</h3>
                <button className="initial-details" type="button" aria-haspopup="dialog" onClick={() => setSelectedClient(client)}>
                  Ver detalhes
                </button>
              </div>
              <p>{client.phone && <>{client.phone} - </>}{client.orders} {client.orders === 1 ? 'Pedido' : 'Pedidos'}</p>
            </article>
          ))}
        </div>
      </section>
      {selectedClient && <ClientDetailsModal client={selectedClient} onClose={() => setSelectedClient(undefined)} />}
    </InitialPageLayout>
  )
}
