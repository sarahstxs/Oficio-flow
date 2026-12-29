import { useEffect, useState, useRef, type ChangeEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { authError, authRequest } from '../auth-api'
import { clearSignupDraft, signupDraft } from '../signup-draft'
import { Brand, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpCompletePage() {
  const [registered, setRegistered] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const logoInput = useRef<HTMLInputElement>(null)
  const [logo, setLogo] = useState<File>()
  const [preview, setPreview] = useState<string | null>(null)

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

  if (registered) {
    return <Navigate to="/login" replace state={{ notice: "Conta criada com sucesso. Entre com seu e-mail e senha." }} />
  }

  if (!signupDraft.business || !signupDraft.account || !signupDraft.address) {
    return <Navigate to="/signup/business" replace />
  }

  async function register() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      if (logo) {
        const form = new FormData()
        form.append('registration', new Blob([JSON.stringify(signupDraft)], { type: 'application/json' }))
        form.append('logo', logo)
        await authRequest('/auth/register', 'POST', form)
      } else {
        await authRequest('/auth/register', 'POST', signupDraft)
      }
      clearSignupDraft()
      setRegistered(true)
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
      <input className="signup-file-input" id="businessLogo" ref={logoInput} type="file" accept="image/png,image/jpeg" onChange={handleImageChange} disabled={pending} />
      <label className="signup-file-button" htmlFor="businessLogo"><span className="signup-upload-icon" aria-hidden="true" />Selecionar arquivo</label>
      <p className="signup-login">Logo opcional em PNG ou JPG, até 2 MB e 2048 pixels por lado.</p>
      {logo && <button type="button" disabled={pending} onClick={() => {
        setLogo(undefined)
        setPreview(null)
        setError('')
        if (logoInput.current) logoInput.current.value = ''
      }}>Remover logo</button>}
      {error && <p role="alert">{error}</p>}
      <button className="signup-primary" type="button" onClick={register} disabled={pending}>
        {pending ? 'Criando conta…' : 'Criar minha conta'}
      </button>
      <p className="signup-login">Já tem uma conta? <Link to="/login">Entre em seu espaço!</Link></p>
      <Link className="signup-bottom-link" to="/signup/business-address">Voltar</Link>
    </section></main>
  )
}
