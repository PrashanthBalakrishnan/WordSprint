import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'
import './ui.css'

type UiInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  helperText?: string
  error?: string
}

export default function UiInput({
  id,
  label,
  helperText,
  error,
  className = '',
  ...props
}: UiInputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const helperId = `${inputId}-helper`
  const errorId = `${inputId}-error`
  const describedBy = error ? errorId : helperText ? helperId : undefined

  return (
    <div className="ws-ui-field">
      {label ? <label className="ws-ui-label" htmlFor={inputId}>{label}</label> : null}
      <input
        id={inputId}
        className={`ws-ui-input ${className}`.trim()}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error ? <p id={errorId} className="ws-ui-error">{error}</p> : helperText ? <p id={helperId} className="ws-ui-helper">{helperText}</p> : null}
    </div>
  )
}
