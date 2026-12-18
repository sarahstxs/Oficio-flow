import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { authError } from '../../auth/auth-api'
import { catalogApi, type CatalogProduct, type CatalogUnit, type Category } from '../catalog-api'
import { CatalogSubpage } from '../components/CatalogSubpage'
import './products-page.css'

export default function ProductsPage() {
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [units, setUnits] = useState<CatalogUnit[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [availability, setAvailability] = useState('')
  const [editingUnit, setEditingUnit] = useState('')
  const [editingCategory, setEditingCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const request = new AbortController()
    Promise.all([catalogApi.products(request.signal), catalogApi.units(request.signal), catalogApi.categories(request.signal)])
      .then(([nextProducts, nextUnits, nextCategories]) => {
        setProducts(nextProducts)
        setUnits(nextUnits)
        setCategories(nextCategories)
        setReady(true)
      })
      .catch((reason) => { if (!request.signal.aborted) setError(authError(reason)) })
      .finally(() => { if (!request.signal.aborted) setLoading(false) })
    return () => request.abort()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>, resource: 'unit' | 'category' | 'product') {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    setSaving(true)
    setError('')

    try {
      if (resource === 'unit') {
        const body = {
          name,
          abbreviation: String(data.get('abbreviation') ?? '').trim(),
          allowsFraction: data.has('allowsFraction'),
        }
        const saved = editingUnit
          ? await catalogApi.updateUnit(editingUnit, { ...body, active: data.has('active') })
          : await catalogApi.createUnit(body)
        setUnits((current) => editingUnit ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved])
        setEditingUnit('')
      } else if (resource === 'category') {
        const saved = editingCategory
          ? await catalogApi.updateCategory(editingCategory, { name, active: data.has('active') })
          : await catalogApi.createCategory(name)
        setCategories((current) => editingCategory ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved])
        setEditingCategory('')
      } else {
        const product = await catalogApi.createProduct({
          name,
          unitId: String(data.get('unitId') ?? ''),
          unitPrice: String(data.get('unitPrice') ?? '').trim().replace(',', '.'),
          categoryId: String(data.get('categoryId') ?? '') || null,
        })
        navigate(product.id)
      }
      form.reset()
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setSaving(false)
    }
  }

  const selectedUnit = units.find((unit) => unit.id === editingUnit)
  const selectedCategory = categories.find((item) => item.id === editingCategory)
  const visibleProducts = products.filter((product) =>
    (!categoryFilter || product.categoryId === categoryFilter)
    && (!availability || product.active === (availability === 'active')))

  return (
    <CatalogSubpage title="Produtos" className="catalog-products">
      <div className="catalog-management catalog-scroll">
        {loading && <p role="status">Carregando catálogo…</p>}
        {error && <p role="alert">{error}</p>}
        {ready && (
          <>
            <div className="catalog-filters">
              <label>Categoria
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="">Todas</option>
                  {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>Disponibilidade
                <select value={availability} onChange={(event) => setAvailability(event.target.value)}>
                  <option value="">Todos</option><option value="active">Ativos</option><option value="inactive">Inativos</option>
                </select>
              </label>
            </div>
            {visibleProducts.length === 0 && <p>Nenhum produto encontrado.</p>}
            <div className="catalog-product-grid">
              {visibleProducts.map((product) => <Link key={product.id} to={product.id}>{product.name}</Link>)}
            </div>
            <details>
              <summary>Novo produto</summary>
              <form onSubmit={(event) => void submit(event, 'product')}>
                <label>Nome<input name="name" maxLength={160} required /></label>
                <label>Preço por unidade<input name="unitPrice" inputMode="decimal" maxLength={13} required /></label>
                <label>Unidade
                  <select name="unitId" required>
                    <option value="">Selecione</option>
                    {units.filter((unit) => unit.active).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                  </select>
                </label>
                <label>Categoria
                  <select name="categoryId">
                    <option value="">Sem categoria</option>
                    {categories.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                {!units.some((unit) => unit.active) && <p>Cadastre uma unidade de medida para adicionar produtos.</p>}
                <button className="catalog-primary" disabled={saving || !units.some((unit) => unit.active)}>Criar produto</button>
              </form>
            </details>
            <details>
              <summary>Unidades de medida</summary>
              <label>Unidade
                <select value={editingUnit} onChange={(event) => setEditingUnit(event.target.value)} disabled={saving}>
                  <option value="">Nova unidade</option>
                  {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <form key={editingUnit} onSubmit={(event) => void submit(event, 'unit')}>
                <label>Nome<input name="name" defaultValue={selectedUnit?.name} maxLength={60} required /></label>
                <label>Abreviação<input name="abbreviation" defaultValue={selectedUnit?.abbreviation} maxLength={20} required /></label>
                <label><input name="allowsFraction" type="checkbox" defaultChecked={selectedUnit?.allowsFraction} /> Aceita frações</label>
                {selectedUnit && <label><input name="active" type="checkbox" defaultChecked={selectedUnit.active} /> Ativa</label>}
                <button className="catalog-primary" disabled={saving}>Salvar unidade</button>
              </form>
            </details>
            <details>
              <summary>Categorias</summary>
              <label>Categoria
                <select value={editingCategory} onChange={(event) => setEditingCategory(event.target.value)} disabled={saving}>
                  <option value="">Nova categoria</option>
                  {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <form key={editingCategory} onSubmit={(event) => void submit(event, 'category')}>
                <label>Nome<input name="name" defaultValue={selectedCategory?.name} maxLength={100} required /></label>
                {selectedCategory && <label><input name="active" type="checkbox" defaultChecked={selectedCategory.active} /> Ativa</label>}
                <button className="catalog-primary" disabled={saving}>Salvar categoria</button>
              </form>
            </details>
          </>
        )}
      </div>
    </CatalogSubpage>
  )
}
