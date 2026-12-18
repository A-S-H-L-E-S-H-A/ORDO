import type { SelectHTMLAttributes } from 'react'

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: SelectOption[]
  placeholder?: string
  error?: string
  hint?: string
  containerClassName?: string
}

export function Select({
  label,
  options,
  placeholder,
  error,
  hint,
  containerClassName = '',
  id,
  className = '',
  required,
  ...props
}: SelectProps) {
  const selectId = id ?? props.name ?? `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const descriptionId = hint ? `${selectId}-hint` : undefined
  const errorId = error ? `${selectId}-error` : undefined
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={['ui-field', containerClassName].filter(Boolean).join(' ')}>
      <label className="ui-field__label" htmlFor={selectId}>
        {label}
        {required ? <span className="ui-field__required" aria-hidden="true"> *</span> : null}
      </label>
      <select
        id={selectId}
        className={['ui-select', error ? 'ui-select--error' : '', className].filter(Boolean).join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        required={required}
        {...props}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p id={descriptionId} className="ui-field__hint">{hint}</p> : null}
      {error ? <p id={errorId} className="ui-field__error" role="status">{error}</p> : null}
    </div>
  )
}
