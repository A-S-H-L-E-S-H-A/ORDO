import { Card } from '../common/Card'
import { ExternalLink } from '../common/ExternalLink'

export type CodeEvidenceItem = {
  filePath?: string | null
  startLine?: number | null
  endLine?: number | null
  url?: string | null
  note?: string | null
}

type CodeEvidenceProps = {
  items?: CodeEvidenceItem[]
}

function formatRange(start?: number | null, end?: number | null): string {
  if (typeof start !== 'number') return 'Line range not available'
  if (typeof end !== 'number' || end === start) return `Line ${start}`
  return `Lines ${start}-${end}`
}

export function CodeEvidence({ items = [] }: CodeEvidenceProps) {
  return (
    <Card title="Related code evidence" description="File and line evidence is shown only when supplied by backend analysis.">
      {items.length === 0 ? (
        <p className="ui-muted">No code evidence available.</p>
      ) : (
        <ul className="analysis-list">
          {items.map((item, index) => (
            <li key={`${item.filePath ?? 'file'}-${index}`} className="analysis-list__item">
              <p className="analysis-list__title">{item.filePath || 'File path not available'}</p>
              <p className="analysis-list__meta">{formatRange(item.startLine, item.endLine)}</p>
              {item.note ? <p className="analysis-text">{item.note}</p> : null}
              {item.url ? <ExternalLink href={item.url}>Open evidence</ExternalLink> : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
