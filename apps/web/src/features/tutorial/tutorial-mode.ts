const accountKey = 'oficio:pending-tutorial'
const runKey = 'oficio:tutorial-account'

export const practiceDate = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())

export const isTutorial = typeof window !== 'undefined' && /^\/tutorial\/?$/.test(window.location.pathname)

export function queueTutorial(userId: string) {
  try { localStorage.setItem(accountKey, userId) } catch { /* Storage may be disabled. */ }
}

export function hasPendingTutorial(userId: string) {
  try { return localStorage.getItem(accountKey) === userId } catch { return false }
}

export function launchTutorial(userId: string) {
  try { sessionStorage.setItem(runKey, userId) } catch { /* Tutorial still runs in memory. */ }
  window.location.replace('/tutorial')
}

export function finishTutorial() {
  try {
    const account = sessionStorage.getItem(runKey)
    if (account && hasPendingTutorial(account)) localStorage.removeItem(accountKey)
    sessionStorage.removeItem(runKey)
  } catch { /* Leaving the page still clears the practice data. */ }
  window.location.replace('/dashboard')
}

export async function oficioFetch(path: string, init: RequestInit) {
  if (!isTutorial) return fetch(path, init)
  const { tutorialResponse } = await import('./tutorial-api')
  return tutorialResponse(path, init)
}
