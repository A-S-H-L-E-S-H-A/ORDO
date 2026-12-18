import type { InputHTMLAttributes, ReactNode } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: string
  containerClassName?: string
  rightSlot?: ReactNode
}

export function Input({
  label,
  error,
  hint,
  containerClassName = '',
  rightSlot,
  id,
  className = '',
  required,
  ...props
}: InputProps) {
  const inputId = id ?? props.name ?? `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const descriptionId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={['ui-field', containerClassName].filter(Boolean).join(' ')}>
      <label className="ui-field__label" htmlFor={inputId}>
        {label}
        {required ? <span className="ui-field__required" aria-hidden="true"> *</span> : null}
      </label>
      <div className="ui-input-wrap">
        <input
          id={inputId}
          className={['ui-input', error ? 'ui-input--error' : '', className].filter(Boolean).join(' ')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        />
        {rightSlot ? <div className="ui-input-wrap__slot">{rightSlot}</div> : null}
      </div>
      {hint ? <p id={descriptionId} className="ui-field__hint">{hint}</p> : null}
      {error ? <p id={errorId} className="ui-field__error" role="status">{error}</p> : null}
    </div>
  )
}
