import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpBusinessAddressPage() {
  const navigate = useNavigate()
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // O endereço será salvo quando o fluxo de cadastro estiver integrado à API.
    event.preventDefault()
    navigate('/signup/complete')
  }
  return (
    <main className="signup-page signup-page--address"><section className="signup-panel" aria-labelledby="signup-address-title">
      <Brand /><Progress currentStep={4} />
      <header className="signup-heading"><h1 id="signup-address-title">Endereço do negócio</h1><p>Digite seu endereço para calcularmos os fretes da sua casa, você poderá reajustar tudo nas configurações</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="CEP" name="postalCode" placeholder="70501-900" required />
        <Field label="Rua" name="street" placeholder="Rua da Graça" required />
        <Field label="Bairro" name="neighborhood" placeholder="Embu das Artes" required />
        <div className="signup-field-row"><Field label="Cidade" name="city" placeholder="Sorocaba" required /><Field label="Estado" name="state" placeholder="SP" required /></div>
        <Field label="Número" name="streetNumber" placeholder="123" required />
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/preferences">Voltar</Link>
    </section></main>
  )
}
