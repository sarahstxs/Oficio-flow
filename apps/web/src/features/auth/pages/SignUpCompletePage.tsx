import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { authError, authRequest } from '../auth-api'
import { clearSignupDraft, signupDraft } from '../signup-draft'
import { Brand, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpCompletePage() {
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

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
      <header className="signup-heading"><h1 id="signup-complete-title">Concluir cadastro</h1></header>
      {error && <p role="alert">{error}</p>}
      <button className="signup-primary" type="button" onClick={register} disabled={pending}>
        {pending ? 'Criando conta…' : 'Criar conta e entrar'}
      </button>
      <Link className="signup-bottom-link" to="/signup/business-address">Voltar</Link>
    </section></main>
  )
}
