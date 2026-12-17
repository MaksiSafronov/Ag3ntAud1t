import { Activity, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { auditPath, formatAuditDate, scenarios, statusLabels, type AuditRun } from '../features/audits/model'
import { StatusBadge } from './StatusBadge'

export function AuditList({ runs }: { runs: AuditRun[] }) {
  return <ul className="panel audit-list" aria-label="Список прогонов">
    {runs.map(run => <li key={run.id}>
      <Link className="audit-row" to={auditPath(run.id)} aria-label={`Открыть прогон «${run.agent}» · ${scenarios[run.scenario].title} · ${statusLabels[run.status]} · ${formatAuditDate(run.startedAt)}`}>
        <span className="audit-identity">
          <span className="row-icon"><Activity size={17} aria-hidden="true" /></span>
          <span className="row-name"><strong>{run.agent}</strong><small>{scenarios[run.scenario].title}</small></span>
        </span>
        <span className="audit-date"><time dateTime={new Date(run.startedAt).toISOString()}>{formatAuditDate(run.startedAt)}</time></span>
        <StatusBadge status={run.status} />
        <ArrowUpRight className="row-arrow" size={18} aria-hidden="true" />
      </Link>
    </li>)}
  </ul>
}
