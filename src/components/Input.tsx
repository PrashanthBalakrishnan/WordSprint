import { useState } from "react"
import type { CSSProperties, InputHTMLAttributes } from "react"

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Visible label rendered above the field */
  label?: string
  /** Helper text rendered below the field */
  hint?: string
  /** Extra styles applied to the outer wrapper */
  wrapperStyle?: CSSProperties
}

export default function Input({
  label,
  hint,
  id,
  wrapperStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false)

  const wrapperId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined)

  const wrapperStyles: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
    ...wrapperStyle,
  }

  const labelStyles: CSSProperties = {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "#a0aec0",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  }

  const inputStyles: CSSProperties = {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontSize: "1rem",
    color: "#e2e8f0",
    background: "#0d1b2a",
    border: focused
      ? "1px solid rgba(212, 170, 101, 0.75)"
      : "1px solid rgba(212, 170, 101, 0.3)",
    borderRadius: "8px",
    padding: "0.55rem 0.9rem",
    outline: "none",
    width: "100%",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    boxShadow: focused ? "0 0 0 3px rgba(212, 170, 101, 0.2)" : "none",
    ...style,
  }

  const hintStyles: CSSProperties = {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontSize: "0.75rem",
    color: "#718096",
  }

  return (
    <div style={wrapperStyles}>
      {label && <label htmlFor={wrapperId} style={labelStyles}>{label}</label>}
      <input
        id={wrapperId}
        style={inputStyles}
        onFocus={(e) => { setFocused(true); onFocus?.(e) }}
        onBlur={(e) => { setFocused(false); onBlur?.(e) }}
        {...rest}
      />
      {hint && <span style={hintStyles}>{hint}</span>}
    </div>
  )
}
