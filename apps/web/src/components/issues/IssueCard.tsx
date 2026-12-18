import { Link } from 'react-router-dom'
import { Badge } from '../common/Badge'
import { ExternalLink } from '../common/ExternalLink'
import { PriorityBadge, type IssuePriority } from './PriorityBadge'

export type IssueCardProps = {
  number: number
  title: string
  summary?: string | null
  state?: string | null
  priority?: IssuePriority | null
  categories?: string[]
  authorName?: string | null
  updatedAt?: string | null
  url?: string | null
  statusLabel?: string | null
  to: string
}

function formatDate(value?: string | null): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

export function IssueCard({
  number,
  title,
  summary,
  state,
  priority,
  categories = [],
  authorName,
  updatedAt,
  url,
  statusLabel,
  to,
}: IssueCardProps) {
  return (
    <article className="issue-card">
      <div className="issue-card__top">
        <div className="issue-card__heading">
          <p className="issue-card__number">#{number}</p>
          <h3 className="issue-card__title">
            <Link className="issue-card__title-link" to={to}>
              {title}
            </Link>
          </h3>
        </div>
        <div className="issue-card__badges">
          {state ? <Badge tone={state.toLowerCase() === 'open' ? 'success' : 'neutral'}>{state}</Badge> : null}
          <PriorityBadge priority={priority} />
          {statusLabel ? <Badge tone="info">{statusLabel}</Badge> : null}
        </div>
      </div>

      {summary ? <p className="issue-card__summary">{summary}</p> : null}

      {categories.length > 0 ? (
        <ul className="issue-card__categories" aria-label="Categories">
          {categories.map((category) => (
            <li key={category}>
              <Badge tone="neutral">{category}</Badge>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="issue-card__meta">
        <span>Author: {authorName || 'Not available'}</span>
        <span>Updated: {formatDate(updatedAt)}</span>
      </div>

      <div className="issue-card__actions">
        <Link className="button-link button-link--secondary" to={to}>
          View details
        </Link>
        {url ? <ExternalLink href={url}>Open on GitHub</ExternalLink> : null}
      </div>
    </article>
  )
}
