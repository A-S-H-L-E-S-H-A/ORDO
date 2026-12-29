import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { EmptyState } from '../components/common/EmptyState'
import { ErrorState } from '../components/common/ErrorState'
import { ExternalLink } from '../components/common/ExternalLink'
import { Loader } from '../components/common/Loader'
import { IssueDescription } from '../components/issues/IssueDescription'
import { IssueMetadata } from '../components/issues/IssueMetadata'
import { PriorityBadge } from '../components/issues/PriorityBadge'
import { AttentionPanel } from '../components/analysis/AttentionPanel'
import { CodeEvidence } from '../components/analysis/CodeEvidence'
import { ContributorRanking } from '../components/analysis/ContributorRanking'
import { HumanReviewNotice } from '../components/analysis/HumanReviewNotice'
import { RelatedIssues } from '../components/analysis/RelatedIssues'
import { SummaryPanel } from '../components/analysis/SummaryPanel'
import { useActionableIssueQuery, useRelatedSolvedIssuesQuery } from '../query/hooks'

function formatDate(value?: string | null): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function ActionableIssueDetailPage() {
  const { issueNumber: issueNumberParam } = useParams()
  const issueNumber = Number(issueNumberParam)
  const hasValidIssueNumber = Number.isFinite(issueNumber) && issueNumber > 0

  const issueQuery = useActionableIssueQuery(issueNumber)
  const relatedQuery = useRelatedSolvedIssuesQuery(issueNumber)

  const issue = issueQuery.data

  if (!hasValidIssueNumber) {
    return (
      <section className="page">
        <PageHeader
          eyebrow="Actionable issue"
          title="Invalid issue"
          description="The issue number in the URL is not valid."
          breadcrumbs={[{ label: 'Actionable Issues', to: '/issues/attention' }, { label: 'Invalid issue' }]}
        />
        <EmptyState title="Invalid issue number" description="Please return to the Actionable Issues list and open a valid issue." action={<Link className="button-link" to="/issues/attention">Back to Actionable Issues</Link>} />
      </section>
    )
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="Actionable issue"
        title={issue ? `#${issue.number} — ${issue.title}` : `Issue #${issueNumber}`}
        description="Review the GitHub issue details and backend-provided ORDO analysis before taking action."
        breadcrumbs={[
          { label: 'Actionable Issues', to: '/issues/attention' },
          { label: `Issue #${issueNumber}` },
        ]}
      />

      {issueQuery.isLoading ? <Loader label="Loading issue details…" /> : null}
      {issueQuery.isError ? (
        <ErrorState
          title="Unable to load issue details"
          message={issueQuery.error instanceof Error ? issueQuery.error.message : 'Unknown error.'}
          action={<Button variant="secondary" onClick={() => void issueQuery.refetch()}>Retry</Button>}
        />
      ) : null}

      {!issueQuery.isLoading && !issueQuery.isError && !issue ? (
        <EmptyState
          title="Issue not found"
          description="No actionable issue was found for this issue number."
          action={<Link className="button-link" to="/issues/attention">Back to Actionable Issues</Link>}
        />
      ) : null}

      {!issueQuery.isLoading && !issueQuery.isError && issue ? (
        <>
          <Card title="GitHub issue details" description="Information from the issue record. ORDO analysis is shown separately below.">
            <div className="issue-detail__badges">
              {issue.state ? <Badge tone={issue.state.toLowerCase() === 'open' ? 'success' : 'neutral'}>{issue.state}</Badge> : null}
              <PriorityBadge priority={issue.priority} />
              {(issue.categories ?? []).map((category) => (
                <Badge key={category} tone="neutral">{category}</Badge>
              ))}
              {issue.analysis?.recommendationStatus ? <Badge tone="warning">{issue.analysis.recommendationStatus}</Badge> : null}
            </div>

            <div className="issue-detail__section">
              <IssueMetadata
                authorName={issue.author?.name ?? null}
                authorAvatarUrl={issue.author?.avatarUrl ?? null}
                authorLogin={issue.author?.login ?? null}
                assignees={(issue.assignees ?? []).map((assignee) => ({
                  name: assignee.name ?? null,
                  login: assignee.login ?? null,
                  avatarUrl: assignee.avatarUrl ?? null,
                }))}
                createdAt={issue.createdAt ?? null}
                updatedAt={issue.updatedAt ?? null}
                state={issue.state ?? null}
              />
            </div>

            <div className="issue-detail__section">
              <IssueDescription description={null} title="Issue description" />
              <p className="ui-muted">Full issue body is not available in the current frontend data contract. Summary and analysis are shown below when provided.</p>
              {issue.url ? <div className="issue-detail__link"><ExternalLink href={issue.url}>Open issue on GitHub</ExternalLink></div> : null}
            </div>

            <div className="issue-detail__meta-grid">
              <div>
                <p className="issue-detail__meta-label">Last updated</p>
                <p className="issue-detail__meta-value">{formatDate(issue.updatedAt)}</p>
              </div>
              <div>
                <p className="issue-detail__meta-label">Created</p>
                <p className="issue-detail__meta-value">{formatDate(issue.createdAt)}</p>
              </div>
              <div>
                <p className="issue-detail__meta-label">Comments</p>
                <p className="issue-detail__meta-value">{typeof issue.commentCount === 'number' ? issue.commentCount : 'Not available'}</p>
              </div>
            </div>
          </Card>

          <div className="issue-detail__analysis-header">
            <div>
              <p className="page-header__eyebrow">ORDO analysis</p>
              <h2 className="dashboard-section__title">Analysis and evidence</h2>
              <p className="dashboard-section__description">Backend-provided analysis is shown separately from the GitHub issue record. Missing evidence is not fabricated.</p>
            </div>
          </div>

          <HumanReviewNotice />

          <div className="dashboard-grid dashboard-grid--two">
            <SummaryPanel summary={issue.analysis?.summary} />
            <AttentionPanel reason={issue.analysis?.attentionReason} status={issue.analysis?.recommendationStatus || (issue.needsAttention ? 'Needs attention' : null)} />
          </div>

          <Card title="Analysis status" description="Available analysis and retrieval metadata.">
            <dl className="dashboard-status-list">
              <div className="dashboard-status-list__item">
                <dt>Recommendation status</dt>
                <dd>{issue.analysis?.recommendationStatus || (issue.needsAttention ? 'Needs attention' : 'Not available')}</dd>
              </div>
              <div className="dashboard-status-list__item">
                <dt>Confidence</dt>
                <dd>{typeof issue.analysis?.confidence === 'number' ? `${Math.round(issue.analysis.confidence * 100)}% (backend-provided)` : 'Not available'}</dd>
              </div>
              <div className="dashboard-status-list__item">
                <dt>Summary</dt>
                <dd>{issue.analysis?.summary ? 'Available' : 'Not available'}</dd>
              </div>
              <div className="dashboard-status-list__item">
                <dt>Code evidence</dt>
                <dd>{issue.analysis?.codeEvidence && issue.analysis.codeEvidence.length > 0 ? `${issue.analysis.codeEvidence.length} item(s)` : 'Not available'}</dd>
              </div>
            </dl>
          </Card>

          <CodeEvidence items={issue.analysis?.codeEvidence ?? []} />

          <div className="dashboard-grid dashboard-grid--two">
            {relatedQuery.isLoading ? <Loader label="Loading related solved issues…" /> : null}
            {relatedQuery.isError ? (
              <ErrorState
                title="Unable to load related solved issues"
                message={relatedQuery.error instanceof Error ? relatedQuery.error.message : 'Unknown error.'}
                action={<Button variant="secondary" onClick={() => void relatedQuery.refetch()}>Retry</Button>}
              />
            ) : null}
            {!relatedQuery.isLoading && !relatedQuery.isError ? (
              <RelatedIssues
                items={(relatedQuery.data?.relatedIssues ?? []).map((item) => ({
                  number: item.number,
                  title: item.title,
                  url: item.url ?? null,
                  summary: item.summary ?? null,
                  similarityScore: item.similarityScore ?? null,
                }))}
              />
            ) : null}

            {!relatedQuery.isLoading && !relatedQuery.isError ? (
              <ContributorRanking
                contributors={(relatedQuery.data?.contributors ?? []).map((c) => ({
                  name: c.user?.name ?? null,
                  login: c.user?.login ?? null,
                  avatarUrl: c.user?.avatarUrl ?? null,
                  score: c.score ?? null,
                  evidence: c.evidence ?? null,
                }))}
              />
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  )
}
