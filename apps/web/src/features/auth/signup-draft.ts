import { Component, createElement, useEffect, type ReactNode } from 'react'
import { Outlet } from 'react-router'

type Fields = Record<string, string>
type SignupDraft = {
  business?: Fields
  account?: { fullName: string; email: string; password?: string }
  address?: Fields
  preferences?: { defaultDepositPercent?: number; deliveryPricePerKm?: number; reminderDays?: number }
}

const draftKey = 'oficio:signup-draft'
let scopeGeneration = 0

function readSignupDraft(): SignupDraft {
  try {
    const stored = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null') as SignupDraft | null
    if (!stored || typeof stored !== 'object') return {}
    const account = stored.account
    return {
      business: stored.business,
      account: account && { fullName: account.fullName, email: account.email },
      address: stored.address,
      preferences: stored.preferences,
    }
  } catch {
    return {}
  }
}

// Only non-password fields survive a reload in the same tab.
export const signupDraft: SignupDraft = readSignupDraft()

export function saveSignupDraft() {
  try {
    const { account, ...rest } = signupDraft
    sessionStorage.setItem(draftKey, JSON.stringify({
      ...rest,
      account: account && { fullName: account.fullName, email: account.email },
    }))
  } catch {
    // Continue the form in memory when storage is unavailable.
  }
}

export function clearSignupDraft() {
  delete signupDraft.business
  delete signupDraft.account
  delete signupDraft.address
  delete signupDraft.preferences
  try { sessionStorage.removeItem(draftKey) } catch { /* The in-memory draft has already been cleared. */ }
}

export function formValue(data: FormData, key: string) {
  return String(data.get(key) ?? '').trim()
}

class SignupRecovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return createElement('main', { className: 'signup-page' },
      createElement('section', { className: 'signup-panel' },
        createElement('h1', null, 'Vamos retomar seu cadastro'),
        createElement('p', { role: 'alert' }, 'A etapa não abriu. Os dados das etapas concluídas continuam nesta aba. Ao retomar, você precisará digitar a senha novamente.'),
        createElement('button', { className: 'signup-primary', type: 'button', onClick: () => window.location.reload() }, 'Retomar cadastro'),
      ),
    )
  }
}

export function SignupScope() {
  useEffect(() => {
    const generation = ++scopeGeneration
    return () => {
      queueMicrotask(() => {
        // React can remount effects in development without leaving signup.
        if (scopeGeneration === generation && signupDraft.account) delete signupDraft.account.password
      })
    }
  }, [])
  return createElement(SignupRecovery, { children: createElement(Outlet) })
}
