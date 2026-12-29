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
import { CompactIssueList, CompactIssueRow } from '../components/issues/CompactIssueRow'
import { env } from '../config/env'
import { useActionableIssuesQuery, useClosableIssuesQuery, useRepositoryDashboardQuery } from '../query/hooks'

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
    case 'pending':
      return 'warning'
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
    <section className="page dashboard-page">
      <div className="dashboard-hero">
        <div className="dashboard-hero__content">
          <p className="page-header__eyebrow">ORDO</p>
          <h1 className="page-header__title">Dashboard</h1>
          <p className="page-header__description dashboard-hero__description">
            Repository overview and issue intelligence summaries. Data is shown from the configured frontend data source.
          </p>

          {env.useMockData ? (
            <div className="dashboard-notice" role="status" aria-live="polite">
              <strong>Mock data mode:</strong> displaying typed mock fixtures because backend API contracts are not verified.
            </div>
          ) : null}

          <form className="dashboard-repo-form dashboard-hero__form" onSubmit={onRepositorySubmit}>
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
                Load Repository
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setRepositoryInput(''); setRepoMessage(null) }}>
                Clear
              </Button>
            </div>
          </form>
          {repoMessage ? <p className="ui-muted dashboard-inline-message">{repoMessage}</p> : null}
        </div>

        <div className="dashboard-hero__visual">
          <div className="dashboard-hero__visual-card" aria-hidden="true">
            <div className="dashboard-hero__visual-glow" />
            <div className="dashboard-hero__visual-grid">
              <img src="/logo.svg" alt="" className="dashboard-hero__illustration" />
              <div className="dashboard-hero__visual-copy">
                <p className="dashboard-hero__visual-eyebrow">Issue intelligence</p>
                <p className="dashboard-hero__visual-title">Organize. Prioritize. Resolve.</p>
                <p className="dashboard-hero__visual-text">Track repository health, triage attention, and review closure recommendations in one view.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="dashboard-section dashboard-metrics-section" aria-labelledby="dashboard-metrics-heading">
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
            <MetricCard label="Total Issues" value={metrics?.totalIssues} isLoading={dashboardQuery.isLoading} accent="gray" />
            <MetricCard label="Open Issues" value={metrics?.openIssues} isLoading={dashboardQuery.isLoading} accent="blue" />
            <MetricCard label="Closed Issues" value={closedIssues} isLoading={dashboardQuery.isLoading} accent="green" />
            <MetricCard label="Issues Needing Attention" value={metrics?.needsAttentionIssues ?? metrics?.actionableIssues} isLoading={dashboardQuery.isLoading} accent="red" />
            <MetricCard label="Issues Recommended for Closure Review" value={metrics?.closableIssues} isLoading={dashboardQuery.isLoading} accent="purple" />
          </div>
        )}
      </section>

      <div className="dashboard-main-grid">
        <Card title="Repository Status" description="Current repository and synchronization information." className="dashboard-panel dashboard-panel--status">
          {dashboardQuery.isLoading ? <Loader label="Loading repository status…" /> : null}
          {dashboardQuery.isError ? (
            <ErrorState
              title="Unable to load repository status"
              message={dashboardQuery.error instanceof Error ? dashboardQuery.error.message : 'Unknown error.'}
              action={<Button variant="secondary" onClick={() => void dashboardQuery.refetch()}>Retry</Button>}
            />
          ) : null}
          {!dashboardQuery.isLoading && !dashboardQuery.isError ? (
            <dl className="repo-status-list" aria-label="Repository status details">
              <div className="repo-status-list__row repo-status-list__row--repo">
                <div className="repo-status-list__main">
                  <dt className="repo-status-list__label">Repository</dt>
                  <dd className="repo-status-list__value repo-status-list__value--repo">
                    <span className="repo-status-list__repo-name">
                      {repository?.fullName || (repository?.owner && repository?.name ? `${repository.owner}/${repository.name}` : 'Not available')}
                    </span>
                    {repository?.url ? (
                      <ExternalLink href={repository.url} className="repo-status-list__link">Open repository</ExternalLink>
                    ) : null}
                  </dd>
                </div>
                <div className="repo-status-list__aside">
                  <dt className="repo-status-list__label repo-status-list__label--right">Repository Status</dt>
                  <dd className="repo-status-list__value repo-status-list__value--right">
                    <Badge tone={!repository ? 'neutral' : repository.syncStatus === 'failed' ? 'danger' : 'success'}>
                      {repository ? (repository.syncStatus === 'failed' ? 'Error' : 'Loaded') : 'Not available'}
                    </Badge>
                  </dd>
                </div>
              </div>

              <div className="repo-status-list__row repo-status-list__row--split">
                <div className="repo-status-list__cell">
                  <dt className="repo-status-list__label">Sync Status</dt>
                  <dd className="repo-status-list__value">
                    <Badge tone={syncStatusTone(repository?.syncStatus)}>{repository?.syncStatus || 'Not available'}</Badge>
                  </dd>
                </div>
                <div className="repo-status-list__cell">
                  <dt className="repo-status-list__label">Last Synchronized</dt>
                  <dd className="repo-status-list__value">{formatDate(repository?.lastSyncedAt)}</dd>
                </div>
              </div>

              <div className="repo-status-list__row">
                <div className="repo-status-list__cell">
                  <dt className="repo-status-list__label">Dashboard Updated</dt>
                  <dd className="repo-status-list__value">{formatDate(dashboard?.lastUpdatedAt)}</dd>
                </div>
              </div>

              <div className="repo-status-list__row repo-status-list__row--message">
                <dt className="repo-status-list__label">Status Message</dt>
                <dd className="repo-status-list__value repo-status-list__message">
                  {dashboard?.statusMessage || 'No status message available.'}
                </dd>
              </div>
            </dl>
          ) : null}
        </Card>

        <section className="dashboard-section dashboard-panel" aria-labelledby="actionable-preview-heading">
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
            <CompactIssueList ariaLabel="Actionable issues">
              {(actionableQuery.data ?? []).slice(0, 3).map((issue) => (
                <CompactIssueRow
                  key={issue.number}
                  number={issue.number}
                  title={issue.title}
                  priority={issue.priority}
                  to={`/issues/attention/${issue.number}`}
                />
              ))}
            </CompactIssueList>
          ) : null}
        </section>

        <section className="dashboard-section dashboard-panel" aria-labelledby="closable-preview-heading">
          <div className="dashboard-section__header dashboard-section__header--title-row">
            <p className="page-header__eyebrow">Review recommended</p>
            <div className="dashboard-section__title-row">
              <h2 id="closable-preview-heading" className="dashboard-section__title">Closure Review</h2>
              <Link className="button-link button-link--secondary dashboard-section__view-all" to="/issues/closable">View all</Link>
            </div>
            <p className="dashboard-section__description">Issues recommended for closure review. Human review is required; ORDO does not close issues automatically.</p>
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
            <CompactIssueList ariaLabel="Closure review issues">
              {(closableQuery.data ?? []).slice(0, 3).map((issue) => (
                <CompactIssueRow
                  key={issue.number}
                  number={issue.number}
                  title={issue.title}
                  priority={issue.priority}
                  to={`/issues/closable/${issue.number}`}
                />
              ))}
            </CompactIssueList>
          ) : null}
        </section>
      </div>
    </section>
  )
}
