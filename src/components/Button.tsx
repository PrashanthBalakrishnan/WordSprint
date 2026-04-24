import { useState } from "react"
import type { CSSProperties } from "react"

type ButtonVariant = "primary" | "secondary" | "ghost"
type ButtonSize = "sm" | "md" | "lg"

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const baseStyles: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.5rem",
  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  fontWeight: 600,
  borderRadius: "8px",
  cursor: "pointer",
  transition: "opacity 0.2s ease, transform 0.1s ease, box-shadow 0.2s ease",
  border: "none",
  textDecoration: "none",
  lineHeight: 1,
  whiteSpace: "nowrap",
}

const variantStyles: Record<ButtonVariant, CSSProperties> = {
  primary: {
    background: "linear-gradient(135deg, #c9a35a 0%, #d4aa65 40%, #e8c87a 70%, #c9a35a 100%)",
    color: "#0d1b2a",
    boxShadow: "0 2px 8px rgba(201, 163, 90, 0.35)",
  },
  secondary: {
    background: "#1a2640",
    color: "#e2e8f0",
    border: "1px solid rgba(212, 170, 101, 0.35)",
    boxShadow: "none",
  },
  ghost: {
    background: "transparent",
    color: "#d4aa65",
    border: "1px solid transparent",
    boxShadow: "none",
  },
}

const variantHoverStyles: Record<ButtonVariant, CSSProperties> = {
  primary: { opacity: 0.88, boxShadow: "0 4px 14px rgba(201, 163, 90, 0.5)" },
  secondary: { background: "#1e2e4a", borderColor: "rgba(212, 170, 101, 0.6)" },
  ghost: { background: "rgba(212, 170, 101, 0.08)", borderColor: "rgba(212, 170, 101, 0.4)" },
}

const focusStyles: CSSProperties = {
  outline: "none",
  boxShadow: "0 0 0 3px rgba(212, 170, 101, 0.45)",
}

const sizeStyles: Record<ButtonSize, CSSProperties> = {
  sm: { padding: "0.4rem 0.9rem", fontSize: "0.8rem" },
  md: { padding: "0.6rem 1.4rem", fontSize: "0.925rem" },
  lg: { padding: "0.8rem 1.9rem", fontSize: "1rem" },
}

export default function Button({
  variant = "primary",
  size = "md",
  style,
  disabled,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  children,
  ...rest
}: ButtonProps) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  const composedStyle: CSSProperties = {
    ...baseStyles,
    ...variantStyles[variant],
    ...sizeStyles[size],
    ...(hovered && !disabled ? variantHoverStyles[variant] : {}),
    ...(focused ? focusStyles : {}),
    ...(disabled ? { opacity: 0.45, cursor: "not-allowed", transform: "none" } : {}),
    ...style,
  }

  return (
    <button
      style={composedStyle}
      disabled={disabled}
      onMouseEnter={(e) => { setHovered(true); onMouseEnter?.(e) }}
      onMouseLeave={(e) => { setHovered(false); onMouseLeave?.(e) }}
      onFocus={(e) => { setFocused(true); onFocus?.(e) }}
      onBlur={(e) => { setFocused(false); onBlur?.(e) }}
      {...rest}
    >
      {children}
    </button>
  )
}
