import type { AnchorHTMLAttributes, ReactNode } from 'react'

type ExternalLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  children: ReactNode
}

export function ExternalLink({ href, children, className = '', ...props }: ExternalLinkProps) {
  return (
    <a
      href={href}
      className={['ui-external-link', className].filter(Boolean).join(' ')}
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      <span>{children}</span>
      <span className="ui-external-link__icon" aria-hidden="true">
        ↗
      </span>
      <span className="sr-only">(opens in new tab)</span>
    </a>
  )
}
