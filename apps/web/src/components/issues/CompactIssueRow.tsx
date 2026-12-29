import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge, type BadgeTone } from '../common/Badge'

const MAX_ISSUE_TITLE_LENGTH = 45

const PRIORITY_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  'very high': { label: 'P0', tone: 'danger' },
  high: { label: 'P1', tone: 'warning' },
  medium: { label: 'P2', tone: 'accent' },
  low: { label: 'P3', tone: 'info' },
  'very low': { label: 'P4', tone: 'neutral' },
}

function truncateIssueTitle(title: string, maxLength = MAX_ISSUE_TITLE_LENGTH): { text: string; truncated: boolean } {
  const normalized = title.trim()
  if (normalized.length <= maxLength) return { text: normalized, truncated: false }
  return { text: `${normalized.slice(0, maxLength).trimEnd()}...`, truncated: true }
}

function getPriorityBadge(priority?: string | null): { label: string; tone: BadgeTone } {
  const key = (priority ?? '').toLowerCase().trim()
  return PRIORITY_BADGE[key] ?? { label: '—', tone: 'neutral' }
}

export type CompactIssueRowProps = {
  number: number
  title: string
  priority?: string | null
  to: string
}

export function CompactIssueRow({ number, title, priority, to }: CompactIssueRowProps) {
  const { text: titleText, truncated } = truncateIssueTitle(title)
  const priorityBadge = getPriorityBadge(priority)

  return (
    <div className="compact-issue-row" role="listitem">
      <Link className="compact-issue-row__main" to={to} aria-label={`Issue #${number}: ${title}`}>
        <span className="compact-issue-row__id-box">#{number}</span>
        <span className="compact-issue-row__title-wrap">
          <span className="compact-issue-row__title">{titleText}</span>
          {truncated ? (
            <span className="compact-issue-row__tooltip" role="tooltip" aria-hidden="true">
              {title}
            </span>
          ) : null}
        </span>
      </Link>
      <div className="compact-issue-row__priority">
        <Badge tone={priorityBadge.tone}>{priorityBadge.label}</Badge>
      </div>
    </div>
  )
}

export function CompactIssueList({
  ariaLabel,
  children,
}: {
  ariaLabel: string
  children: ReactNode
}) {
  return (
    <div className="compact-issue-list" role="list" aria-label={ariaLabel}>
      {children}
    </div>
  )
}
