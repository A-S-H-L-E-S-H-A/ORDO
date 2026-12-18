import { Badge } from '../common/Badge'
import { Card } from '../common/Card'

type AttentionPanelProps = {
  reason?: string | null
  status?: string | null
}

export function AttentionPanel({ reason, status }: AttentionPanelProps) {
  return (
    <Card title="Why this needs attention" description="Evidence-based reason provided by backend analysis.">
      {status ? <div className="analysis-panel__status"><Badge tone="warning">{status}</Badge></div> : null}
      {reason ? <p className="analysis-text">{reason}</p> : <p className="ui-muted">Attention reason not available.</p>}
    </Card>
  )
}
