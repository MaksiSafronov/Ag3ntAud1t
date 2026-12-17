import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { auth, legacyKey, type Account } from '../session'

export function AuthPage({ onLogin }: { onLogin: (account: Account) => void }) {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [oldKey] = useState(() => {
    try { return localStorage.getItem(legacyKey) }
    catch { return null }
  })
  const label = register ? 'Создать аккаунт' : 'Войти'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email')).trim()
    const password = String(data.get('password'))
    const issues: Record<string, string> = {}
    if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) issues.email = 'Введите корректный email.'
    if (password.length < 12 || password.length > 128 || !password.trim()) issues.password = 'Введите от 12 до 128 символов.'
    if (register && data.get('confirm') !== password) issues.confirm = 'Пароли не совпадают.'
    setErrors(issues)
    setMessage('')
    const first = Object.keys(issues)[0]
    if (first) {
      form.querySelector<HTMLInputElement>('#' + first)?.focus()
      return
    }
    setBusy(true)
    try {
      const workspaceKey = register && oldKey && data.has('import') ? oldKey : undefined
      const account = await auth(register ? 'register' : 'login', { email, password, workspaceKey })
      if (account) {
        if (workspaceKey) localStorage.removeItem(legacyKey)
        onLogin(account)
      }
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof TypeError) ? error.message : 'Проверьте соединение и повторите попытку.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-page">
    <form className="panel auth-form" noValidate onSubmit={submit} key={String(register)}>
      <span className="brand-terminal">&gt; Ag3ntAud1t<span className="brand-terminal-cursor" /></span>
      <h1>{register ? 'Регистрация' : 'Вход в кабинет'}</h1>
      <div className="field">
        <label htmlFor="email">Электронная почта</label>
        <input id="email" name="email" type="email" autoComplete="username" required
          placeholder="name@example.com" aria-invalid={!!errors.email} aria-describedby="email-error" />
        <p id="email-error" className="field-error">{errors.email}</p>
      </div>
      <div className="field">
        <label htmlFor="password">Пароль</label>
        <div className="password-field">
          <input id="password" name="password" required type={visible ? 'text' : 'password'}
            autoComplete={register ? 'new-password' : 'current-password'}
            aria-invalid={!!errors.password} aria-describedby="password-hint" />
          <button type="button" aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        <p id="password-hint" className={errors.password ? 'field-error' : 'field-hint'}>
          {errors.password || (register && 'От 12 до 128 символов.')}
        </p>
      </div>
      {register && <div className="field">
        <label htmlFor="confirm">Повторите пароль</label>
        <input id="confirm" name="confirm" type={visible ? 'text' : 'password'} required autoComplete="new-password"
          aria-invalid={!!errors.confirm} aria-describedby="confirm-error" />
        <p id="confirm-error" className="field-error">{errors.confirm}</p>
      </div>}
      {register && oldKey && <label className="checkbox-row">
        <input name="import" type="checkbox" />Перенести прежнюю серверную историю этого браузера
      </label>}
      {message && <p className="field-error" role="alert">{message}</p>}
      <button className="button primary" disabled={busy}><LogIn size={18} />{busy ? 'Подождите…' : label}</button>
      <button type="button" className="auth-switch" disabled={busy} onClick={() => {
        setRegister(!register)
        setVisible(false)
        setErrors({})
        setMessage('')
      }}>{register ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}</button>
    </form>
  </main>
}
