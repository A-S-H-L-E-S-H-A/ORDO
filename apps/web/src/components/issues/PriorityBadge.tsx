import { Badge, type BadgeTone } from '../common/Badge'

export type IssuePriority = 'very high' | 'high' | 'medium' | 'low' | 'very low' | 'unknown'

const PRIORITY_TONE: Record<IssuePriority, BadgeTone> = {
  'very high': 'danger',
  high: 'warning',
  medium: 'accent',
  low: 'info',
  'very low': 'neutral',
  unknown: 'neutral',
}

const PRIORITY_LABEL: Record<IssuePriority, string> = {
  'very high': 'Very High',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  'very low': 'Very Low',
  unknown: 'Priority unavailable',
}

export function PriorityBadge({ priority }: { priority?: IssuePriority | null }) {
  const value = priority ?? 'unknown'
  return <Badge tone={PRIORITY_TONE[value]}>{PRIORITY_LABEL[value]}</Badge>
}
