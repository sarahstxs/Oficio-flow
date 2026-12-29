import { useRef, type PointerEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import './welcome-page.css'
import { LegalLinks } from '../../legal/LegalComponents'

type WelcomePageProps = {
  page: 1 | 2 | 3
}

const slides = [
  { title: 'Seu talento, bem organizado', illustration: '/images/welcome-cake.png', alt: 'Placeholder illustration of a decorated cake', description: 'Gerencie encomendas personalizadas do orçamento à entrega, tudo em um só lugar.' },
  { title: 'Orçamentos com a sua cara', illustration: '/images/welcome-creativity.png', alt: 'Placeholder illustration of creative baking tools', description: 'Calcule valores e adiantamentos e compartilhe propostas com a sua marca.' },
  { title: 'Seu negócio no ritmo certo', illustration: '/images/welcome-ideas.png', alt: 'Placeholder illustration of people creating a design', description: 'Acompanhe pagamentos, pedidos e entregas com calendário e lembretes.' },
]


export default function WelcomePage({ page }: WelcomePageProps) {
  const slide = slides[page - 1]
  const navigate = useNavigate()
  const gesture = useRef<{ id: number; x: number; y: number }>(null)

  function startSwipe(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'touch' || !event.isPrimary || (event.target as HTMLElement).closest('a, button')) return
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function endSwipe(event: PointerEvent<HTMLElement>) {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    gesture.current = null
    const horizontal = event.clientX - start.x
    const vertical = event.clientY - start.y
    if (Math.abs(horizontal) < 48 || Math.abs(horizontal) <= Math.abs(vertical) * 1.25) return
    const next = page + (horizontal < 0 ? 1 : -1)
    if (next >= 1 && next <= slides.length) navigate(`/welcome/${next}`)
  }

  return (
    <main className={`welcome-page welcome-page--${page}`}
      onPointerDown={startSwipe} onPointerUp={endSwipe} onPointerCancel={() => { gesture.current = null }}>
      <section className="welcome-stage" aria-label="Welcome to Ofício">
        <img className="welcome-logo" src="/images/oficio-logo.png" alt="Ofício — seu negócio com mais leveza" />
        <div className="welcome-art" aria-hidden="true">
          <span className="welcome-art__shape" aria-hidden="true" />
          <img className="welcome-art__image" src={slide.illustration} alt="" />
        </div>
        <nav className="welcome-pagination" aria-label="Páginas de boas-vindas">
          {slides.map(({ title }, index) => (
            <Link key={title} to={`/welcome/${index + 1}`} aria-label={title} aria-current={page === index + 1 ? 'page' : undefined} />
          ))}
        </nav>
      </section>

      <section className="welcome-card">
        <div className="welcome-card__content">
          <h1>{slide.title}</h1>
          <p>{slide.description}</p>
          <div className="welcome-actions">
            <Link className="welcome-button welcome-button--login" to="/login">Login</Link>
            <Link className="welcome-button welcome-button--signup" to="/signup">Cadastro</Link>
          </div>
        </div>
      </section>
      <LegalLinks />
    </main>
  )
}
