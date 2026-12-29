import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { authError, authRequest, type Account } from '../../auth/auth-api'
import { useAccountProfile } from '../../auth/RequireSession'
import { BusinessField } from '../../business/components/BusinessForm'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import './edit-profile-page.css'

export default function EditProfilePage() {
  const { state } = useLocation()
  const { profile: { user }, updateUser } = useAccountProfile()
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
      const updatedUser = await authRequest<Account>('/me', 'PATCH', {
        fullName: String(data.get('fullName')).trim(),
        ...(changingEmail ? { email: nextEmail, currentPassword: data.get('currentPassword') } : {}),
      })
      const password = form.elements.namedItem('currentPassword')
      if (password instanceof HTMLInputElement) password.value = ''
      if (changingEmail) setPendingEmail(nextEmail)
      updateUser(updatedUser)
      setNotice(changingEmail ? 'Confira seu novo e-mail e informe o token abaixo.' : 'Perfil atualizado.')
    })
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = String(new FormData(event.currentTarget).get('token')).trim()
    void submit(async () => {
      const updatedUser = await authRequest<Account>('/me/email/confirm', 'POST', { email: pendingEmail, token })
      setEmail(pendingEmail)
      setPendingEmail('')
      updateUser(updatedUser)
      setNotice('E-mail atualizado.')
    })
  }

  return (
    <CatalogSubpage title="Editar perfil" back="/profile" backState={state} className="edit-profile-page">
      <form className="business-form" onSubmit={save}>
        <div className="business-fields">
        <BusinessField label="E-mail pessoal" name="email" type="email" autoComplete="email"
          value={email} onChange={(event) => setEmail(event.target.value)} required />
        <BusinessField label="Nome da usuária" name="fullName" autoComplete="name" defaultValue={user.fullName} maxLength={160} required />
        {changingEmail && <BusinessField label="Senha atual para confirmar a troca de e-mail" name="currentPassword"
          type="password" autoComplete="current-password" required />}
<section className="edit-profile-password" aria-labelledby="edit-profile-password-title">
              <h2 id="edit-profile-password-title">Senha</h2>
              <div className="edit-profile-password-row">
                <div className="edit-profile-mask" aria-hidden="true">
                  <span>************</span>
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0zm3 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" /></svg>
                </div>
                <Link to="/password-recovery/email" state={{ profileEmail: user.email, profileBackState: state }} className="catalog-primary edit-profile-password-link" aria-label="Alterar senha">
                  Alterar
                </Link>
              </div>
              <p>Para alterar sua senha, lhe enviaremos um c├│digo por e-mail</p>
            </section>
        </div>
        <div className="business-form-footer">
          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{error}</p>}
          <button className="catalog-primary" type="submit" disabled={pending}>Atualizar perfil</button>
        </div>
      </form>
      {pendingEmail && (
        <form className="business-form" onSubmit={confirm}>
          <div className="business-fields">
          <BusinessField label={`Token enviado para ${pendingEmail}`} name="token" autoComplete="one-time-code" required />
          </div>
          <div className="business-form-footer"><button className="catalog-primary" type="submit" disabled={pending}>Confirmar e-mail</button></div>
        </form>
      )}

    </CatalogSubpage>
  )
}
