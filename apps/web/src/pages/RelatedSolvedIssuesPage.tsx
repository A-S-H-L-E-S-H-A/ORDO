import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { EmptyState } from '../components/common/EmptyState'
import { ErrorState } from '../components/common/ErrorState'
import { Loader } from '../components/common/Loader'
import { ContributorRanking } from '../components/analysis/ContributorRanking'
import { HumanReviewNotice } from '../components/analysis/HumanReviewNotice'
import { RelatedIssues } from '../components/analysis/RelatedIssues'
import { useActionableIssueQuery, useRelatedSolvedIssuesQuery } from '../query/hooks'

export function RelatedSolvedIssuesPage() {
  const { issueNumber: issueNumberParam } = useParams()
  const issueNumber = Number(issueNumberParam)
  const hasValidIssueNumber = Number.isFinite(issueNumber) && issueNumber > 0

  const relatedQuery = useRelatedSolvedIssuesQuery(issueNumber)
  const originIssueQuery = useActionableIssueQuery(issueNumber)
  const originIssue = originIssueQuery.data
  const related = relatedQuery.data

  if (!hasValidIssueNumber) {
    return (
      <section className="page">
        <PageHeader eyebrow="Related issues" title="Invalid issue" description="The issue number in the URL is not valid." breadcrumbs={[{ label: 'Actionable Issues', to: '/issues/attention' }, { label: 'Invalid issue' }]} />
        <EmptyState title="Invalid issue number" description="Please return to an issue and open related solved issues from a valid issue." action={<Link className="button-link" to="/issues/attention">Back to Actionable Issues</Link>} />
      </section>
    )
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="Related issues"
        title={`Related solved issues for #${issueNumber}`}
        description="Related solved issues and contributor evidence are shown only when supplied by backend analysis."
        breadcrumbs={[
          { label: 'Actionable Issues', to: '/issues/attention' },
          { label: `Issue #${issueNumber}`, to: `/issues/attention/${issueNumber}` },
          { label: 'Related solved issues' },
        ]}
      />

      <HumanReviewNotice title="Evidence-based recommendations">Related issues and contributor signals are decision-support evidence only. They are not guarantees, ownership claims, or automatic assignment instructions.</HumanReviewNotice>

      <Card title="Origin issue context" description="The issue this related-evidence view was opened from.">
        {originIssueQuery.isLoading ? <Loader label="Loading origin issue context…" /> : null}
        {!originIssueQuery.isLoading && originIssue ? (
          <dl className="dashboard-status-list">
            <div className="dashboard-status-list__item"><dt>Issue</dt><dd>#{originIssue.number} — {originIssue.title}</dd></div>
            <div className="dashboard-status-list__item"><dt>Status</dt><dd>{originIssue.state || 'Not available'}</dd></div>
            <div className="dashboard-status-list__item"><dt>Priority</dt><dd>{originIssue.priority || 'Not available'}</dd></div>
            <div className="dashboard-status-list__item"><dt>Summary</dt><dd>{originIssue.analysis?.summary || 'Not available'}</dd></div>
          </dl>
        ) : null}
        {!originIssueQuery.isLoading && !originIssue ? (
          <p className="ui-muted">Origin issue details are not available from the current data source. Issue number: #{issueNumber}.</p>
        ) : null}
        <div className="issue-detail__link">
          <Link className="breadcrumbs__link" to={`/issues/attention/${issueNumber}`}>Back to issue #{issueNumber}</Link>
        </div>
      </Card>

      {relatedQuery.isLoading ? <Loader label="Loading related solved issues…" /> : null}
      {relatedQuery.isError ? <ErrorState title="Unable to load related solved issues" message={relatedQuery.error instanceof Error ? relatedQuery.error.message : 'Unknown error.'} action={<Button variant="secondary" onClick={() => void relatedQuery.refetch()}>Retry</Button>} /> : null}

      {!relatedQuery.isLoading && !relatedQuery.isError ? (
        <div className="dashboard-grid dashboard-grid--two">
          <RelatedIssues
            items={(related?.relatedIssues ?? []).map((item) => ({
              number: item.number,
              title: item.title,
              url: item.url ?? null,
              summary: item.summary ?? null,
              similarityScore: item.similarityScore ?? null,
            }))}
          />
          <ContributorRanking
            contributors={(related?.contributors ?? []).map((c) => ({
              name: c.user?.name ?? null,
              login: c.user?.login ?? null,
              avatarUrl: c.user?.avatarUrl ?? null,
              score: c.score ?? null,
              evidence: c.evidence ?? null,
            }))}
          />
        </div>
      ) : null}
    </section>
  )
}
