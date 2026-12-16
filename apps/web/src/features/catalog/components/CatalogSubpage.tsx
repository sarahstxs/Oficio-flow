import type { ReactNode } from 'react'
import { Link } from 'react-router'
import './catalog-subpage.css'

export function CatalogSubpage({ title, back = '/catalog', className = '', children }: {
  title: string
  back?: string
  className?: string
  children: ReactNode
}) {
  return (
    <main className={`catalog-subpage ${className}`}>
      <div className="catalog-subpage-content">
        <header className="catalog-subpage-heading">
          <Link to={back} aria-label="Voltar"><span aria-hidden="true" /></Link>
          <h1>{title}</h1>
        </header>
        {children}
      </div>
    </main>
  )
}
