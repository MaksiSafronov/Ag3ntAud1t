import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { SessionGate } from './SessionGate'
import './workspace.css'

const base = import.meta.env.BASE_URL
const { pathname, hash, origin } = window.location
// Keep bookmarks from the previous hash-based router working.
if (pathname === base && hash.startsWith('#/')) {
  window.history.replaceState(null, '', origin + base + hash.slice(2))
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename={base}>
    <SessionGate />
  </BrowserRouter>,
)
