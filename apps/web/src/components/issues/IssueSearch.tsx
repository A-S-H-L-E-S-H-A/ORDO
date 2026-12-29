import { Input } from '../common/Input'

type IssueSearchProps = {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
}

export function IssueSearch({
  value,
  onChange,
  label = 'Search issues',
  placeholder = 'Search by title or number',
}: IssueSearchProps) {
  return (
    <Input
      label={label}
      name="issue-search"
      type="search"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
