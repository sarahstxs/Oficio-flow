import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useOutlet, useSearchParams } from 'react-router'
import InitialPageLayout, { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import ClientDetailsModal from '../components/modals/ClientDetailsModal'
import { customerListPath, useCustomerData, type CustomerPage, type CustomerSummary } from '../customer-api'
import { CustomerFeedback } from './client-pages'
import CustomerPagination from './CustomerPagination'
import './clients-page.css'

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
] as const

export default function ClientsPage() {
  const detailPage = useOutlet()
  const [params] = useSearchParams()
  if (detailPage) return detailPage
  if (params.has('new')) return <Navigate to="/clients/new" replace />
  return <ClientList />
}

function ClientList() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const listRef = useRef<HTMLDivElement>(null)
  const result = useCustomerData<CustomerPage<CustomerSummary>>(customerListPath(search, filter, page), search ? 250 : 0)
  const visibleClients = result.data?.items ?? []

  useLayoutEffect(() => {
    listRef.current?.scrollTo(0, 0)
  }, [search, filter, page])

  return (
    <InitialPageLayout tab="clients">
      <section className="initial-clients" aria-label="Lista de clientes">
        <div className="initial-client-toolbar">
          <label className="initial-client-search">
            <InitialIcon name="search" />
            <input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={search} maxLength={254}
              onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
          </label>
          <Link className="initial-client-add" to="/clients/new">
            <InitialIcon name="plus" /> Novo cliente
          </Link>
        </div>

        <div className="initial-client-filters" role="group" aria-label="Filtrar clientes por situação">
          {filters.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setPage(0) }}>{label}</button>
          ))}
        </div>

        <div ref={listRef} className="initial-client-list initial-scroll-list" role="region" aria-label="Cartões de clientes" tabIndex={0}>
          <CustomerFeedback {...result} empty={visibleClients.length ? undefined : 'Nenhum cliente encontrado.'} />
          {visibleClients.map((client) => (
            <article className="initial-card initial-client-card" key={client.id}>
              <div className="initial-card-top">
                <h3>{client.name}</h3>
                <button className="initial-details" type="button" aria-haspopup="dialog" onClick={() => setSelectedId(client.id)}>
                  Ver detalhes
                </button>
              </div>
              <p>{client.phone && <>{client.phone} - </>}{client.orderCount} {client.orderCount === 1 ? 'Pedido' : 'Pedidos'}</p>
            </article>
          ))}
          <CustomerPagination page={page} totalPages={result.data?.totalPages ?? 0} onChange={setPage} />
        </div>
      </section>
      {selectedId && <ClientDetailsModal customerId={selectedId} onClose={() => setSelectedId(undefined)} />}
    </InitialPageLayout>
  )
}
