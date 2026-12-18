import { Avatar } from '../common/Avatar'
import { Badge } from '../common/Badge'

export type IssueMetadataProps = {
  authorName?: string | null
  authorAvatarUrl?: string | null
  authorLogin?: string | null
  assignees?: Array<{ name?: string | null; login?: string | null; avatarUrl?: string | null }>
  createdAt?: string | null
  updatedAt?: string | null
  state?: string | null
}

function formatDate(value?: string | null): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

export function IssueMetadata({
  authorName,
  authorAvatarUrl,
  authorLogin,
  assignees = [],
  createdAt,
  updatedAt,
  state,
}: IssueMetadataProps) {
  return (
    <dl className="issue-metadata">
      <div className="issue-metadata__item">
        <dt>Author</dt>
        <dd className="issue-metadata__value">
          <span className="issue-metadata__person">
            <Avatar src={authorAvatarUrl} alt={authorName || authorLogin || 'Unknown author'} name={authorName || authorLogin} size="sm" />
            <span>{authorName || authorLogin || 'Not available'}</span>
          </span>
        </dd>
      </div>
      <div className="issue-metadata__item">
        <dt>Assignees</dt>
        <dd className="issue-metadata__value">
          {assignees.length > 0 ? (
            <div className="issue-metadata__assignees">
              {assignees.map((assignee, index) => (
                <span key={`${assignee.login ?? assignee.name ?? 'assignee'}-${index}`} className="issue-metadata__person">
                  <Avatar src={assignee.avatarUrl} alt={assignee.name || assignee.login || 'Assignee'} name={assignee.name || assignee.login} size="sm" />
                  <span>{assignee.name || assignee.login || 'Not available'}</span>
                </span>
              ))}
            </div>
          ) : (
            'Unassigned'
          )}
        </dd>
      </div>
      <div className="issue-metadata__item">
        <dt>Created</dt>
        <dd className="issue-metadata__value">{formatDate(createdAt)}</dd>
      </div>
      <div className="issue-metadata__item">
        <dt>Updated</dt>
        <dd className="issue-metadata__value">{formatDate(updatedAt)}</dd>
      </div>
      {state ? (
        <div className="issue-metadata__item">
          <dt>State</dt>
          <dd className="issue-metadata__value">
            <Badge tone={state.toLowerCase() === 'open' ? 'success' : 'neutral'}>{state}</Badge>
          </dd>
        </div>
      ) : null}
    </dl>
  )
}
