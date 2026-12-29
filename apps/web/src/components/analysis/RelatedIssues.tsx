import { Card } from '../common/Card'
import { ExternalLink } from '../common/ExternalLink'

export type RelatedIssueItem = {
  number: number
  title: string
  url?: string | null
  summary?: string | null
  similarityScore?: number | null
}

type RelatedIssuesProps = {
  items?: RelatedIssueItem[]
}

export function RelatedIssues({ items = [] }: RelatedIssuesProps) {
  return (
    <Card title="Related solved issues" description="Related issues are shown only when supplied by backend analysis.">
      {items.length === 0 ? (
        <p className="ui-muted">No related solved issues available.</p>
      ) : (
        <ul className="analysis-list">
          {items.map((item) => (
            <li key={item.number} className="analysis-list__item">
              <div className="analysis-list__header">
                <p className="analysis-list__title">#{item.number} — {item.title}</p>
                {typeof item.similarityScore === 'number' ? (
                  <span className="analysis-list__meta">
                    Similarity: {item.similarityScore >= 0 && item.similarityScore <= 1 ? `${(item.similarityScore * 100).toFixed(0)}%` : String(item.similarityScore)}
                  </span>
                ) : null}
              </div>
              {item.summary ? <p className="analysis-text">{item.summary}</p> : <p className="ui-muted">No summary available.</p>}
              {item.url ? <ExternalLink href={item.url}>View issue</ExternalLink> : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
