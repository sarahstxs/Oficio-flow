import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { authError } from '../../auth/auth-api'
import './business-form.css'

type BusinessFields = Record<string, string>

export function BusinessForm({ save, defaults, action, success, children }: {
  save: (values: BusinessFields) => Promise<void>
  defaults: BusinessFields
  action: string
  success: string
  children: (values: BusinessFields) => ReactNode
}) {
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()

  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    const fields = Object.fromEntries(Array.from(form, ([name, value]) => [name, String(value).trim()]))
    setNotice(undefined)
    setSaving(true)
    try {
      await save(fields)
      setNotice({ text: success })
    } catch (error) {
      setNotice({ text: authError(error), error: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="business-form" onSubmit={submit} onChange={() => setNotice(undefined)}>
      <fieldset className="business-fields" disabled={saving}>{children(defaults)}</fieldset>
      <div className="business-form-footer">
        {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        <button className="catalog-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : action}</button>
      </div>
    </form>
  )
}

export function BusinessField({ label, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="business-field">{label}<input {...input} /></label>
}
