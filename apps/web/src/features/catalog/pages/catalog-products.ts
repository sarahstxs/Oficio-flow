export const catalogProducts = Array.from({ length: 16 }, (_, index) => ({
  id: String(index + 1),
  name: index % 2 === 0 ? 'Bolo personalizado' : 'Cupcake',
}))
