import { Card } from '../common/Card'

type MetricCardProps = {
  label: string
  value?: number | string | null
  description?: string
  isLoading?: boolean
  accent?: 'gray' | 'blue' | 'green' | 'red' | 'purple'
}

export function MetricCard({ label, value, description, isLoading = false, accent }: MetricCardProps) {
  const displayValue = value === null || value === undefined || value === '' ? '—' : String(value)

  const accentClass = accent ? `metric-card--${accent}` : ''

  return (
    <Card className={['metric-card', accentClass].filter(Boolean).join(' ')}>
      <p className="metric-card__label">{label}</p>
      {isLoading ? <p className="metric-card__value metric-card__value--loading">Loading…</p> : <p className="metric-card__value">{displayValue}</p>}
      {description ? <p className="metric-card__description">{description}</p> : null}
      {!isLoading && (value === null || value === undefined || value === '') ? (
        <p className="metric-card__note">Not available</p>
      ) : null}
    </Card>
  )
}
