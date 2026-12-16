import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { BusinessField, BusinessForm } from '../components/BusinessForm'

const defaults = { zip: '', street: '', district: '', city: '', state: '', number: '' }

export default function BusinessAddressPage() {
  return (
    <CatalogSubpage title="Endereço" className="catalog-business-address">
      <BusinessForm storageKey="oficio:business:address" defaults={defaults} action="Atualizar endereço" success="Endereço atualizado.">
        {(values) => (
          <>
            <BusinessField label="CEP" name="zip" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" defaultValue={values.zip} placeholder="70501-900" required />
            <BusinessField label="Rua" name="street" autoComplete="address-line1" defaultValue={values.street} placeholder="Rua da Graça" required />
            <BusinessField label="Bairro" name="district" autoComplete="address-level3" defaultValue={values.district} placeholder="Embu das Artes" required />
            <div className="business-city-state">
              <BusinessField label="Cidade" name="city" autoComplete="address-level2" defaultValue={values.city} placeholder="Sorocaba" required />
              <BusinessField label="Estado" name="state" autoComplete="address-level1" pattern="[A-Za-z]{2}" maxLength={2} defaultValue={values.state} placeholder="SP" required />
            </div>
            <BusinessField label="Número" name="number" defaultValue={values.number} placeholder="123" required />
            <p className="business-address-note">O novo endereço vai valer para o cálculo do frete de todos os pedidos feitos a partir do momento que você o salvar. Pedidos já feitos irão continuar com o mesmo valor</p>
          </>
        )}
      </BusinessForm>
    </CatalogSubpage>
  )
}
