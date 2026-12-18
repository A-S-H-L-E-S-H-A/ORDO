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
import { ClosurePanel } from '../components/analysis/ClosurePanel'
import { CodeEvidence } from '../components/analysis/CodeEvidence'
import { ContributorRanking } from '../components/analysis/ContributorRanking'
import { HumanReviewNotice } from '../components/analysis/HumanReviewNotice'
import { RelatedIssues } from '../components/analysis/RelatedIssues'
import { SummaryPanel } from '../components/analysis/SummaryPanel'
import { useClosableIssueQuery, useRelatedSolvedIssuesQuery } from '../query/hooks'

function formatDate(value?: string | null): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function ClosableIssueDetailPage() {
  const { issueNumber: issueNumberParam } = useParams()
  const issueNumber = Number(issueNumberParam)
  const hasValidIssueNumber = Number.isFinite(issueNumber) && issueNumber > 0

  const issueQuery = useClosableIssueQuery(issueNumber)
  const relatedQuery = useRelatedSolvedIssuesQuery(issueNumber)
  const issue = issueQuery.data

  if (!hasValidIssueNumber) {
    return (
      <section className="page">
        <PageHeader eyebrow="Closable issue" title="Invalid issue" description="The issue number in the URL is not valid." breadcrumbs={[{ label: 'Closable Issues', to: '/issues/closable' }, { label: 'Invalid issue' }]} />
        <EmptyState title="Invalid issue number" description="Please return to the Closable Issues list and open a valid issue." action={<Link className="button-link" to="/issues/closable">Back to Closable Issues</Link>} />
      </section>
    )
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="Closable issue"
        title={issue ? `#${issue.number} — ${issue.title}` : `Issue #${issueNumber}`}
        description="Review the closure recommendation and supporting evidence. Human review is required before any action."
        breadcrumbs={[{ label: 'Closable Issues', to: '/issues/closable' }, { label: `Issue #${issueNumber}` }]}
      />

      {issueQuery.isLoading ? <Loader label="Loading issue details…" /> : null}
      {issueQuery.isError ? <ErrorState title="Unable to load issue details" message={issueQuery.error instanceof Error ? issueQuery.error.message : 'Unknown error.'} action={<Button variant="secondary" onClick={() => void issueQuery.refetch()}>Retry</Button>} /> : null}
      {!issueQuery.isLoading && !issueQuery.isError && !issue ? <EmptyState title="Issue not found" description="No closable issue was found for this issue number." action={<Link className="button-link" to="/issues/closable">Back to Closable Issues</Link>} /> : null}

      {!issueQuery.isLoading && !issueQuery.isError && issue ? (
        <>
          <HumanReviewNotice title="Human review required before closure">This is a recommendation only. ORDO does not close GitHub issues automatically. Verify the evidence and repository permissions before taking any action.</HumanReviewNotice>

          <Card title="GitHub issue details" description="Information from the issue record. Closure analysis is shown separately below.">
            <div className="issue-detail__badges">
              {issue.state ? <Badge tone={issue.state.toLowerCase() === 'open' ? 'success' : 'neutral'}>{issue.state}</Badge> : null}
              <PriorityBadge priority={issue.priority} />
              {(issue.categories ?? []).map((category) => (<Badge key={category} tone="neutral">{category}</Badge>))}
              {issue.analysis?.recommendationStatus ? <Badge tone="info">{issue.analysis.recommendationStatus}</Badge> : (issue.isClosableRecommendation ? <Badge tone="info">Closure review</Badge> : null)}
            </div>
            <div className="issue-detail__section">
              <IssueMetadata
                authorName={issue.author?.name ?? null}
                authorAvatarUrl={issue.author?.avatarUrl ?? null}
                authorLogin={issue.author?.login ?? null}
                assignees={(issue.assignees ?? []).map((assignee) => ({ name: assignee.name ?? null, login: assignee.login ?? null, avatarUrl: assignee.avatarUrl ?? null }))}
                createdAt={issue.createdAt ?? null}
                updatedAt={issue.updatedAt ?? null}
                state={issue.state ?? null}
              />
            </div>
            <div className="issue-detail__section">
              <IssueDescription description={null} title="Issue description" />
              <p className="ui-muted">Full issue body is not available in the current frontend data contract. Closure analysis is shown below when provided.</p>
              {issue.url ? <div className="issue-detail__link"><ExternalLink href={issue.url}>Open issue on GitHub</ExternalLink></div> : null}
            </div>
            <div className="issue-detail__meta-grid">
              <div><p className="issue-detail__meta-label">Last updated</p><p className="issue-detail__meta-value">{formatDate(issue.updatedAt)}</p></div>
              <div><p className="issue-detail__meta-label">Created</p><p className="issue-detail__meta-value">{formatDate(issue.createdAt)}</p></div>
              <div><p className="issue-detail__meta-label">Comments</p><p className="issue-detail__meta-value">{typeof issue.commentCount === 'number' ? issue.commentCount : 'Not available'}</p></div>
            </div>
          </Card>

          <div className="issue-detail__analysis-header">
            <div>
              <p className="page-header__eyebrow">ORDO analysis</p>
              <h2 className="dashboard-section__title">Closure recommendation and evidence</h2>
              <p className="dashboard-section__description">Backend-provided recommendation evidence is shown separately from the GitHub issue record. Missing evidence is not fabricated.</p>
            </div>
          </div>

          <div className="dashboard-grid dashboard-grid--two">
            <SummaryPanel summary={issue.analysis?.summary} />
            <ClosurePanel reason={issue.analysis?.closureReason} status={issue.analysis?.recommendationStatus || (issue.isClosableRecommendation ? 'Recommended for closure review' : null)} />
          </div>

          <Card title="Recommendation status" description="Available closure recommendation metadata.">
            <dl className="dashboard-status-list">
              <div className="dashboard-status-list__item"><dt>Recommendation status</dt><dd>{issue.analysis?.recommendationStatus || (issue.isClosableRecommendation ? 'Recommended for closure review' : 'Not available')}</dd></div>
              <div className="dashboard-status-list__item"><dt>Confidence</dt><dd>{typeof issue.analysis?.confidence === 'number' ? `${Math.round(issue.analysis.confidence * 100)}% (backend-provided)` : 'Not available'}</dd></div>
              <div className="dashboard-status-list__item"><dt>Human approval required</dt><dd>Not available from current data contract</dd></div>
              <div className="dashboard-status-list__item"><dt>Permission verification</dt><dd>Not available from current data contract</dd></div>
            </dl>
          </Card>

          <CodeEvidence items={issue.analysis?.codeEvidence ?? []} />

          <div className="dashboard-grid dashboard-grid--two">
            {relatedQuery.isLoading ? <Loader label="Loading related solved issues…" /> : null}
            {relatedQuery.isError ? <ErrorState title="Unable to load related solved issues" message={relatedQuery.error instanceof Error ? relatedQuery.error.message : 'Unknown error.'} action={<Button variant="secondary" onClick={() => void relatedQuery.refetch()}>Retry</Button>} /> : null}
            {!relatedQuery.isLoading && !relatedQuery.isError ? <RelatedIssues items={(relatedQuery.data?.relatedIssues ?? []).map((item) => ({ number: item.number, title: item.title, url: item.url ?? null, summary: item.summary ?? null, similarityScore: item.similarityScore ?? null }))} /> : null}
            {!relatedQuery.isLoading && !relatedQuery.isError ? <ContributorRanking contributors={(relatedQuery.data?.contributors ?? []).map((c) => ({ name: c.user?.name ?? null, login: c.user?.login ?? null, avatarUrl: c.user?.avatarUrl ?? null, score: c.score ?? null, evidence: c.evidence ?? null }))} /> : null}
          </div>

          <p className="ui-muted"><Link className="breadcrumbs__link" to={`/issues/${issue.number}/related-solved`}>View related solved issues page</Link></p>
        </>
      ) : null}
    </section>
  )
}
