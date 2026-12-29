import { Navigate } from 'react-router'
import { formValue, saveSignupDraft, signupDraft } from '../signup-draft'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpAccountPage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password') ?? '')
    if (!password.trim() || password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError('Use uma senha com pelo menos 8 caracteres e até 72 bytes.')
      return
    }
    if (password !== data.get('confirmPassword')) {
      setError('As senhas precisam ser iguais.')
      return
    }
    signupDraft.account = { fullName: formValue(data, 'fullName'), email: formValue(data, 'email'), password }
    saveSignupDraft()
    navigate(state?.resume === '/signup/complete' && signupDraft.address ? '/signup/complete'
      : state?.resume === '/signup/business-address' ? '/signup/business-address' : '/signup/preferences')
  }
  if (!signupDraft.business) return <Navigate to="/signup/business" replace />

  return (
    <main className="signup-page"><section className="signup-panel" aria-labelledby="signup-account-title">
      <Brand /><Progress currentStep={2} />
      <header className="signup-heading"><h1 id="signup-account-title">Crie seu acesso seguro</h1><p>Você usará esses dados para entrar no Ofício</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="Seu nome completo" name="fullName" defaultValue={signupDraft.account?.fullName} placeholder="Como podemos chamar você?" required />
        <Field label="E-mail" name="email" defaultValue={signupDraft.account?.email} placeholder="seuemail@gmail.com" type="email" required />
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
        <Field label="Confirmar senha" name="confirmPassword" placeholder="Digite a senha novamente" type="password" autoComplete="new-password" required />
        {error && <p role="alert">{error}</p>}
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/business">Voltar</Link>
    </section></main>
  )
}
