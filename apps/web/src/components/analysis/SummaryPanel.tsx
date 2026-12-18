import { Card } from '../common/Card'

type SummaryPanelProps = {
  summary?: string | null
  isLoading?: boolean
}

export function SummaryPanel({ summary, isLoading = false }: SummaryPanelProps) {
  return (
    <Card title="AI Summary" description="Summary is shown only when provided by the backend.">
      {isLoading ? <p className="ui-muted">Loading summary…</p> : null}
      {!isLoading && summary ? <p className="analysis-text">{summary}</p> : null}
      {!isLoading && !summary ? <p className="ui-muted">Summary not available.</p> : null}
    </Card>
  )
}
