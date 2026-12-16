import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { InitialIcon } from '../../../dashboard/pages/InitialPageLayout'
import './catalog-sheet.css'

export function CatalogSheet({ title, className = '', onClose, children }: {
  title: string
  className?: string
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      className={`catalog-sheet ${className}`}
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="catalog-sheet-content">
        <header className="catalog-sheet-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose}><InitialIcon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
