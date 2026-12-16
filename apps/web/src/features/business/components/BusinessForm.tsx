import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { readCatalogValue, saveCatalogValue } from '../../catalog/components/catalog-storage'
import './business-form.css'

type BusinessFields = Record<string, string>

export function BusinessForm({ storageKey, defaults, action, success, children }: {
  storageKey: string
  defaults: BusinessFields
  action: string
  success: string
  children: (values: BusinessFields) => ReactNode
}) {
  const [values] = useState(() => readCatalogValue(storageKey, defaults))
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = Object.fromEntries(Array.from(form, ([name, value]) => [name, String(value).trim()]))
    try {
      saveCatalogValue(storageKey, fields)
      setNotice({ text: success })
    } catch {
      setNotice({ text: 'Não foi possível salvar as informações neste navegador.', error: true })
    }
  }

  return (
    <form className="business-form" onSubmit={submit} onChange={() => setNotice(undefined)}>
      <div className="business-fields">{children(values)}</div>
      <div className="business-form-footer">
        {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        <button className="catalog-primary" type="submit">{action}</button>
      </div>
    </form>
  )
}

export function BusinessField({ label, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="business-field">{label}<input {...input} /></label>
}
