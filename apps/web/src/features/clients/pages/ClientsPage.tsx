import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useOutlet, useSearchParams } from 'react-router'
import InitialPageLayout, { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import ClientDetailsModal from '../components/modals/ClientDetailsModal'
import type { Client } from './client-pages'
import './clients-page.css'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
] as const

type Filter = (typeof filters)[number]['value']

// A lista replica os cartões do protótipo enquanto a API não está conectada.
const sampleClients: Client[] = [1, 2, 3, 4].map((id) => ({
  id: String(id),
  name: 'Marina Silva',
  phone: '(11) 95677-6155',
  email: 'Marina.silva@gmail.com.br',
  orders: 12,
  active: id !== 4,
}))

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

export default function ClientsPage() {
  const [clients, setClients] = useState(sampleClients)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedClient, setSelectedClient] = useState<Client>()
  const [params, setParams] = useSearchParams()
  const showAddForm = params.has('new')
  const query = normalizeSearch(search)
  const detailPage = useOutlet({ clients })
  const listRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    // Ao pesquisar, filtrar ou abrir o cadastro, mantém o início da lista visível.
    listRef.current?.scrollTo(0, 0)
  }, [search, filter, showAddForm])

  const visibleClients = clients.filter((client) => {
    const matchesStatus = filter === 'all' || client.active === (filter === 'active')
    const matchesSearch = normalizeSearch(client.name).includes(query)
      || client.phone.includes(query)
      || (/^\d+$/.test(query) && client.phone.replace(/\D/g, '').includes(query))
    return matchesStatus && matchesSearch
  })

  function showForm(open: boolean) {
    const next = new URLSearchParams(params)
    if (open) next.set('new', '1')
    else next.delete('new')
    setParams(next, { replace: true })
  }

  function addClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const phone = String(data.get('phone') ?? '').trim()
    if (!name || !phone) return

    // O cadastro de demonstração vale somente durante a visita a esta tela.
    setClients((current) => [{ id: crypto.randomUUID(), name, phone, orders: 0, active: true }, ...current])
    setSearch('')
    setFilter('all')
    showForm(false)
  }

  if (detailPage) return detailPage

  return (
    <InitialPageLayout tab="clients">
      <section className="initial-clients" aria-label="Lista de clientes">
        <div className="initial-client-toolbar">
          <label className="initial-client-search">
            <InitialIcon name="search" />
            <input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <button className="initial-client-add" type="button" aria-expanded={showAddForm} onClick={() => showForm(!showAddForm)}>
            <InitialIcon name="plus" /> Add. Cliente
          </button>
        </div>

        <div className="initial-client-filters" role="group" aria-label="Filtrar clientes por situação">
          {filters.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>

        <div ref={listRef} className="initial-client-list initial-scroll-list" role="region" aria-label="Cartões de clientes" tabIndex={0}>
          {showAddForm && (
            <form className="initial-card initial-client-form" onSubmit={addClient}>
              <h2>Adicionar cliente</h2>
              <label>Nome<input name="name" autoComplete="off" required /></label>
              <label>Telefone<input name="phone" type="tel" autoComplete="off" required /></label>
              <div className="initial-card-bottom">
                <button className="initial-details" type="button" onClick={() => showForm(false)}>Cancelar</button>
                <button className="initial-client-add" type="submit">Adicionar</button>
              </div>
            </form>
          )}
          {visibleClients.length === 0 && <p className="initial-empty" role="status">Nenhum cliente encontrado.</p>}
          {visibleClients.map((client) => (
            <article className="initial-card initial-client-card" key={client.id}>
              <div className="initial-card-top">
                <h3>{client.name}</h3>
                <button className="initial-details" type="button" aria-haspopup="dialog" onClick={() => setSelectedClient(client)}>
                  Ver detalhes
                </button>
              </div>
              <p>{client.phone} - {client.orders} {client.orders === 1 ? 'Pedido' : 'Pedidos'}</p>
            </article>
          ))}
        </div>
      </section>
      {selectedClient && <ClientDetailsModal client={selectedClient} onClose={() => setSelectedClient(undefined)} />}
    </InitialPageLayout>
  )
}
