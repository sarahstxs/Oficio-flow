import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpAccountPage() {
  const navigate = useNavigate()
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
        <Field label="Senha" name="password" placeholder="Crie uma senha segura" type="password" required />
        <Field label="Confirmar senha" name="confirmPassword" placeholder="Digite a senha novamente" type="password" required />
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/business">Voltar</Link>
    </section></main>
  )
}
