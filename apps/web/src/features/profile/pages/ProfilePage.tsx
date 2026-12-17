import { readCatalogValue } from '../../catalog/components/catalog-storage'
import { useCustomerData, type CustomerPage, type CustomerSummary } from '../../clients/customer-api'
import { demoOrders } from '../../orders/pages/order-demo'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { authError, authRequest } from '../../auth/auth-api'
import { useAccountProfile } from '../../auth/RequireSession'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { profileBackPath } from '../profile-data'
import './profile-page.css'

export default function ProfilePage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { profile: { user, business } } = useAccountProfile()
  const [quotes, setQuotes] = useState<number>()
  const customers = useCustomerData<CustomerPage<CustomerSummary>>('/customers?size=1')
  const [statsError, setStatsError] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    authRequest<{ quotesCreated: number }>('/me/stats', 'GET', undefined, controller.signal)
      .then(({ quotesCreated }) => setQuotes(quotesCreated))
      .catch((error: unknown) => { if (!controller.signal.aborted) setStatsError(authError(error)) })
    return () => controller.abort()
  }, [user.id])

  async function logout() {
    if (pending) return
    setPending(true)
    setLogoutError('')
    try {
      await authRequest('/auth/logout', 'POST')
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(authError(error))
    } finally {
      setPending(false)
    }
  }

  const address = readCatalogValue<{ street: string; number: string; district: string; city: string; state: string; zip: string } | null>(
    'oficio:business:address', null,
  )
  const info = [
    ['Nome do negócio:', business.businessName],
    ['Telefone do negócio:', business.phone],
    ['E-mail comercial:', business.contactEmail],
    ['Instagram:', business.instagramHandle],
    ['Endereço:', address ? [address.street, address.number, address.district, address.city, address.state, address.zip].filter(Boolean).join(', ') : null],
  ]

  return (
    <CatalogSubpage title="Perfil" back={profileBackPath(state?.from)} className="profile-page">
      <section className="profile-identity" aria-label="Identificação da usuária">
        <div className="profile-avatar"><InitialIcon name="profile" /></div>
        <h2>{user.fullName}</h2>
        <p>{user.email}</p>
      </section>
      <dl className="profile-totals">
        <div><dt>Orçamentos</dt><dd>{quotes ?? '—'}</dd></div>
        <div><dt>Pedidos</dt><dd>{demoOrders.length}</dd></div>
        <div><dt>Clientes</dt><dd>{customers.data?.totalElements ?? '—'}</dd></div>
      </dl>
      {statsError && <p role="alert">{statsError}</p>}
      {customers.error && <p role="alert">{customers.error} <button type="button" onClick={customers.reload}>Tentar novamente</button></p>}
      <section className="profile-business" aria-labelledby="profile-business-title">
        <h2 id="profile-business-title">Informações gerais</h2>
        <dl>{info.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
      </section>
      <div className="profile-footer">
        <Link to="/profile/edit" state={state} className="catalog-primary profile-edit-link">Editar perfil</Link>
        <button className="profile-logout" type="button" onClick={logout} disabled={pending}>Sair</button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>
    </CatalogSubpage>
  )
}
