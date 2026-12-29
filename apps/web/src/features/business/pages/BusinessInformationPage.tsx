import { useEffect, useState } from 'react'
import { authError } from '../../auth/auth-api'
import { readBusinessSettings, saveBusinessSettings, uploadBusinessLogo } from '../business-settings'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { BusinessField, BusinessForm } from '../components/BusinessForm'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function BusinessInformationPage() {
  const [settings, setSettings] = useState<Awaited<ReturnType<typeof readBusinessSettings>>>()
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [logoBusy, setLogoBusy] = useState(false)
  const [logoNotice, setLogoNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    readBusinessSettings(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setSettings(data) })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(authError(reason)) })
      return () => controller.abort()
  }, [attempt])

  async function updateLogo(file: File) {
    setLogoBusy(true)
    setLogoNotice('')
    try {
      const result = await uploadBusinessLogo(file)
      setSettings((current) => current && ({ ...current, business: { ...current.business, logoUrl: result.logoUrl } }))
      setLogoNotice('Logo atualizada.')
    } catch (reason) {
      setLogoNotice(authError(reason))
    } finally {
      setLogoBusy(false)
    }
  }

  const defaults = settings && {
    name: settings.business.businessName,
    phone: settings.business.phone ?? '',
    email: settings.business.contactEmail ?? '',
    instagram: settings.business.instagramHandle ?? '',
    deposit: String(settings.defaultDepositPercent),
    rate: currency.format(settings.deliveryPricePerKm),
    reminder: String(settings.reminderDays),
    timeZone: settings.timeZone,
  }
  return (
    <CatalogSubpage title="Informações do negócio" className="catalog-business-information">
      {error && <p role="alert">{error} <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={() => {
        setError(undefined)
        setAttempt((value) => value + 1)
      }}>Tentar novamente</button></p>}
      {!defaults && !error && <p role="status">Carregando informações do negócio…</p>}
      {settings && (
        <div className="business-section">
          {settings.business.logoUrl && <img src={settings.business.logoUrl} alt="Logo atual do negócio" referrerPolicy="no-referrer" width="56" height="56" />}
          <label className="business-field">Alterar logo
            <input className="oficio-image-picker" type="file" accept="image/png,image/jpeg" disabled={logoBusy} onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void updateLogo(file)
            }} />
          </label>
          {logoNotice && <p role="status">{logoNotice}</p>}
        </div>
      )}
      {defaults && (
        <BusinessForm save={saveBusinessSettings} defaults={defaults} action="Atualizar informações" success="Informações atualizadas.">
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
                <BusinessField label="Antecedência do lembrete (dias)" name="reminder" type="number" min="0" max="99999" step="1" defaultValue={values.reminder} required />
                <BusinessField label="Fuso horário" name="timeZone" defaultValue={values.timeZone} required />
                <BusinessField label="Instagram (Opcional)" name="instagram" defaultValue={values.instagram} placeholder="@OfícioEncomendas" />
              </fieldset>
            </>
          )}
        </BusinessForm>
      )}
    </CatalogSubpage>
  )
}
