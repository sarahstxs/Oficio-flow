export function QuoteQuantity({ label, quantity, onDecrease, onIncrease, canDecrease = true, canIncrease = true }: {
  label: string
  quantity: number
  onDecrease: () => void
  onIncrease: () => void
  canDecrease?: boolean
  canIncrease?: boolean
}) {
  return (
    <div className="quote-stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Diminuir ${label}`} disabled={!canDecrease} onClick={onDecrease}>−</button>
      <output>{quantity}</output>
      <button type="button" aria-label={`Aumentar ${label}`} disabled={!canIncrease} onClick={onIncrease}>+</button>
    </div>
  )
}
