import type { ProductOption } from '../../pages/product-settings'
import { ProductOptionForm, type OptionFormProps } from './ProductOptionForm'

export default function ProductExtraDetailsModal({ entry, ...props }: OptionFormProps & { entry: ProductOption }) {
  return <ProductOptionForm title={entry.name} entry={entry} {...props} />
}
