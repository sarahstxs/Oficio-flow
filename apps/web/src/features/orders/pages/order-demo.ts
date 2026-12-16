import { useParams } from 'react-router'

export const orderStages = [
  { id: 'received', label: 'Pedido recebido', icon: 'orders' },
  { id: 'paid', label: 'Pagamento confirmado', icon: 'money' },
  { id: 'preparing', label: 'Em preparação', icon: 'prepare' },
  { id: 'ready', label: 'Pronto para entrega', icon: 'ready' },
  { id: 'completed', label: 'Concluído', icon: 'check' },
  { id: 'cancelled', label: 'Cancelado', icon: 'close' },
] as const

export type OrderStage = (typeof orderStages)[number]['id']

const badgeLabels: Record<OrderStage, string> = {
  received: 'Orçamento',
  paid: 'Pago',
  preparing: 'A ser entregue',
  ready: 'Pronto para entrega',
  completed: 'Entregue',
  cancelled: 'Cancelado',
}

export const orderBadge = (stage: OrderStage) => badgeLabels[stage]
export const isActiveOrder = (stage: OrderStage) => stage !== 'completed' && stage !== 'cancelled'

export const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// Exemplos para reproduzir o protótipo enquanto a API não está conectada.
export const demoOrders = [
  { id: '1', initialStage: 'completed' },
  { id: '2', initialStage: 'received' },
  { id: '3', initialStage: 'preparing' },
  { id: '4', initialStage: 'preparing' },
  { id: '5', initialStage: 'preparing' },
].map((order) => ({
  ...order,
  initialStage: order.initialStage as OrderStage,
  customer: 'Marina Silva',
  quantity: 12,
  shortDate: '11 jan – 11h',
  deliveryDate: '12/03/29',
  deliveryTime: '17h',
  placedAt: '12/09/29 | 12h30',
  address: 'Rua das Flores, 120 – Vila Jaguara, São Paulo – SP, 05116-000',
  distance: '4,7 km',
  subtotal: 198.91,
  discount: 23,
  extra: 4.99,
  shipping: 0,
  deliveryMode: 'Retirada',
  total: 180.90,
}))

export type DemoOrder = (typeof demoOrders)[number]

export const demoDeliveries: DemoOrder[] = [
  { ...demoOrders[2], id: 'delivery-marina', shortDate: '11 jan - 11h', deliveryDate: '11/01/28', deliveryTime: '11h', placedAt: 'Não informado', subtotal: 157.90, discount: 0, extra: 0, shipping: 23, total: 180.90, deliveryMode: 'Entrega' },
  { ...demoOrders[2], id: 'delivery-rodolfo', customer: 'Rodolfo Campos', quantity: 33, shortDate: '11 jan - 18h', deliveryDate: '11/01/28', deliveryTime: '18h', placedAt: 'Não informado', address: 'Não informado', distance: 'Não informada', subtotal: 1760.90, discount: 0, extra: 0, shipping: 200, total: 1960.90, deliveryMode: 'Entrega' },
]

export function useDemoOrder() {
  const { orderId } = useParams()
  return demoOrders.find((order) => order.id === orderId) ?? demoDeliveries.find((order) => order.id === orderId)
}

export function getOrderStage(order: DemoOrder): OrderStage {
  try {
    const stored = window.localStorage.getItem(`oficio:order-stage:${order.id}`)
    return orderStages.find(({ id }) => id === stored)?.id ?? order.initialStage
  } catch {
    return order.initialStage
  }
}

export function saveOrderStage(orderId: string, stage: OrderStage) {
  window.localStorage.setItem(`oficio:order-stage:${orderId}`, stage)
}

export function matchesOrderSearch(text: string, query: string) {
  const normalize = (value: string) => value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
  return normalize(text).includes(normalize(query))
}
