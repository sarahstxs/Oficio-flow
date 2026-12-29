import { useEffect, useState } from 'react'
import { authError } from '../../auth/auth-api'
import { formatBusinessPostalCode, readBusinessAddress, saveBusinessAddress } from '../business-settings'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { BusinessField, BusinessForm } from '../components/BusinessForm'
import { usePostalAddress } from '../use-postal-address'

export default function BusinessAddressPage() {
  const [address, setAddress] = useState<Awaited<ReturnType<typeof readBusinessAddress>>>()
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    readBusinessAddress(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setAddress(data) })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(authError(reason)) })
    return () => controller.abort()
  }, [attempt])

  const defaults = address && {
    zip: formatBusinessPostalCode(address.postalCode),
    street: address.street ?? '',
    district: address.district ?? '',
    city: address.city ?? '',
    state: address.stateCode ?? '',
    addressLine2: address.addressLine2 ?? '',
    number: address.streetNumber ?? '',
  }
  return (
    <CatalogSubpage title="Endereço" className="catalog-business-address">
      {error && <p role="alert">{error} <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={() => {
        setError(undefined)
        setAttempt((value) => value + 1)
      }}>Tentar novamente</button></p>}
      {!defaults && !error && <p role="status">Carregando endereço do negócio…</p>}
      {defaults && (
        <BusinessForm save={saveBusinessAddress} defaults={defaults} action="Atualizar endereço" success="Endereço atualizado.">
          {(values) => (
            <AddressFields values={values} />
          )}
        </BusinessForm>
      )}
    </CatalogSubpage>
  )
}

function AddressFields({ values }: { values: Record<string, string> }) {
  const { field, postalCode, status } = usePostalAddress(values)
  return (
    <>
      <BusinessField label="CEP" name="zip" {...postalCode} placeholder="70501-900" required />
      {status && <p className="business-address-note" role="status">{status}</p>}
      <BusinessField label="Rua" name="street" autoComplete="address-line1" {...field('street')} placeholder="Rua da Graça" required />
      <BusinessField label="Bairro" name="district" autoComplete="address-level3" {...field('district')} placeholder="Embu das Artes" required />
      <div className="business-city-state">
        <BusinessField label="Cidade" name="city" autoComplete="address-level2" {...field('city')} placeholder="Sorocaba" required />
        <BusinessField label="Estado" name="state" autoComplete="address-level1" pattern="[A-Za-z]{2}" maxLength={2} {...field('state')} placeholder="SP" required />
      </div>
      <BusinessField label="Número" name="number" defaultValue={values.number} placeholder="123" required />
            <BusinessField label="Complemento" name="addressLine2" defaultValue={values.addressLine2} maxLength={120} />
      <p className="business-address-note">O novo endereço vai valer para o cálculo do frete de todos os pedidos feitos a partir do momento que você o salvar. Pedidos já feitos irão continuar com o mesmo valor</p>
    </>
  )
}
