import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MetricCard } from '../components/dashboard/MetricCard'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { EmptyState } from '../components/common/EmptyState'
import { ErrorState } from '../components/common/ErrorState'
import { ExternalLink } from '../components/common/ExternalLink'
import { Input } from '../components/common/Input'
import { Loader } from '../components/common/Loader'
import { PageHeader } from '../components/layout/PageHeader'
import { IssueCard } from '../components/issues/IssueCard'
import { env } from '../config/env'
import { useActionableIssuesQuery, useClosableIssuesQuery, useRepositoryDashboardQuery } from '../query/hooks'
import type { ActionableIssue, ClosableIssue } from '../types/issues'

function formatDate(value?: string | null): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function syncStatusTone(status?: string | null): 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' {
  switch ((status ?? '').toLowerCase()) {
    case 'ready':
      return 'success'
    case 'syncing':
    case 'queued':
      return 'info'
    case 'failed':
      return 'danger'
    case 'idle':
      return 'neutral'
    default:
      return 'neutral'
  }
}

function toIssueCardProps(issue: ActionableIssue | ClosableIssue, kind: 'actionable' | 'closable') {
  return {
    number: issue.number,
    title: issue.title,
    state: issue.state ?? null,
    priority: issue.priority ?? null,
    categories: issue.categories ?? [],
    authorName: issue.author?.name || issue.author?.login || null,
    updatedAt: issue.updatedAt ?? null,
    url: issue.url ?? null,
    statusLabel:
      kind === 'closable'
        ? issue.analysis?.recommendationStatus || (issue as ClosableIssue).isClosableRecommendation
          ? 'Closure review'
          : null
        : issue.analysis?.recommendationStatus || ((issue as ActionableIssue).needsAttention ? 'Needs attention' : null),
    to: kind === 'actionable' ? `/issues/attention/${issue.number}` : `/issues/closable/${issue.number}`,
  }
}

export function DashboardPage() {
  const [repositoryInput, setRepositoryInput] = useState('')
  const [repoMessage, setRepoMessage] = useState<string | null>(null)

  const dashboardQuery = useRepositoryDashboardQuery()
  const actionableQuery = useActionableIssuesQuery()
  const closableQuery = useClosableIssuesQuery()

  const dashboard = dashboardQuery.data
  const metrics = dashboard?.metrics
  const repository = dashboard?.repository

  const closedIssues =
    typeof metrics?.totalIssues === 'number' && typeof metrics?.openIssues === 'number'
      ? Math.max(0, metrics.totalIssues - metrics.openIssues)
      : null

  const onRepositorySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = repositoryInput.trim()
    if (!value) {
      setRepoMessage('Enter a repository URL or owner/name to continue.')
      return
    }

    if (!env.useMockData) {
      setRepoMessage('Repository submission/selection API contract is not verified. Real repository requests are disabled to avoid invented backend calls.')
      return
    }

    setRepoMessage(`Mock mode: repository selection is simulated. Showing mock data for "${value}". No real backend submission was made.`)
    void dashboardQuery.refetch()
    void actionableQuery.refetch()
    void closableQuery.refetch()
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="ORDO"
        title="Dashboard"
        description="Repository overview and issue intelligence summaries. Data is shown from the configured frontend data source."
      />

      {/* ORDO Logo in Navbar - preserved exactly as-is */}
      <div className="dashboard-logo-section" aria-hidden="true">
        <img 
          src="/logo.svg" 
          alt="ORDO" 
          className="dashboard-logo"
        />
      </div>

      {env.useMockData ? (
        <div className="dashboard-notice" role="status" aria-live="polite">
          <strong>Mock data mode:</strong> displaying typed mock fixtures because backend API contracts are not verified.
        </div>
      ) : null}

      {/* Repository URL Input Section - horizontal layout below navbar */}
      <div className="dashboard-repo-input-section">
        <div className="dashboard-repo-input-wrapper">
          <form className="dashboard-repo-form" onSubmit={onRepositorySubmit}>
            <Input
              label="Repository URL or owner/name"
              name="repository"
              value={repositoryInput}
              onChange={(e) => setRepositoryInput(e.target.value)}
              placeholder="Enter Repository URL (https://github.com/owner/repository)"
              hint={env.useMockData ? 'Mock mode: submission is simulated locally.' : 'Real submission is disabled until backend contract is verified.'}
            />
            <div className="dashboard-repo-form__actions">
              <Button type="submit" className="dashboard-repo-fetch-btn">
                Load repository
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setRepositoryInput(''); setRepoMessage(null) }}>
                Clear
              </Button>
            </div>
          </form>
          {repoMessage ? <p className="ui-muted dashboard-inline-message">{repoMessage}</p> : null}
        </div>
      </div>

      {/* Repository Status Section - separate card below input */}
      <Card title="Repository Status" description="Current repository and synchronization information.">
        {dashboardQuery.isLoading ? <Loader label="Loading repository status…" /> : null}
        {dashboardQuery.isError ? (
          <ErrorState
            title="Unable to load repository status"
            message={dashboardQuery.error instanceof Error ? dashboardQuery.error.message : 'Unknown error.'}
            action={<Button variant="secondary" onClick={() => void dashboardQuery.refetch()}>Retry</Button>}
          />
        ) : null}
        {!dashboardQuery.isLoading && !dashboardQuery.isError ? (
          <dl className="dashboard-status-list">
            <div className="dashboard-status-list__item">
              <dt>Repository</dt>
              <dd>
                {repository?.fullName || (repository?.owner && repository?.name ? `${repository.owner}/${repository.name}` : 'Not available')}
                {repository?.url ? (
                  <>
                    {' '}
                    <ExternalLink href={repository.url}>Open repository</ExternalLink>
                  </>
                ) : null}
              </dd>
            </div>
            <div className="dashboard-status-list__item">
              <dt>Repository status</dt>
              <dd>{repository ? (repository.syncStatus === 'failed' ? 'Error' : 'Loaded') : 'Not available'}</dd>
            </div>
            <div className="dashboard-status-list__item">
              <dt>Ingestion/sync status</dt>
              <dd>
                <Badge tone={syncStatusTone(repository?.syncStatus)}>{repository?.syncStatus || 'Not available'}</Badge>
              </dd>
            </div>
            <div className="dashboard-status-list__item">
              <dt>Last synchronized</dt>
              <dd>{formatDate(repository?.lastSyncedAt)}</dd>
            </div>
            <div className="dashboard-status-list__item">
              <dt>Dashboard updated</dt>
              <dd>{formatDate(dashboard?.lastUpdatedAt)}</dd>
            </div>
            <div className="dashboard-status-list__item">
              <dt>Status message</dt>
              <dd>{dashboard?.statusMessage || 'No status message available.'}</dd>
            </div>
          </dl>
        ) : null}
      </Card>

      {/* Dashboard Metrics Section - five KPI cards */}
      <section className="dashboard-section" aria-labelledby="dashboard-metrics-heading">
        <div className="dashboard-section__header">
          <div>
            <p className="page-header__eyebrow">Overview</p>
            <h2 id="dashboard-metrics-heading" className="dashboard-section__title">Dashboard Metrics</h2>
            <p className="dashboard-section__description">Key issue counts from the configured data source. Missing values are shown as not available.</p>
          </div>
        </div>

        {dashboardQuery.isError ? (
          <ErrorState
            title="Unable to load metrics"
            message={dashboardQuery.error instanceof Error ? dashboardQuery.error.message : 'Unknown error.'}
            action={<Button variant="secondary" onClick={() => void dashboardQuery.refetch()}>Retry</Button>}
          />
        ) : (
          <div className="dashboard-metrics-grid">
            <MetricCard label="Total Issues" value={metrics?.totalIssues} isLoading={dashboardQuery.isLoading} />
            <MetricCard label="Open Issues" value={metrics?.openIssues} isLoading={dashboardQuery.isLoading} />
            <MetricCard label="Closed Issues" value={closedIssues} isLoading={dashboardQuery.isLoading} />
            <MetricCard label="Issues Needing Attention" value={metrics?.needsAttentionIssues ?? metrics?.actionableIssues} isLoading={dashboardQuery.isLoading} />
            <MetricCard label="Issues Recommended for Closure Review" value={metrics?.closableIssues} isLoading={dashboardQuery.isLoading} />
          </div>
        )}
      </section>

      {/* Actionable Issues Section */}
      <section className="dashboard-section" aria-labelledby="actionable-preview-heading">
        <div className="dashboard-section__header">
          <div>
            <p className="page-header__eyebrow">Needs attention</p>
            <h2 id="actionable-preview-heading" className="dashboard-section__title">Actionable Issues</h2>
            <p className="dashboard-section__description">Issues that may need maintainer attention.</p>
          </div>
          <Link className="button-link button-link--secondary" to="/issues/attention">View all</Link>
        </div>

        {actionableQuery.isLoading ? <Loader label="Loading actionable issues…" /> : null}
        {actionableQuery.isError ? (
          <ErrorState
            title="Unable to load actionable issues"
            message={actionableQuery.error instanceof Error ? actionableQuery.error.message : 'Unknown error.'}
            action={<Button variant="secondary" onClick={() => void actionableQuery.refetch()}>Retry</Button>}
          />
        ) : null}
        {!actionableQuery.isLoading && !actionableQuery.isError && (actionableQuery.data?.length ?? 0) === 0 ? (
          <EmptyState title="No actionable issues" description="There are no issues needing attention right now." />
        ) : null}
        {!actionableQuery.isLoading && !actionableQuery.isError && (actionableQuery.data?.length ?? 0) > 0 ? (
          <div className="issue-list">
            {(actionableQuery.data ?? []).slice(0, 3).map((issue) => (
              <IssueCard key={issue.number} {...toIssueCardProps(issue, 'actionable')} />
            ))}
          </div>
        ) : null}
      </section>

      {/* Closure Review Section */}
      <section className="dashboard-section" aria-labelledby="closable-preview-heading">
        <div className="dashboard-section__header">
          <div>
            <p className="page-header__eyebrow">Review recommended</p>
            <h2 id="closable-preview-heading" className="dashboard-section__title">Closure Review</h2>
            <p className="dashboard-section__description">Issues recommended for closure review. Human review is required; ORDO does not close issues automatically.</p>
          </div>
          <Link className="button-link button-link--secondary" to="/issues/closable">View all</Link>
        </div>

        {closableQuery.isLoading ? <Loader label="Loading closable issues…" /> : null}
        {closableQuery.isError ? (
          <ErrorState
            title="Unable to load closable issues"
            message={closableQuery.error instanceof Error ? closableQuery.error.message : 'Unknown error.'}
            action={<Button variant="secondary" onClick={() => void closableQuery.refetch()}>Retry</Button>}
          />
        ) : null}
        {!closableQuery.isLoading && !closableQuery.isError && (closableQuery.data?.length ?? 0) === 0 ? (
          <EmptyState title="No closable issues" description="There are no closure recommendations right now." />
        ) : null}
        {!closableQuery.isLoading && !closableQuery.isError && (closableQuery.data?.length ?? 0) > 0 ? (
          <div className="issue-list">
            {(closableQuery.data ?? []).slice(0, 3).map((issue) => (
              <IssueCard key={issue.number} {...toIssueCardProps(issue, 'closable')} />
            ))}
          </div>
        ) : null}
      </section>
    </section>
  )
}
