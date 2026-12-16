export const sampleDescription = 'meu marido tava dormindo, eu queimei minha perna com água fervendo e bastou um "preciso da sua ajuda, me queimei com água quente" pra esse homem aparecer na minha frente'

export type ProductOption = { id: string; name: string; price: number; description: string }
export type ProductSettings = {
  available: boolean
  unit: string
  precision: number
  maximum: number
  description: string
  extras: ProductOption[]
  types: ProductOption[]
}

const candles = { name: 'Velas de idade', price: 22, description: sampleDescription }

export function initialProductSettings(name: string): ProductSettings {
  return {
    available: true,
    unit: name === 'Cupcake' ? 'Unidades' : 'Quilogramas',
    precision: 2.5,
    maximum: 2.5,
    description: sampleDescription,
    extras: [{ ...candles, id: 'candles' }, { id: 'box', name: 'Caixa de entrega G', price: 2, description: '' }],
    types: Array.from({ length: 9 }, (_, index) => ({ ...candles, id: String(index + 1) })),
  }
}
