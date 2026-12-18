import './pages/login-page.css'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { ApiError, authError, authRequest, type Profile } from './auth-api'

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

  useEffect(() => {
    const controller = new AbortController()
    const revision = profileRevision.current
    authRequest<Profile>('/me', 'GET', undefined, controller.signal)
      .then((nextProfile) => {
        if (controller.signal.aborted) return
        setError('')
        if (revision === profileRevision.current) setProfile(nextProfile)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) setProfile(null)
        else setError(authError(error))
      })
    return () => controller.abort()
  }, [route, retry])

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
  return <ProfileContext.Provider value={{ profile, updateUser }}><Outlet /></ProfileContext.Provider>
}
