import { useEffect, useState } from 'react'
import { authError, authRequest } from '../../auth/auth-api'

type PushSettings = { publicKey: string | null }

export function DeliveryPushSettings() {
  const supported = window.isSecureContext && 'serviceWorker' in navigator
    && 'PushManager' in window && 'Notification' in window
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [device, setDevice] = useState<{ registration: ServiceWorkerRegistration; key: Uint8Array<ArrayBuffer> }>()

  useEffect(() => {
    if (!supported) return
    let cancelled = false
    Promise.all([navigator.serviceWorker.ready, authRequest<PushSettings>('/me/push')])
      .then(async ([registration, { publicKey }]) => {
        if (!publicKey) {
          if (!cancelled) setNotice('As notificações ainda precisam ser configuradas no servidor.')
          return
        }
        const subscription = await registration.pushManager.getSubscription()
        const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/').padEnd(
          Math.ceil(publicKey.length / 4) * 4, '=')), (char) => char.charCodeAt(0))
        if (!cancelled) {
          setDevice({ registration, key })
          setEnabled(Boolean(subscription) && Notification.permission === 'granted')
        }
      })
      .catch((error: unknown) => { if (!cancelled) setNotice(authError(error)) })
    return () => { cancelled = true }
  }, [supported])

  async function toggle() {
    if (!device) return
    setBusy(true)
    setNotice('')
    try {
      if (enabled) {
        const existing = await device.registration.pushManager.getSubscription()
        if (existing) {
          await authRequest('/me/push', 'DELETE', { endpoint: existing.endpoint })
          await existing.unsubscribe()
        }
        setEnabled(false)
        setNotice('Notificações desativadas neste dispositivo.')
        return
      }
      if (Notification.permission === 'denied') {
        throw new Error('Permita as notificações do Ofício nas configurações do navegador ou do celular.')
      }
      const subscription = await device.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: device.key,
      })
      try {
        await authRequest('/me/push', 'PUT', { endpoint: subscription.endpoint })
      } catch (error) {
        await subscription.unsubscribe().catch(() => undefined)
        throw error
      }
      setEnabled(true)
      setNotice('Notificações ativadas neste dispositivo.')
    } catch (error) {
      setNotice(error instanceof Error && error.name === 'NotAllowedError'
        ? 'O navegador não concedeu permissão para enviar notificações.'
        : error instanceof Error ? error.message : authError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="profile-business" aria-labelledby="profile-push-title">
      <h2 id="profile-push-title">Notificações de entrega</h2>
      {supported ? (
        <button className="catalog-primary" type="button" disabled={busy || !device} onClick={() => void toggle()}>
          {enabled ? 'Desativar neste dispositivo' : 'Ativar neste dispositivo'}
        </button>
      ) : <p>Este navegador não oferece notificações aqui. No iPhone, instale o Ofício na tela de início e abra por lá.</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  )
}
