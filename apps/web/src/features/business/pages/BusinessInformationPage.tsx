import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { BusinessField, BusinessForm } from '../components/BusinessForm'

const defaults = { name: '', phone: '', email: '', deposit: '50', rate: 'R$ 2,50', reminder: '1', instagram: '' }

export default function BusinessInformationPage() {
  return (
    <CatalogSubpage title="Informações do negócio" className="catalog-business-information">
      <BusinessForm storageKey="oficio:business:information" defaults={defaults} action="Atualizar informações" success="Informações atualizadas.">
        {(values) => (
          <>
            <fieldset className="business-section">
              <legend><span>Informações gerais</span></legend>
              <BusinessField label="Nome do negócio" name="name" autoComplete="organization" defaultValue={values.name} placeholder="Ex: Doces Ofício" required />
              <BusinessField label="Telefone do negócio (Opcional)" name="phone" type="tel" autoComplete="tel" defaultValue={values.phone} placeholder="(11) 99999-9999" />
              <BusinessField label="E-mail comercial (Opcional)" name="email" type="email" autoComplete="email" defaultValue={values.email} placeholder="doces@oficio.com.br" />
            </fieldset>
            <fieldset className="business-section">
              <legend><span>Preferências</span></legend>
              <BusinessField label="Entrada padrão (%)" name="deposit" type="number" min="0" max="100" step="0.01" defaultValue={values.deposit} required />
              <BusinessField label="Taxa por km" name="rate" inputMode="decimal" defaultValue={values.rate} required />
              <BusinessField label="Antecedência do lembrete (dias)" name="reminder" type="number" min="0" step="1" defaultValue={values.reminder} required />
              <BusinessField label="Instagram (Opcional)" name="instagram" defaultValue={values.instagram} placeholder="@OfícioEncomendas" />
            </fieldset>
          </>
        )}
      </BusinessForm>
    </CatalogSubpage>
  )
}
