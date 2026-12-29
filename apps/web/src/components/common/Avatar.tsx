type AvatarProps = {
  src?: string | null
  alt: string
  name?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

function getInitials(name?: string | null, alt?: string): string {
  const source = (name || alt || '').trim()
  if (!source) return '?'
  const parts = source.split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : parts[0]?.[1] ?? ''
  return (first + second).toUpperCase() || '?'
}

export function Avatar({ src, alt, name, size = 'md', className = '' }: AvatarProps) {
  const classes = ['ui-avatar', `ui-avatar--${size}`, className].filter(Boolean).join(' ')

  if (src) {
    return <img className={classes} src={src} alt={alt} loading="lazy" />
  }

  return (
    <span className={classes} aria-label={alt} role="img">
      <span aria-hidden="true">{getInitials(name, alt)}</span>
    </span>
  )
}
