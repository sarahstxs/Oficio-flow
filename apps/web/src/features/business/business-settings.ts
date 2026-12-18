import { ApiError, authRequest, type Business } from '../auth/auth-api'

type Preferences = { defaultDepositPercent: string; deliveryPricePerKm: string; reminderDays: number; timeZone: string }

export async function readBusinessSettings(signal: AbortSignal) {
  const [business, preferences] = await Promise.all([
    authRequest<Business>('/business', 'GET', undefined, signal),
    authRequest<Preferences>('/business/preferences', 'GET', undefined, signal),
  ])
  return { ...preferences, business, deliveryPricePerKm: Number(preferences.deliveryPricePerKm) }
}

export async function saveBusinessSettings(values: Record<string, string>) {
  const rate = values.rate.replace(/^R\$\s*/, '')
  const normalized = rate.includes(',') ? rate.replaceAll('.', '').replace(',', '.') : rate
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized)) {
    throw new ApiError(400, 'Informe uma taxa por km válida, com até duas casas decimais.')
  }

  await authRequest<Business>('/business', 'PATCH', {
    businessName: values.name,
    phone: values.phone || null,
    contactEmail: values.email || null,
    instagramHandle: values.instagram || null,
  })
  await authRequest<Preferences>('/business/preferences', 'PATCH', {
    defaultDepositPercent: values.deposit,
    deliveryPricePerKm: normalized,
    reminderDays: Number(values.reminder),
    timeZone: values.timeZone,
  })
}

type BusinessAddress = {
  postalCode: string | null
  street: string | null
  streetNumber: string | null
  district: string | null
  city: string | null
  stateCode: string | null
  addressLine2?: string | null
  countryCode?: string | null
}

const addressPath = '/business/address'

export function readBusinessAddress(signal: AbortSignal) {
  return authRequest<BusinessAddress>(addressPath, 'GET', undefined, signal)
}

export async function saveBusinessAddress(values: Record<string, string>) {
  await authRequest<BusinessAddress>(addressPath, 'PUT', {
    postalCode: values.zip,
    street: values.street,
    streetNumber: values.number,
    district: values.district,
    city: values.city,
    stateCode: values.state,
    addressLine2: values.addressLine2 || null,
    countryCode: 'BR',
  })
}

export function uploadBusinessLogo(file: File) {
  const body = new FormData()
  body.set('file', file)
  return authRequest<{ logoUrl: string }>('/business/logo', 'PUT', body)
}

export function formatBusinessPostalCode(postalCode: string | null) {
  return postalCode?.replace(/^(\d{5})(\d{3})$/, '$1-$2') ?? ''
}
