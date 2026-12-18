import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/common/EmptyState'
import { ErrorState } from '../components/common/ErrorState'
import { Loader } from '../components/common/Loader'
import { Pagination } from '../components/common/Pagination'
import { IssueFilters, type IssueFiltersValue } from '../components/issues/IssueFilters'
import { IssueList } from '../components/issues/IssueList'
import type { IssueCardProps } from '../components/issues/IssueCard'
import { useActionableIssuesQuery } from '../query/hooks'
import type { ActionableIssue } from '../types/issues'
import { Button } from '../components/common/Button'

const DEFAULT_FILTERS: IssueFiltersValue = {
  search: '',
  category: '',
  priority: '',
  sort: 'updated-desc',
}

const PAGE_SIZE = 5

function normalize(value?: string | null): string {
  return (value ?? '').toLowerCase().trim()
}

function issueCategories(issue: ActionableIssue): string[] {
  const categories = issue.categories && issue.categories.length > 0
    ? issue.categories
    : (issue.labels ?? []).map((l) => l.name)
  return Array.from(new Set(categories.filter(Boolean)))
}

function matchesSearch(issue: ActionableIssue, search: string): boolean {
  if (!search) return true
  const haystack = [issue.number.toString(), issue.title, issue.author?.name, issue.author?.login, ...issueCategories(issue)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return haystack.includes(search.toLowerCase())
}

function sortIssues(items: ActionableIssue[], sort: string): ActionableIssue[] {
  const copy = [...items]
  const priorityRank: Record<string, number> = { 'very high': 5, high: 4, medium: 3, low: 2, 'very low': 1, unknown: 0 }
  const byDate = (value?: string | null) => {
    const time = value ? new Date(value).getTime() : NaN
    return Number.isNaN(time) ? 0 : time
  }

  copy.sort((a, b) => {
    switch (sort) {
      case 'updated-asc':
        return byDate(a.updatedAt) - byDate(b.updatedAt)
      case 'created-desc':
        return byDate(b.createdAt) - byDate(a.createdAt)
      case 'created-asc':
        return byDate(a.createdAt) - byDate(b.createdAt)
      case 'priority-desc':
        return (priorityRank[normalize(b.priority)] ?? 0) - (priorityRank[normalize(a.priority)] ?? 0) || byDate(b.updatedAt) - byDate(a.updatedAt)
      case 'updated-desc':
      default:
        return byDate(b.updatedAt) - byDate(a.updatedAt)
    }
  })
  return copy
}

function toCard(issue: ActionableIssue): IssueCardProps {
  return {
    number: issue.number,
    title: issue.title,
    summary: issue.analysis?.summary ?? null,
    state: issue.state ?? null,
    priority: issue.priority ?? null,
    categories: issueCategories(issue),
    authorName: issue.author?.name || issue.author?.login || null,
    updatedAt: issue.updatedAt ?? null,
    url: issue.url ?? null,
    statusLabel: issue.analysis?.recommendationStatus || (issue.needsAttention ? 'Needs attention' : null),
    to: `/issues/attention/${issue.number}`,
  }
}

export function ActionableIssuesPage() {
  const { data, isLoading, isError, error, refetch } = useActionableIssuesQuery()
  const [filters, setFilters] = useState<IssueFiltersValue>(DEFAULT_FILTERS)
  const [page, setPage] = useState(1)

  const issues = data ?? []

  const categoryOptions = useMemo(() => {
    const values = new Set<string>()
    issues.forEach((issue) => issueCategories(issue).forEach((c) => values.add(c)))
    return Array.from(values).sort((a, b) => a.localeCompare(b)).map((value) => ({ value, label: value }))
  }, [issues])

  const priorityOptions = useMemo(() => {
    const values = new Set<string>()
    issues.forEach((issue) => { if (issue.priority) values.add(issue.priority) })
    const order = ['very high', 'high', 'medium', 'low', 'very low', 'unknown']
    return Array.from(values)
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map((value) => ({ value, label: value.replace(/\b\w/g, (m) => m.toUpperCase()) }))
  }, [issues])

  const filtered = useMemo(() => {
    const result = issues.filter((issue) => {
      if (!matchesSearch(issue, filters.search)) return false
      if (filters.category && !issueCategories(issue).includes(filters.category)) return false
      if (filters.priority && normalize(issue.priority) !== normalize(filters.priority)) return false
      return true
    })
    return sortIssues(result, filters.sort)
  }, [issues, filters])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const onFiltersChange = (next: IssueFiltersValue) => {
    setFilters(next)
    setPage(1)
  }

  const onClear = () => {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="Issues"
        title="Actionable Issues"
        description="Issues that may need maintainer attention, based on available issue data and backend-provided analysis."
      />

      <IssueFilters
        value={filters}
        onChange={onFiltersChange}
        onClear={onClear}
        categoryOptions={categoryOptions}
        priorityOptions={priorityOptions}
        sortOptions={[
          { value: 'updated-desc', label: 'Recently updated' },
          { value: 'updated-asc', label: 'Least recently updated' },
          { value: 'created-desc', label: 'Newest created' },
          { value: 'created-asc', label: 'Oldest created' },
          { value: 'priority-desc', label: 'Priority (high to low)' },
        ]}
        resultCount={filtered.length}
      />

      {isLoading ? <Loader label="Loading actionable issues…" /> : null}
      {isError ? (
        <ErrorState
          title="Unable to load actionable issues"
          message={error instanceof Error ? error.message : 'Unknown error.'}
          action={<Button variant="secondary" onClick={() => void refetch()}>Retry</Button>}
        />
      ) : null}

      {!isLoading && !isError && issues.length === 0 ? (
        <EmptyState title="No actionable issues" description="There are no issues needing attention right now." />
      ) : null}

      {!isLoading && !isError && issues.length > 0 && filtered.length === 0 ? (
        <EmptyState
          title="No matching issues"
          description="No issues match the current search or filters."
          action={<Button variant="secondary" onClick={onClear}>Clear filters</Button>}
        />
      ) : null}

      {!isLoading && !isError && filtered.length > 0 ? (
        <>
          <IssueList items={paged.map(toCard)} />
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
        </>
      ) : null}
    </section>
  )
}
