import { useEffect, useState } from 'react'
import { Activity, History } from 'lucide-react'

export function WaitingPanel({ startedAt }: { startedAt?: number }) {
  const [start] = useState(() => startedAt ?? Date.now())
  const [now, setNow] = useState(Date.now)
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000)
    const changed = () => setOnline(navigator.onLine)
    window.addEventListener('online', changed)
    window.addEventListener('offline', changed)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('online', changed)
      window.removeEventListener('offline', changed)
    }
  }, [])

  const seconds = Math.max(0, Math.floor((now - start) / 1000))
  const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
  const checking = startedAt !== undefined
  const Icon = checking ? Activity : History
  let message = checking ? 'Ждём ответ сервера. Отчёт откроется автоматически.' : 'Получаем сохранённые прогоны.'
  if (!online) message = 'Соединение прервано. Проверьте подключение к интернету.'
  else if (seconds >= 8) message = 'Ответ занимает больше времени, чем обычно. Запрос ещё выполняется.'

  return <section className="panel waiting-panel">
    <div className="waiting-header">
      <Icon aria-hidden="true" size={24} />
      <h2>{checking ? 'Проверка выполняется' : 'Загружаем историю…'}</h2>
      <span role="timer" aria-label="Время ожидания">{time}</span>
    </div>
    <div className="waiting-track" aria-hidden="true" />
    <p role="status">{message}</p>
  </section>
}
