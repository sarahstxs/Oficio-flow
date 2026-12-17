import { authError, authRequest } from '../auth-api'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import './password-recovery.css'

export default function PasswordRecoveryEmailPage() {
  const { state } = useLocation()
  const fromProfile = typeof state?.profileEmail === 'string'
  const [email, setEmail] = useState(fromProfile ? String(state.profileEmail) : '')
  const [notice, setNotice] = useState('')
  const navigate = useNavigate()

  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setNotice('')
    setPending(true)
    try {
      await authRequest('/auth/password-reset/requests', 'POST', { email: email.trim() })
      navigate('/password-recovery/code', { state: { email: email.trim() } })
    } catch (error) {
      setNotice(authError(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="recovery-page">
      <section className="recovery-panel recovery-panel--email" aria-labelledby="recovery-email-title">
        <Link className="recovery-brand" to="/welcome/1" aria-label="Ofício, voltar ao início">
          <img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" />
        </Link>

        <header className="recovery-heading">
          <h1 id="recovery-email-title">{fromProfile ? 'Alterar senha' : 'Confira seu e-mail'}</h1>
          <p>{fromProfile ? 'Confirme o e-mail da sua conta para alterar sua senha.' : 'Se existe uma conta com este endereço, enviamos um código seguro para redefinir sua senha'}</p>
        </header>

        <form className="recovery-form" onSubmit={handleSubmit}>
          <label htmlFor="recovery-email">E-mail</label>
          <input
            id="recovery-email"
            name="email"
            type="email"
            placeholder="seuemail@gmail.com"
            autoComplete="email"
            value={email}
            onChange={(event) => { setEmail(event.target.value); setNotice('') }}
            required
          />
          <button className="recovery-submit" type="submit" disabled={pending}>Enviar código</button>
          {notice && <p className="recovery-status" role="alert">{notice}</p>}
        </form>

        {!fromProfile && <p className="recovery-signup">Ainda não tem uma conta? <Link to="/signup/business">Criar meu espaço!</Link></p>}
        <Link className="recovery-back" to={fromProfile ? '/profile/edit' : '/login'} state={fromProfile ? state.profileBackState : undefined}>{fromProfile ? 'Voltar ao perfil' : 'Voltar ao login'}</Link>
      </section>
    </main>
  )
}
