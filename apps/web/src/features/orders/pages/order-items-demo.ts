export const itemGroups = [
  { value: 'items', label: 'Itens' },
  { value: 'sides', label: 'Acompanhamentos' },
  { value: 'extras', label: 'Extras' },
] as const

export type ItemGroup = (typeof itemGroups)[number]['value']

export type DemoItem = {
  id: string
  group: ItemGroup
  name: string
  quantity: number
  unitPrice: number
  category: string
  unit: string
  extraValue: number
  extras: { name: string; price: number }[]
  description: string[]
}

const cake: Omit<DemoItem, 'id'> = {
  group: 'items',
  name: 'Bolo 2 kg',
  quantity: 2,
  unitPrice: 13.98,
  category: 'Bolos',
  unit: 'Unidades',
  extraValue: 0,
  extras: [],
  description: ['Bolo de 2 kg preparado sob encomenda.'],
}

export const demoItems: DemoItem[] = [
  ...['1', '2', '3'].map((id) => ({ ...cake, id })),
  {
    id: '4',
    group: 'items',
    name: 'Boneca Rapunzel',
    quantity: 1,
    unitPrice: 23,
    category: 'Bonecos personalizados',
    unit: 'Unidades',
    extraValue: 24.99,
    extras: [{ name: 'Cabelo brilha no escuro', price: 34 }, { name: 'Cenário de fundo rosa', price: 30 }],
    description: ['Boneca personalizada inspirada na Rapunzel, com acabamento artesanal e detalhes delicados.', 'As opções de personalização são definidas na encomenda.'],
  },
  { ...cake, id: '5', group: 'sides', name: 'Docinhos', quantity: 2, unitPrice: 12, category: 'Acompanhamentos' },
  { ...cake, id: '6', group: 'extras', name: 'Embalagem para presente', quantity: 1, unitPrice: 15, category: 'Embalagens' },
]

export function itemTotal(item: DemoItem) {
  return item.unitPrice * item.quantity + item.extraValue
}
