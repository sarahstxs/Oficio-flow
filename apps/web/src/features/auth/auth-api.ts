import { oficioFetch } from '../tutorial/tutorial-mode'
import { clearQueries, invalidateAfterWrite } from '../data/query-cache'

const prefix = '/api/v1'
export const sessionExpiredEvent = 'oficio:session-expired'
export const businessChangedEvent = 'oficio:business-changed'

export function reportSessionExpired(path: string, status: number) {
  if (status === 401 && !path.startsWith('/auth/')) {
    clearQueries()
    window.dispatchEvent(new Event(sessionExpiredEvent))
  }
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
  }
}

export type Account = { id: string; fullName: string; email: string }
export type Business = { id: string; businessName: string; phone?: string; contactEmail?: string; instagramHandle?: string; logoUrl?: string | null }
export type Profile = { user: Account; business: Business; role: string; legalAccepted: boolean }

export async function authRequest<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const headers = new Headers()
  if (method !== 'GET') {
    const csrf = await authRequest<{ headerName: string; token: string }>('/auth/csrf', 'GET', undefined, signal)
    headers.set(csrf.headerName, csrf.token)
  }
  const multipart = body instanceof FormData
  if (body !== undefined && !multipart) headers.set('Content-Type', 'application/json')
  const response = await oficioFetch(prefix + path, {
    method, headers, credentials: 'same-origin', signal,
    body: multipart ? body : body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    reportSessionExpired(path, response.status)
    const problem = await response.json().catch(() => null)
    throw new ApiError(response.status, problem?.errors?.[0]?.message ?? problem?.detail ?? problem?.title ?? 'Não foi possível concluir a solicitação.')
  }
  if (method !== 'GET') {
    invalidateAfterWrite(path)
    if (path === '/me/business' || path === '/business' || path === '/business/logo') {
      window.dispatchEvent(new Event(businessChangedEvent))
    }
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function authError(error: unknown) {
  return error instanceof ApiError ? error.message : 'Não foi possível acessar a API. Confira se o servidor está em execução.'
}
