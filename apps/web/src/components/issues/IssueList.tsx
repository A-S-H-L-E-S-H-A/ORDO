import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { Loader } from '../common/Loader'
import { IssueCard, type IssueCardProps } from './IssueCard'

type IssueListProps = {
  items: IssueCardProps[]
  isLoading?: boolean
  error?: string | null
  emptyTitle?: string
  emptyDescription?: string
}

export function IssueList({
  items,
  isLoading = false,
  error = null,
  emptyTitle = 'No issues found',
  emptyDescription = 'Try adjusting filters or check back later.',
}: IssueListProps) {
  if (isLoading) return <Loader label="Loading issues…" />
  if (error) return <ErrorState message={error} />
  if (items.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />

  return (
    <div className="issue-list">
      {items.map((item) => (
        <IssueCard key={item.number} {...item} />
      ))}
    </div>
  )
}
