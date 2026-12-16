import { useId, useLayoutEffect, useRef, useState } from 'react'
import './client-details-modal.css'

type ClientDetails = {
  name: string
  phone: string
  email?: string
  orders: number
}

type ClientDetailsModalProps = {
  client: ClientDetails
  onClose: () => void
}

type DetailView = 'overview' | 'notes' | 'orders'

export default function ClientDetailsModal({ client, onClose }: ClientDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [view, setView] = useState<DetailView>('overview')
  const orderCount = `${client.orders} ${client.orders === 1 ? 'Pedido' : 'Pedidos'}`

  useLayoutEffect(() => {
    // O diálogo nativo mantém a navegação por teclado dentro do pop-up.
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="client-details-modal"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="client-details-content">
        <button className="client-details-close" type="button" aria-label="Fechar detalhes" onClick={onClose}>
          <span aria-hidden="true" />
        </button>

        <header className="client-details-header">
          <div className="client-details-avatar" aria-hidden="true" />
          <div>
            <h2 id={titleId}>{client.name}</h2>
            <p>{orderCount}</p>
          </div>
        </header>

        {view === 'overview' ? (
          <>
            <dl className="client-details-contact">
              <div><dt>Telefone:</dt><dd>{client.phone}</dd></div>
              <div><dt>E-mail:</dt><dd>{client.email || 'Não informado'}</dd></div>
            </dl>
            <div className="client-details-actions">
              <button type="button" onClick={() => setView('notes')}>Anotações</button>
              <button type="button" onClick={() => setView('orders')}>Pedidos</button>
            </div>
          </>
        ) : (
          <section className="client-details-summary" aria-live="polite">
            <h3>{view === 'notes' ? 'Anotações' : 'Pedidos'}</h3>
            <p>{view === 'notes' ? 'Nenhuma anotação disponível.' : `Total registrado: ${orderCount.toLocaleLowerCase('pt-BR')}.`}</p>
            <button className="initial-details" type="button" onClick={() => setView('overview')}>Voltar aos detalhes</button>
          </section>
        )}
      </div>
    </dialog>
  )
}
