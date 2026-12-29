import type { ReactNode } from 'react'

type HumanReviewNoticeProps = {
  title?: string
  children?: ReactNode
  className?: string
}

export function HumanReviewNotice({
  title = 'Human review required',
  children = 'ORDO provides decision-support signals only. Review the evidence before taking action. No issue is closed automatically.',
  className = '',
}: HumanReviewNoticeProps) {
  return (
    <aside className={['human-review-notice', className].filter(Boolean).join(' ')} role="note" aria-label={title}>
      <p className="human-review-notice__title">{title}</p>
      <div className="human-review-notice__body">{children}</div>
    </aside>
  )
}
