import { useLayoutEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import './orders-page.css'

export function OrderPageLayout({ title, back, variant, children }: {
  title: string
  back: string
  variant?: 'items' | 'status'
  children: ReactNode
}) {
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [title, back])

  return (
    <div className={variant ? `order-page order-page--${variant}` : 'order-page'}>
      <main className="order-page-content">
        <header className="order-page-header">
          <Link className="order-back" to={back} aria-label="Voltar"><span aria-hidden="true" /></Link>
          <h1>{title}</h1>
        </header>
        {children}
      </main>
    </div>
  )
}

export function OrderSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="order-search">
      <InitialIcon name="search" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export function OrderFilters<T extends string>({ options, value, onChange, label }: {
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div className="order-filters" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
