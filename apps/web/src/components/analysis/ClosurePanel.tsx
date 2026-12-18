import { Badge } from '../common/Badge'
import { Card } from '../common/Card'

type ClosurePanelProps = {
  reason?: string | null
  status?: string | null
}

export function ClosurePanel({ reason, status }: ClosurePanelProps) {
  return (
    <Card title="Closure recommendation" description="Recommendation for human review. This does not close issues automatically.">
      {status ? <div className="analysis-panel__status"><Badge tone="info">{status}</Badge></div> : null}
      {reason ? <p className="analysis-text">{reason}</p> : <p className="ui-muted">Closure reason not available.</p>}
    </Card>
  )
}
