type LoaderProps = {
  label?: string
  size?: 'sm' | 'md'
  className?: string
}

export function Loader({ label = 'Loading…', size = 'md', className = '' }: LoaderProps) {
  return (
    <div className={['ui-loader', `ui-loader--${size}`, className].filter(Boolean).join(' ')} role="status" aria-live="polite">
      <span className="ui-loader__spinner" aria-hidden="true" />
      <span className="ui-loader__label">{label}</span>
    </div>
  )
}
