import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { authError, authRequest } from '../auth/auth-api'
import { invalidateQueries, readQuery, refreshQuery, subscribeQuery } from './query-cache'

export function useCachedQuery<T>(key?: string, delay = 0, loader?: (signal: AbortSignal) => Promise<T>) {
  const loadRef = useRef(loader)
  useEffect(() => { loadRef.current = loader }, [loader])
  const subscribe = useCallback((listener: () => void) => key ? subscribeQuery(key, listener) : () => {}, [key])
  const read = useCallback(() => readQuery(key ?? ''), [key])
  const snapshot = useSyncExternalStore(subscribe, read)
  const revision = snapshot.revision

  useEffect(() => {
    if (!key) return
    const refresh = () => void refreshQuery<T>(key,
      (signal) => loadRef.current ? loadRef.current(signal) : authRequest<T>(key, 'GET', undefined, signal),
      authError,
    )
    if (!delay) {
      refresh()
      return
    }
    const timer = window.setTimeout(refresh, delay)
    return () => window.clearTimeout(timer)
  }, [key, delay, revision])

  return {
    data: snapshot.data as T | undefined,
    error: snapshot.error,
    loading: Boolean(key && snapshot.data === undefined && !snapshot.error),
    reload: () => { if (key) invalidateQueries((candidate) => candidate === key) },
  }
}
