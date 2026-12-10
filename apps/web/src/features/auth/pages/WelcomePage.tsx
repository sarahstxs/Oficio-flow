import './welcome-page.css'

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

  return (
    <main className={`welcome-page welcome-page--${page}`}>
      <section className="welcome-stage" aria-label="Welcome to Ofício">
        <img className="welcome-logo" src="/images/oficio-logo.png" alt="Ofício — seu negócio com mais leveza" />
        <div className="welcome-art" aria-label={slide.alt}>
          <span className="welcome-art__shape" aria-hidden="true" />
          <img className="welcome-art__image" src={slide.illustration} alt={slide.alt} />
        </div>
        <div className="welcome-pagination" aria-label={`Page ${page} of 3`}>
          {slides.map((_, index) => <span key={index} className={index + 1 === page ? 'is-active' : ''} />)}
        </div>
      </section>

      <section className="welcome-card">
        <div className="welcome-card__content">
          <h1>{slide.title}</h1>
          <p>{slide.description}</p>
          <div className="welcome-actions">
            <a className="welcome-button welcome-button--login" href="/login">Login</a>
            <a className="welcome-button welcome-button--signup" href="/signup">Cadastro</a>
          </div>
        </div>
      </section>
    </main>
  )
}
