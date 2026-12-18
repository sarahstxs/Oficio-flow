import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCustomerData, type CustomerPage, type CustomerSummary } from '../../clients/customer-api'
import { useAccountProfile } from '../../auth/RequireSession'
import './initial-page.css'

const iconPaths = {
  money: 'M12 2v20m5-16h-7a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H7',
  prepare: 'M13 20H4V4h16v7M4 8h16m-11 4h4m-4 4h2m3 5 1-4 6-5 2 2-6 6z',
  ready: 'M3 5h14v12H3zM3 9h14m-8 8h2m5 2 2 2 5-6',
  check: 'm3 12 6 6 12-12',
  close: 'm4 4 16 16M20 4 4 20',
  pin: 'M12 21s6-6.3 6-11a6 6 0 1 0-12 0c0 4.7 6 11 6 11Zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 20a8 8 0 0 1 16 0',
  calendar: 'M3 5h18v16H3zM7 2v6m10-6v6M3 10h18m-13 4h.1m4 0h.1m4 0h.1m-8.2 3h.1m4 0h.1m4 0h.1',
  agenda: 'M3 5h18v16H3zM7 2v6m10-6v6M3 9h18',
  clients: 'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 19v-2a6 4 0 0 1 12 0v2ZM2 19v-2a4 3 0 0 1 2-2.6M22 19v-2a4 3 0 0 0-2-2.6M5 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm16 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  orders: 'M5 3h15v18H5zM9 3v18M4 7h3m-3 5h3m-3 5h3m10-14v6',
  catalog: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12h.2m4.8 0h.2m4.8 0h.2',
  plus: 'M4 12h16M12 4v16',
  notes: 'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5',
  edit: 'm13 6 5 5M4 20l5-1L20 8l-5-5L4 14z',
  search: 'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 6 6',
}

export function InitialIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg className={name === 'home' ? 'initial-icon initial-icon--home' : 'initial-icon'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  )
}

const activeDockIcons = {
  home: 'M2 11 12 2l10 9h-2v10h-6v-7h-4v7H4V11z',
  orders: 'M7 2h13a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7V2ZM2 5h4v2H2zm0 6h4v2H2zm0 6h4v2H2z',
  agenda: 'M7 2h2v3h6V2h2v3h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3z',
  catalog: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22ZM7 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
}

function DockIcon({ name, active }: { name: keyof typeof activeDockIcons; active: boolean }) {
  return active ? (
    <svg className="initial-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d={activeDockIcons[name]} />
    </svg>
  ) : <InitialIcon name={name} />
}

export default function InitialPageLayout({ tab, children }: { tab: 'week' | 'clients' | 'orders' | 'calendar' | 'catalog'; children: ReactNode }) {
  const pageClass = {
    week: 'initial-page--fixed initial-page--dashboard',
    clients: 'initial-page--fixed',
    orders: 'initial-page--fixed initial-page--orders',
    calendar: 'initial-page--agenda',
    catalog: 'initial-page--catalog',
  }[tab]
  const { profile } = useAccountProfile()
  const firstName = profile.user.fullName.trim().split(/\s+/)[0]
  const title = { week: `Olá, ${firstName}`, clients: 'Clientes', orders: 'Pedidos', calendar: 'Agenda', catalog: 'Catálogo' }[tab]
  const route = { week: '/dashboard', clients: '/clients', orders: '/orders', calendar: '/calendar', catalog: '/catalog' }[tab]
  const homeActive = tab === 'week' || tab === 'clients'
  const customers = useCustomerData<CustomerPage<CustomerSummary>>(homeActive ? '/customers?size=1' : undefined)
  const customerCount = customers.data?.totalElements

  return (
    <div className={`initial-page ${pageClass}`}>
      <main className="initial-content">
        <header className="initial-header">
          <div className="initial-header-copy">
            <Link className="oficio-wordmark" to="/dashboard" aria-label="Ofício, início">
              <img src="/images/oficio-logo.png" alt="Ofício" />
            </Link>
            <h1>{title}</h1>
            <p>{profile.business.businessName}</p>
          </div>
          <Link className="initial-profile" to="/profile" state={{ from: route }} aria-label="Perfil">
            <InitialIcon name="profile" />
          </Link>
        </header>

        {homeActive && (
          <nav className="initial-overview" aria-label="Visão geral">
            <Link className="initial-tile" to="/dashboard" aria-current={tab === 'week' ? 'page' : undefined}>
              <strong>Minha semana</strong>
              <InitialIcon name="calendar" />
              <span>Entregas programadas</span>
            </Link>
            <Link className="initial-tile" to="/clients" aria-current={tab === 'clients' ? 'page' : undefined}>
              <strong>Clientes</strong>
              <InitialIcon name="clients" />
              <span aria-live="polite">
                {customerCount === undefined
                  ? (customers.error ? 'Total indisponível' : 'Carregando…')
                  : customerCount.toLocaleString('pt-BR') + (customerCount === 1 ? ' cliente' : ' clientes')}
              </span>
            </Link>
          </nav>
        )}

        {children}
      </main>

      <nav className="initial-dock" aria-label="Menu principal">
        <Link to="/dashboard" aria-current={homeActive ? 'page' : undefined}><DockIcon name="home" active={homeActive} />Início</Link>
        <Link to="/orders" aria-current={tab === 'orders' ? 'page' : undefined}><DockIcon name="orders" active={tab === 'orders'} />Pedidos</Link>
        <div className="initial-dock-center">
          <Link to="/quotes/new" state={{ from: route }} aria-label="Criar orçamento"><InitialIcon name="plus" /></Link>
        </div>
        <Link to="/calendar" aria-current={tab === 'calendar' ? 'page' : undefined}><DockIcon name="agenda" active={tab === 'calendar'} />Agenda</Link>
        <Link to="/catalog" aria-current={tab === 'catalog' ? 'page' : undefined}><DockIcon name="catalog" active={tab === 'catalog'} />Catálogo</Link>
      </nav>
    </div>
  )
}
