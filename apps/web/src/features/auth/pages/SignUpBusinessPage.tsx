import { formValue, signupDraft } from '../signup-draft'
import { useLayoutEffect } from 'react'
import { useNavigate } from 'react-router'
import { Link } from 'react-router'
import './sign-up.css'

export default function SignUpBusinessPage() {
  const navigate = useNavigate()

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    signupDraft.business = {
      businessName: formValue(data, 'businessName'),
      phone: formValue(data, 'businessPhone'),
      contactEmail: formValue(data, 'businessEmail'),
    }
    navigate('/signup/account')
  }

  return (
    <main className="signup-page">
      <section className="signup-panel" aria-labelledby="signup-business-title">
        <Brand />
        <Progress currentStep={1} />
        <header className="signup-heading">
          <h1 id="signup-business-title">Seu negócio, do seu jeito</h1>
          <p>Vamos configurar seu espaço, esses dados vão aparecer no seu orçamento</p>
        </header>
        <form className="signup-form" onSubmit={handleSubmit}>
          <Field label="Nome do negócio" name="businessName" defaultValue={signupDraft.business?.businessName} placeholder="Ex: Doces Ofício" required />
          <Field label="Telefone do negócio (Opcional)" name="businessPhone" defaultValue={signupDraft.business?.phone} placeholder="(11) 99999-9999" type="tel" />
          <Field label="E-mail comercial (Opcional)" name="businessEmail" defaultValue={signupDraft.business?.contactEmail} placeholder="doces@oficio.com.br" type="email" />
          <button className="signup-primary" type="submit">Continuar</button>
        </form>
        <p className="signup-login">Já tem uma conta? <Link to="/login">Entre em seu espaço!</Link></p>
        <Link className="signup-bottom-link" to="/welcome/1">Voltar ao início</Link>
      </section>
    </main>
  )
}

export function Brand() {
  useLayoutEffect(() => {
    // Cada etapa começa no topo, mesmo quando a anterior precisou de rolagem.
    window.scrollTo(0, 0)
  }, [])
  return <Link className="signup-brand" to="/welcome/1" aria-label="Ofício, voltar ao início"><img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" /></Link>
}

export function Progress({ currentStep }: { currentStep: number }) {
  return <div className="signup-progress" role="img" aria-label={`Etapa ${currentStep} de 5`}>{[1, 2, 3, 4, 5].map((step) => <span key={step} className={step === currentStep ? 'is-active' : ''} />)}</div>
}

export function Field({ label, name, placeholder, type = 'text', required = false, defaultValue, step }: { label: string; name: string; placeholder: string; type?: string; required?: boolean; defaultValue?: string | number; step?: string }) {
  return <div className="signup-field"><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} placeholder={placeholder} defaultValue={defaultValue} step={step} required={required} /></div>
}
