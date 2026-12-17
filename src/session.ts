export const apiBaseUrl = import.meta.env.VITE_AUDIT_API_URL?.trim().replace(/\/+$/, '')
const sessionKey = 'ag3ntaud1t:session'
export const legacyKey = 'agentaudit:workspace:v1'
export type Account = { email: string; expiresAt: number }
export const token = () => sessionStorage.getItem(sessionKey)

export function signOut() {
  sessionStorage.removeItem(sessionKey)
  window.dispatchEvent(new Event('session-ended'))
}

export async function auth(action: 'session' | 'register' | 'login' | 'logout', data?: object) {
  const headers: Record<string, string> = {}
  if (data) headers['Content-Type'] = 'application/json'
  if (token()) headers.Authorization = 'Bearer ' + token()
  const response = await fetch(apiBaseUrl + '/api/auth/' + action, {
    method: action === 'session' ? 'GET' : 'POST',
    headers, body: JSON.stringify(data), signal: AbortSignal.timeout(15000), redirect: 'error',
  })
  if (response.status === 204) return null
  const body = await response.json().catch(() => null)
  if (response.status === 401 && (action === 'session' || action === 'logout')) {
    sessionStorage.removeItem(sessionKey)
    return null
  }
  if (!response.ok) throw new Error(body?.error || 'Сервис входа временно недоступен.')
  if (typeof body?.email !== 'string' || !Number.isFinite(body.expiresAt)) throw new Error('Ошибка ответа сервера.')
  if (action !== 'session') {
    if (typeof body.token !== 'string') throw new Error('Сервер не вернул сессию.')
    sessionStorage.setItem(sessionKey, body.token)
  }
  return { email: body.email as string, expiresAt: body.expiresAt as number }
}

export async function restoreSession() {
  if (token()) return auth('session')
  // During the server rollout only the previous API requests a workspace key.
  const response = await fetch(apiBaseUrl + '/api/audits', { signal: AbortSignal.timeout(10000) })
  if (response.status !== 401) throw new Error('Не удалось проверить версию API.')
  const body = await response.json()
  return body.error === 'Требуется ключ кабинета.' ? 'legacy' as const : null
}
