import { useState } from 'react'
import { CatalogSheet } from '../../../catalog/components/modals/CatalogSheet'
import { customerListPath, useCustomerData, type CustomerPage, type CustomerSummary } from '../../../clients/customer-api'
import { CustomerFeedback } from '../../../clients/pages/client-pages'
import CustomerPagination from '../../../clients/pages/CustomerPagination'
import { InitialIcon } from '../../../dashboard/pages/InitialPageLayout'
import { OrderFilters } from '../../../orders/pages/OrderPageLayout'
import './quote-clients-modal.css'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
] as const

export default function QuoteClientsModal({ onClose, onSelect }: {
  onClose: () => void
  onSelect: (client: CustomerSummary) => void
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [page, setPage] = useState(0)
  const result = useCustomerData<CustomerPage<CustomerSummary>>(customerListPath(search, filter, page), search ? 250 : 0)
  const clients = result.data?.items ?? []

  return (
    <CatalogSheet title="Clientes" className="quote-sheet quote-clients-sheet" onClose={onClose}>
      <div className="quote-clients-toolbar">
        <label className="quote-search">
          <InitialIcon name="search" />
          <input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={search} maxLength={254}
            onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
        </label>
        <OrderFilters options={filters} value={filter} onChange={(value) => { setFilter(value); setPage(0) }} label="Filtrar clientes" />
      </div>
      <div className="quote-clients-list catalog-scroll" role="region" aria-label="Lista de clientes" tabIndex={0}>
        <CustomerFeedback {...result} empty={clients.length ? undefined : 'Nenhum cliente encontrado.'} />
        {clients.map((client) => (
          <button type="button" key={client.id} className="quote-client-card" onClick={() => onSelect(client)}>
            <strong>{client.name}</strong>
            <span>{[client.phone, `${client.orderCount} ${client.orderCount === 1 ? 'Pedido' : 'Pedidos'}`].filter(Boolean).join(' - ')}</span>
          </button>
        ))}
        <CustomerPagination page={page} totalPages={result.data?.totalPages ?? 0} onChange={setPage} />
      </div>
    </CatalogSheet>
  )
}
