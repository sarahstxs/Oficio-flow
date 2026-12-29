export default function CustomerPagination({ page, totalPages, onChange }: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null

  return (
    <nav className="client-pagination" aria-label="Paginação">
      <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)}>Anterior</button>
      <span>Página {page + 1} de {totalPages}</span>
      <button type="button" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Próxima</button>
    </nav>
  )
}
