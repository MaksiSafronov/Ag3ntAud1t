import type { ReactNode } from 'react'
import { ClipboardList } from 'lucide-react'

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="panel empty-state">
    <ClipboardList size={28} aria-hidden="true" />
    <h2>{title}</h2>
    <p>{description}</p>
    {action}
  </div>
}
