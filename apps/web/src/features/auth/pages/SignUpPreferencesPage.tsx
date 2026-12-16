import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpPreferencesPage() {
  const navigate = useNavigate()
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // As preferências serão salvas quando o fluxo de cadastro estiver integrado à API.
    event.preventDefault()
    navigate('/signup/business-address')
  }
  return (
    <main className="signup-page"><section className="signup-panel" aria-labelledby="signup-preferences-title">
      <Brand /><Progress currentStep={3} />
      <header className="signup-heading"><h1 id="signup-preferences-title">Preferências do negócio</h1><p>Você poderá reajustar tudo nas configurações</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="Entrada padrão (%)" name="defaultDepositPercentage" placeholder="50" type="number" />
        <Field label="Taxa por km" name="deliveryRatePerKm" placeholder="R$ 2,50" />
        <Field label="Antecedência do lembrete (dias)" name="reminderDays" placeholder="1" type="number" />
        <Field label="Instagram (Opcional)" name="instagram" placeholder="@OficioEncomendas" />
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/account">Voltar</Link>
    </section></main>
  )
}
