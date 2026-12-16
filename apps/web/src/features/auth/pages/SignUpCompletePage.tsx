import { useState, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import { Brand, Progress } from './SignUpBusinessPage'
import './sign-up.css'

export default function SignUpCompletePage() {
  const [preview, setPreview] = useState<string | null>(null)
  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setPreview(URL.createObjectURL(file))
  }
  return (
    <main className="signup-page"><section className="signup-panel signup-panel--complete" aria-labelledby="signup-complete-title">
      <Brand /><Progress currentStep={5} />
      <header className="signup-heading"><h1 id="signup-complete-title">Vamos deixar a sua marca em destaque</h1><p>Defina a imagem do seu negócio</p></header>
      <label className="signup-avatar" htmlFor="businessLogo" aria-label="Selecionar imagem do negócio">
        {preview ? <img src={preview} alt="Prévia da imagem do negócio" /> : <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="57" r="23"/><path d="M35 133c5-27 21-41 45-41s40 14 45 41"/></svg>}
      </label>
      <input className="signup-file-input" id="businessLogo" type="file" accept="image/*" onChange={handleImageChange} />
      <label className="signup-file-button" htmlFor="businessLogo"><span aria-hidden="true">↥</span>Selecionar arquivo</label>
      <Link className="signup-primary signup-primary--link" to="/login">Entrar no meu espaço</Link>
      <p className="signup-login">Já tem uma conta? <Link to="/login">Entre em seu espaço!</Link></p>
      <Link className="signup-bottom-link" to="/welcome/1">Voltar ao início</Link>
    </section></main>
  )
}
