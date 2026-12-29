export function SkipToContent() {
  return <a className="skip-to-content" href="#main-content" onClick={(event) => {
    const main = document.querySelector('main')
    if (!main) return
    event.preventDefault()
    main.tabIndex = -1
    main.focus()
    main.scrollIntoView({ block: 'start' })
  }}>Pular para o conteúdo</a>
}
