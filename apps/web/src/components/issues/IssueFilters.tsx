import { Button } from '../common/Button'
import { Select, type SelectOption } from '../common/Select'
import { IssueSearch } from './IssueSearch'

export type IssueFiltersValue = {
  search: string
  category: string
  priority: string
  sort: string
}

type IssueFiltersProps = {
  value: IssueFiltersValue
  onChange: (next: IssueFiltersValue) => void
  onClear: () => void
  categoryOptions: SelectOption[]
  priorityOptions?: SelectOption[]
  sortOptions: SelectOption[]
  showPriority?: boolean
  resultCount?: number
}

export function IssueFilters({
  value,
  onChange,
  onClear,
  categoryOptions,
  priorityOptions = [],
  sortOptions,
  showPriority = true,
  resultCount,
}: IssueFiltersProps) {
  return (
    <section className="issue-filters" aria-label="Issue filters">
      <div className="issue-filters__grid">
        <IssueSearch value={value.search} onChange={(search) => onChange({ ...value, search })} />
        <Select
          label="Category"
          name="category"
          value={value.category}
          onChange={(e) => onChange({ ...value, category: e.target.value })}
          options={categoryOptions}
          placeholder="All categories"
        />
        {showPriority ? (
          <Select
            label="Priority"
            name="priority"
            value={value.priority}
            onChange={(e) => onChange({ ...value, priority: e.target.value })}
            options={priorityOptions}
            placeholder="All priorities"
          />
        ) : null}
        <Select
          label="Sort by"
          name="sort"
          value={value.sort}
          onChange={(e) => onChange({ ...value, sort: e.target.value })}
          options={sortOptions}
        />
      </div>
      <div className="issue-filters__footer">
        <p className="issue-filters__count" aria-live="polite">
          {typeof resultCount === 'number' ? `${resultCount} result${resultCount === 1 ? '' : 's'}` : 'Results shown below'}
        </p>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      </div>
    </section>
  )
}
