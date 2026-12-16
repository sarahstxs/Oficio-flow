import { useState } from 'react'
import { CatalogSheet } from '../../../catalog/components/modals/CatalogSheet'
import { matchesClientSearch, readCreatedClients, sampleClients } from '../../../clients/pages/client-directory'
import type { Client } from '../../../clients/pages/client-pages'
import { InitialIcon } from '../../../dashboard/pages/InitialPageLayout'
import { OrderFilters } from '../../../orders/pages/OrderPageLayout'
import './quote-clients-modal.css'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
] as const

export default function QuoteClientsModal({ onClose, onSelect }: { onClose: () => void; onSelect: (client: Client) => void }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [clients] = useState(() => [...readCreatedClients(), ...sampleClients])
  const visibleClients = clients.filter((client) => matchesClientSearch(client, search) && (filter === 'all' || client.active === (filter === 'active')))

  return (
    <CatalogSheet title="Clientes" className="quote-sheet quote-clients-sheet" onClose={onClose}>
      <div className="quote-clients-toolbar">
        <label className="quote-search">
          <InitialIcon name="search" />
          <input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <OrderFilters options={filters} value={filter} onChange={setFilter} label="Filtrar clientes" />
      </div>
      <div className="quote-clients-list catalog-scroll" role="region" aria-label="Lista de clientes" tabIndex={0}>
        {!visibleClients.length && <p role="status">Nenhuma cliente encontrada.</p>}
        {visibleClients.map((client) => (
          <button type="button" key={client.id} className="quote-client-card" onClick={() => onSelect(client)}>
            <strong>{client.name}</strong>
            <span>{[client.phone, `${client.orders} ${client.orders === 1 ? 'Pedido' : 'Pedidos'}`].filter(Boolean).join(' - ')}</span>
          </button>
        ))}
      </div>
    </CatalogSheet>
  )
}
