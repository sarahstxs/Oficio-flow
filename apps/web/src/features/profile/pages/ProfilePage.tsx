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

  const info = [
    ['Nome do negócio', business.businessName],
    ['Telefone do negócio', business.phone],
    ['E-mail comercial', business.contactEmail],
    ['Instagram', business.instagramHandle],
  ]

  return (
    <CatalogSubpage title="Perfil" back={profileBackPath(state?.from)} className="profile-page">
      <section className="profile-identity" aria-label="Identificação da usuária">
        <div className="profile-avatar"><InitialIcon name="profile" /></div>
        <h2>{user.fullName}</h2>
        <p>{user.email}</p>
      </section>
      <dl className="profile-totals">
        <div><dt>Orçamentos publicados</dt><dd>{quotes ?? '—'}</dd></div>
      </dl>
      {statsError && <p role="alert">{statsError}</p>}
      <section className="profile-business" aria-labelledby="profile-business-title">
        <h2 id="profile-business-title">Informações gerais</h2>
        <dl>{info.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
      </section>
      <div className="profile-footer">
        <Link to="/profile/edit" state={state} className="catalog-primary profile-edit-link">Editar perfil</Link>
        <button className="catalog-primary profile-edit-link" type="button" onClick={logout} disabled={pending}>Sair</button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>
    </CatalogSubpage>
  )
}
