import { useEffect, useState, useRef, type ChangeEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { launchTutorial, queueTutorial } from '../../tutorial/tutorial-mode'
import { authError, authRequest } from '../auth-api'
import { clearSignupDraft, signupDraft } from '../signup-draft'
import { Brand, Progress } from './SignUpBusinessPage'
import { LegalAcceptanceFields, legalVersion } from '../../legal/LegalComponents'
import './sign-up.css'

export default function SignUpCompletePage() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const logoInput = useRef<HTMLInputElement>(null)
  const [logo, setLogo] = useState<File>()
  const [preview, setPreview] = useState<string | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview) }
  }, [preview])

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setError('')
    if (!file) return
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      event.target.value = ''
      setLogo(undefined)
      setPreview(null)
      setError('Selecione uma imagem PNG ou JPG de até 2 MB.')
      return
    }
    setLogo(file)
    setPreview(URL.createObjectURL(file))
  }

  if (!signupDraft.business) return <Navigate to="/signup/business" replace />
  if (!signupDraft.account?.password) return <Navigate to="/signup/account" replace state={{ resume: '/signup/complete' }} />
  if (!signupDraft.address) return <Navigate to="/signup/business-address" replace />

  async function register() {
    if (pending) return
    if (!termsAccepted || !privacyAcknowledged) {
      setError('Leia a política e aceite os termos para criar a conta.')
      return
    }
    setPending(true)
    setError('')
    try {
      const signal = AbortSignal.timeout(75_000)
      const registration = { ...signupDraft, legal: { termsAccepted, privacyAcknowledged, termsVersion: legalVersion, privacyVersion: legalVersion } }
      let account: { user: { id: string } }
      if (logo) {
        const form = new FormData()
        form.append('registration', new Blob([JSON.stringify(registration)], { type: 'application/json' }))
        form.append('logo', logo)
        account = await authRequest('/auth/register', 'POST', form, signal)
      } else {
        account = await authRequest('/auth/register', 'POST', registration, signal)
      }
      queueTutorial(account.user.id)
      clearSignupDraft()
      launchTutorial(account.user.id)
    } catch (error) {
      setError(error instanceof DOMException && error.name === 'TimeoutError'
        ? 'O servidor demorou para confirmar o cadastro. Se a conta já foi criada, entre com seu e-mail e senha.'
        : authError(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="signup-page"><section className="signup-panel signup-panel--complete" aria-labelledby="signup-complete-title">
      <Brand /><Progress currentStep={5} />
      <header className="signup-heading"><h1 id="signup-complete-title">Vamos deixar a sua marca em destaque</h1><p>Defina a imagem do seu neg├│cio</p></header>
      <label className="signup-avatar" htmlFor="businessLogo" aria-label="Selecionar imagem do neg├│cio">
        <img src={preview ?? '/images/signup-avatar.png'} alt={preview ? 'Pr├®via da imagem do neg├│cio' : ''} />
      </label>
      <input className="oficio-image-picker signup-image-picker" aria-label="Selecionar arquivo da logo" id="businessLogo" ref={logoInput} type="file" accept="image/png,image/jpeg" onChange={handleImageChange} disabled={pending} />
      <p className="signup-login">Logo opcional em PNG ou JPG, até 2 MB e 2048 pixels por lado.</p>
      {logo && <button className="oficio-secondary-action" type="button" disabled={pending} onClick={() => {
        setLogo(undefined)
        setPreview(null)
        setError('')
        if (logoInput.current) logoInput.current.value = ''
      }}>Remover logo</button>}
      {error && <p role="alert">{error}</p>}
      <LegalAcceptanceFields termsAccepted={termsAccepted} privacyAcknowledged={privacyAcknowledged}
        onTerms={setTermsAccepted} onPrivacy={setPrivacyAcknowledged} />
      <button className="signup-primary" type="button" onClick={register} disabled={pending}>
        {pending ? 'Criando conta…' : 'Criar minha conta'}
      </button>
      <p className="signup-login">Já tem uma conta? <Link to="/login">Entre em seu espaço!</Link></p>
      <Link className="signup-bottom-link" to="/signup/business-address">Voltar</Link>
    </section></main>
  )
}
