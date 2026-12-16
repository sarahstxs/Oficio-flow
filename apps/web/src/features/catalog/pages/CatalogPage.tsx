import { Link } from 'react-router'
import InitialPageLayout from '../../dashboard/pages/InitialPageLayout'
import './catalog-page.css'

const tiles = [
  { label: 'Produtos', path: 'products', icon: 'M7 12h34v26a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5Zm5 4v21h24V16H12ZM4 5a2 2 0 0 1 2-2h36a2 2 0 0 1 2 2v11H4Zm5 3v4h30V8Zm12 13h6v7h6l-9 8-9-8h6Z' },
  { label: 'Negócio', path: 'business', icon: 'M9 3h30a5 5 0 0 1 5 5v31a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 26v6h6l15-15-6-6Zm17-17 6 6 3-3-6-6Z' },
  { label: 'Endereço', path: 'address', icon: 'M1 23 24 2l23 21h-7v19H8V23Zm23-10a9 9 0 0 0-9 9c0 7 9 16 9 16s9-9 9-16a9 9 0 0 0-9-9Zm0 5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z' },
]

export default function CatalogPage() {
  return (
    <InitialPageLayout tab="catalog">
      <nav className="catalog-tiles" aria-label="Catálogo e configurações">
        {tiles.map(({ label, path, icon }) => (
          <Link key={path} to={path}>
            <svg viewBox="0 0 48 48" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={icon} /></svg>
            <strong>{label}</strong>
          </Link>
        ))}
      </nav>
    </InitialPageLayout>
  )
}
