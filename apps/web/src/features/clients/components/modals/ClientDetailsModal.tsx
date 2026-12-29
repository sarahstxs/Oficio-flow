import { useId, useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { customerPath, useCustomerData, type Customer } from '../../customer-api'
import { CustomerFeedback } from '../../pages/client-pages'
import { InitialIcon } from '../../../dashboard/pages/InitialPageLayout'
import './client-details-modal.css'

export default function ClientDetailsModal({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const result = useCustomerData<Customer>(customerPath(customerId))
  const client = result.data

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={dialogRef} className="client-details-modal" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="client-details-content">
        <button className="client-details-close" type="button" aria-label="Fechar detalhes" onClick={onClose}>
          <span aria-hidden="true" />
        </button>
        <header className="client-details-header">
          <div className="client-details-avatar" aria-hidden="true" />
          <div>
            <h2 id={titleId}>{client?.name ?? 'Detalhes do cliente'}</h2>
            {client && <p>{client.orderCount} {client.orderCount === 1 ? 'Pedido' : 'Pedidos'}</p>}
          </div>
        </header>
        {client ? <>
          <dl className="client-details-contact">
            <div><dt>Telefone</dt><dd>{client.phone || 'Não informado'}</dd></div>
            <div><dt>E-mail</dt><dd>{client.email || 'Não informado'}</dd></div>
            <div><dt>Situação</dt><dd>{client.active ? 'Ativo' : 'Inativo'}</dd></div>
          </dl>
          <div className="client-details-actions">
            <Link to={`/clients/${client.id}/notes`} onClick={onClose}><InitialIcon name="notes" /><span>Anotações</span></Link>
            <Link to={`/clients/${client.id}/orders`} onClick={onClose}><InitialIcon name="orders" /><span>Pedidos</span></Link>
            <Link to={`/clients/${client.id}/addresses`} onClick={onClose}><InitialIcon name="pin" /><span>Endereços</span></Link>
            <Link to={`/clients/${client.id}/edit`} onClick={onClose}><InitialIcon name="edit" /><span>Editar cliente</span></Link>
          </div>
        </> : <CustomerFeedback {...result} />}
      </div>
    </dialog>
  )
}
