import { statusLabels, type AuditStatus } from '../features/audits/model'

export function StatusBadge({ status }: { status: AuditStatus }) {
  return <span className={`status-badge status-${status}`}><span aria-hidden="true" />{statusLabels[status]}</span>
}
