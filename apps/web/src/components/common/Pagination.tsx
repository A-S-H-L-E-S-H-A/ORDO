import { Button } from './Button'

type PaginationProps = {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

export function Pagination({ currentPage, totalPages, onPageChange, className = '' }: PaginationProps) {
  if (totalPages <= 1) return null

  const canPrev = currentPage > 1
  const canNext = currentPage < totalPages

  return (
    <nav className={['ui-pagination', className].filter(Boolean).join(' ')} aria-label="Pagination">
      <Button variant="secondary" size="sm" onClick={() => onPageChange(currentPage - 1)} disabled={!canPrev}>
        Previous
      </Button>
      <p className="ui-pagination__status" aria-live="polite">
        Page <span className="ui-pagination__value">{currentPage}</span> of{' '}
        <span className="ui-pagination__value">{totalPages}</span>
      </p>
      <Button variant="secondary" size="sm" onClick={() => onPageChange(currentPage + 1)} disabled={!canNext}>
        Next
      </Button>
    </nav>
  )
}
