import { StrictMode, useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { App } from './App'
import { AuthPage } from './pages/AuthPage'
import { createAppStore } from './features/audits/state'
import { auth, restoreSession, signOut, type Account } from './session'

function Cabinet({ account }: { account: Account | 'legacy' }) {
  const [store] = useState(() => createAppStore(account === 'legacy' ? undefined : null))
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (account === 'legacy') return
    const timer = window.setTimeout(signOut, Math.max(0, account.expiresAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [account])

  async function logout() {
    setBusy(true)
    try {
      await auth('logout')
      signOut()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return <Provider store={store}>
    <StrictMode>
      <App account={account === 'legacy' ? undefined : <div className="account">
        {failed ? <span role="alert">Ошибка выхода. Повторите.</span> : <span>{account.email}</span>}
        <button className="button secondary" disabled={busy} onClick={logout}>Выйти</button>
      </div>} />
    </StrictMode>
  </Provider>
}

export function SessionGate() {
  const [account, setAccount] = useState<Account | 'legacy' | 'loading' | 'error' | null>('loading')
  useEffect(() => {
    let current = true
    const reset = () => setAccount(null)
    window.addEventListener('session-ended', reset)
    restoreSession().then(result => {
      if (current) setAccount(result)
    }).catch(() => { if (current) setAccount('error') })
    return () => {
      current = false
      window.removeEventListener('session-ended', reset)
    }
  }, [])

  if (account === 'loading') return <main className="boot" role="status">Проверяем вход…</main>
  if (account === 'error') return <main className="boot">
    <p role="alert">Не удалось подключиться к серверу.</p>
    <button className="button primary" onClick={() => location.reload()}>Повторить</button>
  </main>
  if (!account) return <AuthPage onLogin={setAccount} />
  return <Cabinet account={account} />
}
