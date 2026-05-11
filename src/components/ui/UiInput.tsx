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

  return (
    <div className="ws-ui-field">
      {label ? <label className="ws-ui-label" htmlFor={inputId}>{label}</label> : null}
      <input id={inputId} className={`ws-ui-input ${className}`.trim()} {...props} />
      {error ? <p className="ws-ui-error">{error}</p> : helperText ? <p className="ws-ui-helper">{helperText}</p> : null}
    </div>
  )
}
