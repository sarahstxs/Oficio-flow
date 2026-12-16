import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import './login-page.css'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // O login do protótipo será substituído pela autenticação da API.
    navigate('/dashboard', { replace: true })
  }

  return (
    <main className="login-page">
      <section className="login-panel" aria-labelledby="login-title">
        <Link className="login-brand" to="/welcome/1" aria-label="Ofício, voltar ao início">
          <img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" />
        </Link>

        <header className="login-heading">
          <h1 id="login-title">Entre no seu espaço</h1>
          <p>Olá, bem-vindo de volta, vamos entrar no seu espaço</p>
        </header>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" placeholder="seuemail@gmail.com" autoComplete="email" required />
          </div>

          <div className="login-field">
            <label htmlFor="password">Senha</label>
            <div className="login-password-wrap">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••••••" autoComplete="current-password" required />
              <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                {showPassword ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          <div className="login-recovery"><Link to="/password-recovery/email">Esqueceu a senha?</Link></div>
          <button className="login-submit" type="submit">Entrar</button>
        </form>

        <p className="login-signup">Ainda não tem uma conta? <Link to="/signup/business">Criar meu espaço!</Link></p>
        <Link className="login-home" to="/welcome/1">Voltar ao início</Link>
      </section>
    </main>
  )
}
