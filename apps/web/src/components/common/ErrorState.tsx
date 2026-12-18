import type { ReactNode } from 'react'

type ErrorStateProps = {
  title?: string
  message: string
  action?: ReactNode
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  action,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={['ui-state ui-state--error', className].filter(Boolean).join(' ')} role="alert">
      <h3 className="ui-state__title">{title}</h3>
      <p className="ui-state__description">{message}</p>
      {action ? <div className="ui-state__action">{action}</div> : null}
    </div>
  )
}
