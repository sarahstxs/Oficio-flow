import { useEffect, useState, type ChangeEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { authError, authRequest } from '../auth-api'
import { clearSignupDraft, signupDraft } from '../signup-draft'
import { Brand, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpCompletePage() {
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview) }
  }, [preview])

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setPreview(URL.createObjectURL(file))
  }

  if (!signupDraft.business || !signupDraft.account || !signupDraft.address) {
    return <Navigate to="/signup/business" replace />
  }

  async function register() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await authRequest('/auth/register', 'POST', signupDraft)
      clearSignupDraft()
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setError(authError(error))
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
      <input className="signup-file-input" id="businessLogo" type="file" accept="image/*" onChange={handleImageChange} />
      <label className="signup-file-button" htmlFor="businessLogo"><span className="signup-upload-icon" aria-hidden="true" />Selecionar arquivo</label>
      {preview && <p role="status">Prévia da imagem. O envio da logo ainda não está disponível.</p>}
      {error && <p role="alert">{error}</p>}
      <button className="signup-primary" type="button" onClick={register} disabled={pending}>
        {pending ? 'Criando conta…' : 'Entrar no meu espaço'}
      </button>
      <p className="signup-login">Já tem uma conta? <Link to="/login">Entre em seu espaço!</Link></p>
      <Link className="signup-bottom-link" to="/signup/business-address">Voltar</Link>
    </section></main>
  )
}
