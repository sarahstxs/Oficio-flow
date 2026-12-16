import type { ReactNode } from 'react'
import { Link, type To } from 'react-router'
import './catalog-subpage.css'

export function CatalogSubpage({ title, back = '/catalog', backState, className = '', children }: {
  title: string
  back?: To
  backState?: unknown
  className?: string
  children: ReactNode
}) {
  return (
    <main className={`catalog-subpage ${className}`}>
      <div className="catalog-subpage-content">
        <header className="catalog-subpage-heading">
          <Link to={back} state={backState} aria-label="Voltar"><span aria-hidden="true" /></Link>
          <h1>{title}</h1>
        </header>
        {children}
      </div>
    </main>
  )
}
