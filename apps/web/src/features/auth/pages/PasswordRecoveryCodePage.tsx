import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router'
import './password-recovery.css'

type RecoveryLocationState = { email?: string }

export default function PasswordRecoveryCodePage() {
  const location = useLocation()
  const email = (location.state as RecoveryLocationState | null)?.email || 'seuemail@gmail.com'
  const [digits, setDigits] = useState(['', '', '', ''])
  const [resent, setResent] = useState(false)
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  function handleDigitChange(index: number, event: ChangeEvent<HTMLInputElement>) {
    // Aceita somente um número em cada campo e avança automaticamente.
    const nextDigit = event.target.value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((digit, currentIndex) => currentIndex === index ? nextDigit : digit))
    if (nextDigit && index < inputs.current.length - 1) inputs.current[index + 1]?.focus()
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // A validação e a redefinição final serão conectadas à API posteriormente.
    event.preventDefault()
  }

  return (
    <main className="recovery-page">
      <section className="recovery-panel recovery-panel--code" aria-labelledby="recovery-code-title">
        <Link className="recovery-brand" to="/welcome/1" aria-label="Ofício, voltar ao início">
          <img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" />
        </Link>

        <header className="recovery-heading recovery-heading--code">
          <h1 id="recovery-code-title">Digite o código que foi enviado para o seu e-mail</h1>
          <p>Se existe uma conta com o endereço de e-mail <strong>{email}</strong>, enviamos um código de recuperação para você</p>
        </header>

        <form className="recovery-code-form" onSubmit={handleSubmit}>
          <div className="recovery-code-inputs" role="group" aria-label="Código de recuperação com quatro dígitos">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputs.current[index] = element }}
                aria-label={`Dígito ${index + 1}`}
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(event) => handleDigitChange(index, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                required
              />
            ))}
          </div>

          <p className="recovery-resend">
            Não recebeu o código?<br />
            <button type="button" onClick={() => setResent(true)}>Reenviar código</button>
          </p>
          {resent && <p className="recovery-status" role="status">Se a conta existir, enviaremos um novo código.</p>}
          <button className="recovery-submit recovery-submit--code" type="submit">Redefinir senha</button>
        </form>

        <Link className="recovery-back" to="/password-recovery/email">Voltar</Link>
      </section>
    </main>
  )
}
