import type { ReactNode } from 'react'
import { Link } from 'react-router'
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
  home: 'M1 11 12 1l11 10-2 2-2-2v11h-5v-7h-4v7H5V11l-2 2z',
  orders: 'M5 3h15v18H5zM9 3v18M4 7h3m-3 5h3m-3 5h3m10-14v6',
  catalog: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12h.2m4.8 0h.2m4.8 0h.2',
  plus: 'M4 12h16M12 4v16',
  search: 'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 6 6',
}

export function InitialIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg className="initial-icon" viewBox="0 0 24 24" fill={name === 'home' ? 'currentColor' : 'none'} stroke={name === 'home' ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  )
}

export default function InitialPageLayout({ tab, children }: { tab: 'week' | 'clients' | 'orders' | 'calendar' | 'catalog'; children: ReactNode }) {
  const pageClass = {
    week: 'initial-page--fixed initial-page--dashboard',
    clients: 'initial-page--fixed',
    orders: 'initial-page--fixed initial-page--orders',
    calendar: 'initial-page--agenda',
    catalog: 'initial-page--catalog',
  }[tab]

  return (
    <div className={`initial-page ${pageClass}`}>
      <main className="initial-content">
        {(tab === 'week' || tab === 'clients') && <>
          <header className="initial-header">
            <div>
              <p>QUARTA-FEIRA, 14 DE JANEIRO</p>
              <h1>Bom dia, Sarah</h1>
            </div>
            <Link className="initial-profile" to="/profile" state={{ from: tab === 'clients' ? '/clients' : '/dashboard' }} aria-label="Perfil">
              <InitialIcon name="profile" />
            </Link>
          </header>

          <nav className="initial-overview" aria-label="Visão geral">
            <Link className="initial-tile" to="/dashboard" aria-current={tab === 'week' ? 'page' : undefined}>
              <strong>Minha<br />semana</strong>
              <InitialIcon name="calendar" />
              <span>4 entregas</span>
            </Link>
            <Link className="initial-tile" to="/clients" aria-current={tab === 'clients' ? 'page' : undefined}>
              <strong>Clientes</strong>
              <InitialIcon name="clients" />
              <span>44 Clientes</span>
            </Link>
          </nav>
        </>}

        {children}
      </main>

      <nav className="initial-dock" aria-label="Menu principal">
        <Link to="/dashboard" aria-current={tab === 'week' || tab === 'clients' ? 'page' : undefined}><InitialIcon name="home" />Início</Link>
        <Link to="/orders" aria-current={tab === 'orders' ? 'page' : undefined}><InitialIcon name="orders" />Pedidos</Link>
        <div className="initial-dock-center">
          <Link to="/quotes/new" state={{ from: { week: '/dashboard', clients: '/clients', orders: '/orders', calendar: '/calendar', catalog: '/catalog' }[tab] }} aria-label="Criar orçamento"><InitialIcon name="plus" /></Link>
        </div>
        <Link to="/calendar" aria-current={tab === 'calendar' ? 'page' : undefined}><InitialIcon name="agenda" />Agenda</Link>
        <Link to="/catalog" aria-current={tab === 'catalog' ? 'page' : undefined}><InitialIcon name="catalog" />Catálogo</Link>
      </nav>
    </div>
  )
}
