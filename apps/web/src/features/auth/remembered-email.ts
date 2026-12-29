const key = 'oficio:remembered-email'

export function rememberedEmail() {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

export function rememberEmail(email: string) {
  try {
    if (email) localStorage.setItem(key, email)
    else localStorage.removeItem(key)
  } catch {
    // Login still works if storage is unavailable.
  }
}
