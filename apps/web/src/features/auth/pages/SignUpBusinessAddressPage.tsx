import { Navigate } from 'react-router'
import { useState } from 'react'
import { formValue, saveSignupDraft, signupDraft } from '../signup-draft'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import { usePostalAddress } from '../../business/use-postal-address'
import './sign-up.css'

export default function SignUpBusinessAddressPage() {
  const navigate = useNavigate()
  const { field, postalCode, status } = usePostalAddress({
    zip: signupDraft.address?.postalCode,
    street: signupDraft.address?.street,
    district: signupDraft.address?.district,
    city: signupDraft.address?.city,
    state: signupDraft.address?.stateCode,
  })
  const [error, setError] = useState('')
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const postalCode = formValue(data, 'postalCode')
    const stateCode = formValue(data, 'state').toUpperCase()
    if (!/^\d{5}-?\d{3}$/.test(postalCode) || !/^[A-Z]{2}$/.test(stateCode)) {
      setError('Informe um CEP válido e a sigla do estado.')
      return
    }
    signupDraft.address = {
      postalCode, stateCode, countryCode: 'BR',
      street: formValue(data, 'street'), streetNumber: formValue(data, 'streetNumber'),
      district: formValue(data, 'neighborhood'), city: formValue(data, 'city'),
    }
    saveSignupDraft()
    navigate('/signup/complete')
  }
  if (!signupDraft.business) return <Navigate to="/signup/business" replace />
  if (!signupDraft.account?.password) return <Navigate to="/signup/account" replace state={{ resume: "/signup/business-address" }} />
  return (
    <main className="signup-page"><section className="signup-panel" aria-labelledby="signup-address-title">
      <Brand /><Progress currentStep={4} />
      <header className="signup-heading"><h1 id="signup-address-title">Endereço do negócio</h1><p>Digite seu endereço para calcularmos os fretes da sua casa, você poderá reajustar tudo nas configurações</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="CEP" name="postalCode" {...postalCode} placeholder="70501-900" required />
        {status && <p role="status">{status}</p>}
        <Field label="Rua" name="street" {...field('street')} autoComplete="address-line1" placeholder="Rua da Graça" required />
        <Field label="Bairro" name="neighborhood" {...field('district')} placeholder="Embu das Artes" required />
        <div className="signup-field-row"><Field label="Cidade" name="city" {...field('city')} autoComplete="address-level2" placeholder="Sorocaba" required /><Field label="Estado" name="state" {...field('state')} maxLength={2} placeholder="SP" required /></div>
        <Field label="Número" name="streetNumber" defaultValue={signupDraft.address?.streetNumber} placeholder="123" required />
        {error && <p role="alert">{error}</p>}
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/preferences">Voltar</Link>
    </section></main>
  )
}
