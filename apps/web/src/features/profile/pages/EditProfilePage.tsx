import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { authError, authRequest } from '../../auth/auth-api'
import { useAccountProfile } from '../../auth/RequireSession'
import { BusinessField } from '../../business/components/BusinessForm'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import './edit-profile-page.css'

export default function EditProfilePage() {
  const { state } = useLocation()
  const { profile: { user }, refresh } = useAccountProfile()
  const [email, setEmail] = useState(user.email)
  const [pendingEmail, setPendingEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const changingEmail = email.trim().toLowerCase() !== user.email.toLowerCase()

  async function submit(work: () => Promise<void>) {
    if (pending) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      await work()
    } catch (error) {
      setError(authError(error))
    } finally {
      setPending(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const nextEmail = email.trim()
    const form = event.currentTarget
    void submit(async () => {
      await authRequest('/me', 'PATCH', {
        fullName: String(data.get('fullName')).trim(),
        ...(changingEmail ? { email: nextEmail, currentPassword: data.get('currentPassword') } : {}),
      })
      const password = form.elements.namedItem('currentPassword')
      if (password instanceof HTMLInputElement) password.value = ''
      if (changingEmail) setPendingEmail(nextEmail)
      await refresh()
      setNotice(changingEmail ? 'Confira seu novo e-mail e informe o token abaixo.' : 'Perfil atualizado.')
    })
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = String(new FormData(event.currentTarget).get('token')).trim()
    void submit(async () => {
      await authRequest('/me/email/confirm', 'POST', { email: pendingEmail, token })
      setEmail(pendingEmail)
      setPendingEmail('')
      await refresh()
      setNotice('E-mail atualizado.')
    })
  }

  return (
    <CatalogSubpage title="Editar perfil" back="/profile" backState={state} className="edit-profile-page">
      <form className="business-form" onSubmit={save}>
        <BusinessField label="E-mail pessoal" name="email" type="email" autoComplete="email"
          value={email} onChange={(event) => setEmail(event.target.value)} required />
        <BusinessField label="Nome da usuária" name="fullName" autoComplete="name" defaultValue={user.fullName} maxLength={160} required />
        {changingEmail && <BusinessField label="Senha atual para confirmar a troca de e-mail" name="currentPassword"
          type="password" autoComplete="current-password" required />}
        <button className="catalog-primary" type="submit" disabled={pending}>Atualizar perfil</button>
      </form>
      {pendingEmail && (
        <form className="business-form" onSubmit={confirm}>
          <BusinessField label={`Token enviado para ${pendingEmail}`} name="token" autoComplete="one-time-code" required />
          <button className="catalog-primary" type="submit" disabled={pending}>Confirmar e-mail</button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <section className="edit-profile-password" aria-labelledby="edit-profile-password-title">
        <h2 id="edit-profile-password-title">Senha</h2>
        <Link to="/password-recovery/email" state={{ profileEmail: user.email, profileBackState: state }}
          className="catalog-primary edit-profile-password-link">Alterar senha</Link>
      </section>
    </CatalogSubpage>
  )
}
