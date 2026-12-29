import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'
import { practicePaymentComplete, tutorialWriteEvent } from './tutorial-api'
import { finishTutorial } from './tutorial-mode'
import { tutorialSteps } from './tutorial-steps'
import './tutorial.css'

const focusable = 'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]'

function shown(element: HTMLElement) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
}

function activeDialog() {
  return Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1)
}

function matchingElement(selector: string, text?: string | RegExp) {
  const scope = activeDialog() ?? document
  return Array.from(scope.querySelectorAll<HTMLElement>(selector)).find((element) => {
    const label = element.textContent?.trim() ?? ''
    return shown(element) && (text === undefined || (typeof text === 'string' ? label === text : text.test(label)))
  })
}

export default function TutorialGuide() {
  const [index, setIndex] = useState(0)
  const [placement, setPlacement] = useState<{ rect: DOMRect; portal: HTMLElement }>()
  const [waiting, setWaiting] = useState(false)
  const guide = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLElement>(undefined)
  const { pathname } = useLocation()
  const step = tutorialSteps[index]
  const last = index === tutorialSteps.length - 1

  useEffect(() => {
    if (step.route && step.route === pathname) setIndex((current) => current === index ? index + 1 : current)
  }, [index, step.route, pathname])

  useEffect(() => {
    const advance = () => setIndex((current) => current === index ? Math.min(index + 1, tutorialSteps.length - 1) : current)
    target.current = undefined
    setPlacement(undefined)
    setWaiting(false)

    function position() {
      if (step.skipWhenPaid && practicePaymentComplete()) advance()
      const portal = activeDialog() ?? document.body
      const found = step.selector ? matchingElement(step.selector, step.text) : undefined
      const previous = target.current
      target.current = found
      if (found && previous !== found) {
        found.scrollIntoView({ block: 'center', inline: 'nearest' })
        if (!step.continue) {
          const field = found.matches(focusable) ? found : found.querySelector<HTMLElement>(focusable)
          field?.focus({ preventScroll: true })
        }
      }
      if (step.result && Array.from(document.querySelectorAll('[role="status"]')).some((node) => node.textContent === step.result)) advance()
      if (found) {
        const rect = found.getBoundingClientRect()
        setPlacement((current) => current && current.portal === portal && current.rect.x === rect.x && current.rect.y === rect.y
          && current.rect.width === rect.width && current.rect.height === rect.height ? current : { rect, portal })
      } else {
        setPlacement((current) => current?.portal === portal && current.rect.width === 0 ? current : { rect: new DOMRect(), portal })
      }
    }

    function click(event: MouseEvent) {
      const element = event.target
      if (!(element instanceof Element) || guide.current?.contains(element)) return
      if (!target.current?.contains(element) || step.continue) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
      if (step.waitFor || step.result || step.route) return
      if (step.clickWithin && !element.closest(step.clickWithin)) return
      if (element.closest(':disabled')) return
      queueMicrotask(advance)
    }

    function onWrite(event: Event) {
      const { path, data } = (event as CustomEvent<{ path: string; data?: { status?: string } }>).detail
      if (path === step.waitFor && (!step.status || data?.status === step.status)
        && (!step.skipWhenPaid || practicePaymentComplete())) advance()
    }

    function keyboard(event: KeyboardEvent) {
      const element = event.target
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
      const allowed = target.current && !step.continue
        ? [target.current, ...Array.from(target.current.querySelectorAll<HTMLElement>(focusable))].filter((node) => node.matches(focusable) && shown(node))
        : []
      if (guide.current) allowed.push(...Array.from(guide.current.querySelectorAll<HTMLElement>(focusable)).filter(shown))
      if (event.key === 'Tab') {
        event.preventDefault()
        const current = allowed.indexOf(document.activeElement as HTMLElement)
        const next = current < 0 ? (event.shiftKey ? allowed.length - 1 : 0)
          : (current + (event.shiftKey ? -1 : 1) + allowed.length) % allowed.length
        allowed[next]?.focus()
      } else if ((event.key === 'Enter' || event.key === ' ') && element instanceof Element
          && !guide.current?.contains(element) && (!target.current?.contains(element) || step.continue)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    const refresh = window.setInterval(position, 120)
    const timeout = window.setTimeout(() => { if (step.selector && !target.current) setWaiting(true) }, 3500)
    document.addEventListener('click', click, true)
    document.addEventListener('keydown', keyboard, true)
    window.addEventListener(tutorialWriteEvent, onWrite)
    position()
    return () => {
      window.clearTimeout(timeout)
      window.clearInterval(refresh)
      document.removeEventListener('click', click, true)
      document.removeEventListener('keydown', keyboard, true)
      window.removeEventListener(tutorialWriteEvent, onWrite)
    }
  }, [index, step])

  const rect = placement?.rect
  const spotlight = rect && rect.width > 0
  const top = rect ? Math.max(0, rect.top - 4) : 0
  const left = rect ? Math.max(0, rect.left - 4) : 0
  const width = rect ? Math.min(window.innerWidth - left, rect.right + 4 - left) : 0
  const height = rect ? Math.min(window.innerHeight - top, rect.bottom + 4 - top) : 0
  const placeAbove = spotlight && (top + height / 2 > window.innerHeight / 2 || rect.height > window.innerHeight * .55)

  return createPortal(
    <div className="tutorial-layer">
      <div className={spotlight ? 'tutorial-spotlight' : 'tutorial-shade'} aria-hidden="true"
        style={spotlight ? { top, left, width: Math.max(0, width), height: Math.max(0, height) } : undefined} />
      <div className={`tutorial-guide${placeAbove ? ' tutorial-guide--above' : ''}`} ref={guide}>
        <div aria-live="polite">
          <p className="tutorial-step-count">Prática · Etapa {index + 1} de {tutorialSteps.length}</p>
          <h2>{step.title}</h2>
          <p>{step.instruction}</p>
        </div>
        {step.continue && (!step.selector || spotlight) && (
          <button type="button" onClick={() => last ? finishTutorial() : setIndex(index + 1)}>
            {last ? 'Finalizar tutorial' : 'Continuar'}
          </button>
        )}
        {waiting && !spotlight && <button type="button" onClick={() => window.location.reload()}>Reiniciar prática</button>}
      </div>
    </div>,
    placement?.portal ?? document.body,
  )
}
