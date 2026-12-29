import type { HTMLAttributes, ReactNode } from 'react'

export type CardProps = HTMLAttributes<HTMLElement> & {
  title?: string
  description?: string
  actions?: ReactNode
  children?: ReactNode
}

export function Card({ title, description, actions, children, className = '', ...props }: CardProps) {
  return (
    <section className={['ui-card', className].filter(Boolean).join(' ')} {...props}>
      {(title || description || actions) ? (
        <div className="ui-card__header">
          <div className="ui-card__heading">
            {title ? <h3 className="ui-card__title">{title}</h3> : null}
            {description ? <p className="ui-card__description">{description}</p> : null}
          </div>
          {actions ? <div className="ui-card__actions">{actions}</div> : null}
        </div>
      ) : null}
      {children ? <div className="ui-card__body">{children}</div> : null}
    </section>
  )
}
