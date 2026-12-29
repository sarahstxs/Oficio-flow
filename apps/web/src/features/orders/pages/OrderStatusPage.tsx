import { Navigate, useLocation, useParams } from 'react-router'

export default function OrderStatusPage() {
  const { orderId } = useParams()
  const { state } = useLocation()
  return <Navigate to={orderId ? `/orders/${encodeURIComponent(orderId)}` : '/orders'} replace state={state} />
}
