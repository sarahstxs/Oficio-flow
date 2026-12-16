import { Link } from 'react-router'
import { CatalogSubpage } from '../components/CatalogSubpage'
import { catalogProducts } from './catalog-products'
import './products-page.css'

export default function ProductsPage() {
  return (
    <CatalogSubpage title="Produtos" className="catalog-products">
      <div className="catalog-product-grid catalog-scroll" role="region" aria-label="Lista de produtos" tabIndex={0}>
        {catalogProducts.map((product) => <Link key={product.id} to={product.id}>{product.name}</Link>)}
      </div>
    </CatalogSubpage>
  )
}
