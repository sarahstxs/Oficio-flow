import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ApiError, authError, authRequest, type Profile } from './auth-api'

const ProfileContext = createContext<{ profile: Profile; refresh: () => Promise<void> } | null>(null)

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

  useEffect(() => {
    const controller = new AbortController()
    authRequest<Profile>('/me', 'GET', undefined, controller.signal)
      .then(setProfile)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) setProfile(null)
        else setError(authError(error))
      })
    return () => controller.abort()
  }, [route, retry])

  async function refresh() {
    try {
      setProfile(await authRequest<Profile>('/me'))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setProfile(null)
      throw error
    }
  }

  if (profile === null) return <Navigate to="/login" replace state={{ returnTo: route + location.search }} />
  if (error) return <main><p role="alert">{error}</p><button onClick={() => { setError(''); setRetry(retry + 1) }}>Tentar novamente</button></main>
  if (!profile) return <main><p role="status">Verificando sua sessão…</p></main>
  return <ProfileContext.Provider value={{ profile, refresh }}><Outlet /></ProfileContext.Provider>
}
