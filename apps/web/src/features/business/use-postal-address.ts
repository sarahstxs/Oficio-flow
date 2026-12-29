import { useEffect, useRef, useState } from 'react'
import { ApiError, authRequest } from '../auth/auth-api'

const addressFields = ['street', 'district', 'city', 'state'] as const
type AddressField = typeof addressFields[number]
type PostalAddress = Record<AddressField, string | null>
type EditableAddress = Record<AddressField | 'zip', string>

function completePostalCode(value: string) {
  return /^[0-9]{5}-?[0-9]{3}$/.test(value) ? value.replace('-', '') : ''
}

export function usePostalAddress(initial: Partial<EditableAddress>) {
  const [values, setValues] = useState<EditableAddress>({
    zip: initial.zip ?? '',
    street: initial.street ?? '',
    district: initial.district ?? '',
    city: initial.city ?? '',
    state: initial.state ?? '',
  })
  const [status, setStatus] = useState('')
  const request = useRef<AbortController | null>(null)
  const editedDuringLookup = useRef(new Set<AddressField>())

  useEffect(() => () => request.current?.abort(), [])

  async function changePostalCode(zip: string) {
    setValues((current) => ({ ...current, zip }))
    const postalCode = completePostalCode(zip)
    if (postalCode === completePostalCode(values.zip)) return

    request.current?.abort()
    setStatus('')
    if (!postalCode) return

    const controller = new AbortController()
    request.current = controller
    editedDuringLookup.current = new Set()
    setStatus('Consultando CEP…')
    try {
      const address = await authRequest<PostalAddress>(`/postal-codes/${postalCode}`, 'GET', undefined, controller.signal)
      if (controller.signal.aborted) return
      const edited = editedDuringLookup.current
      setValues((current) => {
        const updated = { ...current }
        for (const name of addressFields) {
          if (!edited.has(name)) updated[name] = address[name] ?? ''
        }
        return updated
      })
      setStatus(address.street && address.district ? 'Endereço encontrado. Confira os dados e informe o número.'
        : 'Confira o endereço e preencha os campos que faltam.')
    } catch (error) {
      if (controller.signal.aborted) return
      setStatus(error instanceof ApiError && error.status === 404
        ? 'CEP não encontrado. Confira o CEP ou preencha o endereço manualmente.'
        : 'Não foi possível consultar o CEP. Você pode preencher o endereço manualmente.')
    }
  }

  function field(name: AddressField) {
    return {
      value: values[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value
        editedDuringLookup.current.add(name)
        setValues((current) => ({ ...current, [name]: value }))
      },
    }
  }

  return {
    field,
    status,
    postalCode: {
      value: values.zip,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { void changePostalCode(event.target.value.trim()) },
      autoComplete: 'postal-code',
      inputMode: 'numeric' as const,
      pattern: '[0-9]{5}-?[0-9]{3}',
      maxLength: 9,
    },
  }
}
