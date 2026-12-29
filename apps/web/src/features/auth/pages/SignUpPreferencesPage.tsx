import { Navigate } from 'react-router'
import { useState } from 'react'
import { formValue, saveSignupDraft, signupDraft } from '../signup-draft'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router'
import { Brand, Field, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpPreferencesPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const percent = formValue(data, 'defaultDepositPercentage')
    const rate = formValue(data, 'deliveryRatePerKm').replace(/^R\$\s*/, '').replace(',', '.')
    const days = formValue(data, 'reminderDays')
    if ((percent && !/^\d{1,3}(\.\d{1,2})?$/.test(percent)) || Number(percent) > 100 ||
        (rate && !/^\d{1,10}(\.\d{1,2})?$/.test(rate)) ||
        (days && !/^\d{1,5}$/.test(days))) {
      setError('Confira a entrada, a taxa por km e a antecedência do lembrete.')
      return
    }
    signupDraft.preferences = {
      defaultDepositPercent: percent ? Number(percent) : undefined,
      deliveryPricePerKm: rate ? Number(rate) : undefined,
      reminderDays: days ? Number(days) : undefined,
    }
    if (signupDraft.business) signupDraft.business.instagramHandle = formValue(data, 'instagram')
    saveSignupDraft()
    navigate('/signup/business-address')
  }
  if (!signupDraft.business) return <Navigate to="/signup/business" replace />
  if (!signupDraft.account?.password) return <Navigate to="/signup/account" replace />
  return (
    <main className="signup-page"><section className="signup-panel" aria-labelledby="signup-preferences-title">
      <Brand /><Progress currentStep={3} />
      <header className="signup-heading"><h1 id="signup-preferences-title">Preferências do negócio</h1><p>Você poderá reajustar tudo nas configurações</p></header>
      <form className="signup-form" onSubmit={handleSubmit}>
        <Field label="Entrada padrão (%)" name="defaultDepositPercentage" defaultValue={signupDraft.preferences?.defaultDepositPercent} step="0.01" placeholder="50" type="number" />
        <Field label="Taxa por km" name="deliveryRatePerKm" defaultValue={signupDraft.preferences?.deliveryPricePerKm} placeholder="R$ 2,50" />
        <Field label="Antecedência do lembrete (dias)" name="reminderDays" defaultValue={signupDraft.preferences?.reminderDays} placeholder="1" type="number" />
        <Field label="Instagram (Opcional)" name="instagram" defaultValue={signupDraft.business?.instagramHandle} placeholder="@OficioEncomendas" />
        {error && <p role="alert">{error}</p>}
        <button className="signup-primary" type="submit">Continuar</button>
      </form>
      <Link className="signup-bottom-link" to="/signup/account">Voltar</Link>
    </section></main>
  )
}
