import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import './password-recovery.css'

export default function PasswordRecoveryEmailPage() {
  const [email, setEmail] = useState('')
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // A solicitação real de recuperação será conectada à API posteriormente.
    event.preventDefault()
    navigate('/password-recovery/code', { state: { email } })
  }

  return (
    <main className="recovery-page">
      <section className="recovery-panel recovery-panel--email" aria-labelledby="recovery-email-title">
        <Link className="recovery-brand" to="/welcome/1" aria-label="Ofício, voltar ao início">
          <img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" />
        </Link>

        <header className="recovery-heading">
          <h1 id="recovery-email-title">Confira seu e-mail</h1>
          <p>Se existe uma conta com este endereço, enviamos um código seguro para redefinir sua senha</p>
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
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <button className="recovery-submit" type="submit">Enviar código</button>
        </form>

        <p className="recovery-signup">Ainda não tem uma conta? <Link to="/signup/business">Criar meu espaço!</Link></p>
        <Link className="recovery-back" to="/login">Voltar ao login</Link>
      </section>
    </main>
  )
}
