import { authError, authRequest } from '../auth-api'
import { useRef, useState, type ChangeEvent, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import './password-recovery.css'

type RecoveryLocationState = { email?: string }

export default function PasswordRecoveryCodePage() {
  const location = useLocation()
  const email = (location.state as RecoveryLocationState | null)?.email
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
    if (event.key === 'ArrowLeft' && index > 0) { event.preventDefault(); inputs.current[index - 1]?.focus() }
    if (event.key === 'ArrowRight' && index < digits.length - 1) { event.preventDefault(); inputs.current[index + 1]?.focus() }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const code = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, digits.length - index)
    if (!code) return
    event.preventDefault()
    setDigits((current) => current.map((digit, position) =>
      position >= index && position < index + code.length ? code[position - index] : digit))
    inputs.current[Math.min(index + code.length, digits.length - 1)]?.focus()
  }

  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [resetToken, setResetToken] = useState('')

  async function submit(work: () => Promise<void>) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await work()
    } catch (error) {
      setError(authError(error))
    } finally {
      setPending(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit(async () => {
      const result = await authRequest<{ resetToken: string }>('/auth/password-reset/verify', 'POST', { email, code: digits.join('') })
      setResetToken(result.resetToken)
    })
  }

  function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const newPassword = String(data.get('newPassword') ?? '')
    if (newPassword !== data.get('confirmPassword')) {
      setError('As senhas precisam ser iguais.')
      return
    }
    void submit(async () => {
      await authRequest('/auth/password-reset/confirm', 'POST', { resetToken, newPassword })
      navigate('/login', { replace: true, state: { notice: 'Senha atualizada. Entre com a nova senha.' } })
    })
  }

  function resend() {
    setResent(false)
    void submit(async () => {
      await authRequest('/auth/password-reset/requests', 'POST', { email })
      setDigits(['', '', '', ''])
      setResent(true)
    })
  }

  if (!email) return <Navigate to="/password-recovery/email" replace />

  return (
    <main className="recovery-page">
      <section className="recovery-panel recovery-panel--code" aria-labelledby="recovery-code-title">
        <Link className="recovery-brand" to="/welcome/1" aria-label="Ofício, voltar ao início">
          <img src="/images/oficio-logo.png" alt="Ofício — Seu negócio com mais leveza" />
        </Link>

        <header className="recovery-heading recovery-heading--code">
          <h1 id="recovery-code-title">{resetToken ? "Crie uma nova senha" : "Digite o código enviado por e-mail"}</h1>
          <p>Se existe uma conta com o endereço de e-mail <strong>{email}</strong>, enviamos um código de recuperação para você</p>
        </header>

        {error && <p role="alert">{error}</p>}
        {resetToken ? (
          <form className="recovery-form" onSubmit={handleReset}>
            <label htmlFor="new-password">Nova senha</label>
            <input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            <label htmlFor="confirm-new-password">Confirme a nova senha</label>
            <input id="confirm-new-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            <button className="recovery-submit" type="submit" disabled={pending}>Salvar senha</button>
          </form>
        ) : <form className="recovery-code-form" onSubmit={handleSubmit}>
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
                onPaste={(event) => handlePaste(index, event)}
                required
              />
            ))}
          </div>

          <p className="recovery-resend">
            Não recebeu o código?<br />
            <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={resend} disabled={pending}>Reenviar código</button>
          </p>
          {resent && <p className="recovery-status" role="status">Se a conta existir, enviaremos um novo código.</p>}
          <button className="recovery-submit recovery-submit--code" type="submit" disabled={pending}>Verificar código</button>
        </form>}
        <Link className="recovery-back" to="/password-recovery/email">Voltar</Link>
      </section>
    </main>
  )
}
