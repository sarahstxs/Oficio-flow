export function formatOrderTitle(customerName?: string | null, orderNumber?: string | null) {
  const name = customerName?.trim() || 'Orçamento sem cliente'
  const digits = orderNumber?.match(/^#?([0-9]+)$/)?.[1]
  if (!digits) return name
  return `${name} - #${digits.replace(/^0+(?=[0-9])/, '').padStart(3, '0')}`
}
