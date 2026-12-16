import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpAccountPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Os dados serão enviados para a API quando o fluxo de cadastro estiver integrado.
    event.preventDefault()
    navigate('/signup/preferences')
  }
  return (
    <main className="signup-page"><section className="signup-panel" aria-labelledby="signup-account-title">
      <Brand /><Progress currentStep={2} />
      <header className="signup-heading"><h1 id="signup-account-title">Crie seu acesso seguro</h1><p>Você usará esses dados para entrar no Ofício</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="Seu nome completo" name="fullName" placeholder="Como podemos chamar você?" required />
        <Field label="E-mail" name="email" placeholder="seuemail@gmail.com" type="email" required />
        <div className="signup-field">
          <label htmlFor="password">Senha</label>
          <div className="signup-input-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Crie uma senha segura"
              required
            />
            <button
              className="signup-password-toggle"
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {!showPassword && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </div>
        </div>
        <Field label="Confirmar senha" name="confirmPassword" placeholder="Digite a senha novamente" type="password" required />
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/business">Voltar</Link>
    </section></main>
  )
}
