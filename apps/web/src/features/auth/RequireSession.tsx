import { hasPendingTutorial, isTutorial, launchTutorial } from '../tutorial/tutorial-mode'
import './pages/login-page.css'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { clearQueries } from '../data/query-cache'
import { ApiError, authError, authRequest, businessChangedEvent, sessionExpiredEvent, type Profile } from './auth-api'
import { LegalAcceptancePage } from '../legal/LegalComponents'

const ProfileContext = createContext<{ profile: Profile; updateUser: (user: Profile['user']) => void } | null>(null)

export function useAccountProfile() {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('Perfil disponível apenas em rotas autenticadas.')
  return value
}

export default function RequireSession() {
  const location = useLocation()
  const [profile, setProfile] = useState<Profile | null>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const route = location.pathname
  const profileRevision = useRef(0)
  const identity = useRef('')

  useEffect(() => {
    let controller: AbortController | undefined
    let checkedAt = 0

    function refresh() {
      controller?.abort()
      const request = new AbortController()
      controller = request
      checkedAt = Date.now()
      const revision = profileRevision.current
      authRequest<Profile>('/me', 'GET', undefined, request.signal)
        .then((nextProfile) => {
          if (request.signal.aborted || revision !== profileRevision.current) return
          if (!isTutorial && hasPendingTutorial(nextProfile.user.id)) {
            launchTutorial(nextProfile.user.id)
            return
          }
          const nextIdentity = `${nextProfile.user.id}:${nextProfile.business.id}`
          if (identity.current && identity.current !== nextIdentity) clearQueries()
          identity.current = nextIdentity
          setError('')
          setProfile(nextProfile)
        })
        .catch((reason: unknown) => {
          if (request.signal.aborted) return
          if (reason instanceof ApiError && reason.status === 401) setProfile(null)
          else setError(authError(reason))
        })
    }

    function onFocus() {
      if (Date.now() - checkedAt >= 60_000) refresh()
    }

    function onExpired() {
      controller?.abort()
      setProfile(null)
    }

    refresh()
    window.addEventListener('focus', onFocus)
    window.addEventListener(businessChangedEvent, refresh)
    window.addEventListener(sessionExpiredEvent, onExpired)
    return () => {
      controller?.abort()
      window.removeEventListener('focus', onFocus)
      window.removeEventListener(businessChangedEvent, refresh)
      window.removeEventListener(sessionExpiredEvent, onExpired)
    }
  }, [retry])

  function updateUser(user: Profile['user']) {
    profileRevision.current += 1
    setProfile((current) => current && { ...current, user })
  }

  if (profile === null) return <Navigate to="/login" replace state={{ returnTo: route + location.search }} />
  if (!profile) {
    return (
      <main className="login-page">
        <section className="login-panel">
          <Link className="login-brand" to="/welcome/1"><img src="/images/oficio-logo.png" alt="Ofício" /></Link>
          <header className="login-heading"><h1>{error ? 'Conexão indisponível' : 'Verificando sessão'}</h1></header>
          {error ? (
            <div className="login-form">
              <p role="alert">{error}</p>
              <button className="login-submit" type="button" onClick={() => { setError(''); setRetry((value) => value + 1) }}>Tentar novamente</button>
              <Link className="login-home" to="/login">Voltar ao login</Link>
            </div>
          ) : <p role="status">Carregando…</p>}
        </section>
      </main>
    )
  }
  if (!isTutorial && !profile.legalAccepted) {
    return <LegalAcceptancePage onAccepted={() => setProfile((current) => current && { ...current, legalAccepted: true })} />
  }
  return <ProfileContext.Provider value={{ profile, updateUser }}><Outlet key={`${profile.user.id}:${profile.business.id}`} /></ProfileContext.Provider>
}
