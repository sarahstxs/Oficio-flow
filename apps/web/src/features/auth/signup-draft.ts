import { createElement, useEffect } from 'react'
import { Outlet } from 'react-router'

type Fields = Record<string, string>
type SignupDraft = {
  business?: Fields
  account?: Fields
  address?: Fields
  preferences?: { defaultDepositPercent?: number; deliveryPricePerKm?: number; reminderDays?: number }
}

// Credentials live only for the duration of the in-app signup flow.
export const signupDraft: SignupDraft = {}

export function clearSignupDraft() {
  delete signupDraft.business
  delete signupDraft.account
  delete signupDraft.address
  delete signupDraft.preferences
}

export function formValue(data: FormData, key: string) {
  return String(data.get(key) ?? '').trim()
}

export function SignupScope() {
  useEffect(() => clearSignupDraft, [])
  return createElement(Outlet)
}
