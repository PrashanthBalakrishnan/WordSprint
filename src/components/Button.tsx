import type { ButtonHTMLAttributes, CSSProperties, PropsWithChildren } from "react"

type ButtonVariant = "primary" | "secondary"

type ButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant
    fullWidth?: boolean
  }
>

const baseStyles = {
  border: "none",
  borderRadius: "999px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "inherit",
  fontSize: "1rem",
  fontWeight: 600,
  gap: "0.5rem",
  padding: "0.85rem 1.5rem",
  transition: "transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease",
} satisfies CSSProperties

const variantStyles: Record<ButtonVariant, CSSProperties> = {
  primary: {
    background: "linear-gradient(135deg, #d4aa65 0%, #e8c87a 50%, #c9a35a 100%)",
    boxShadow: "0 12px 24px rgba(201, 163, 90, 0.22)",
    color: "#0d1b2a",
  },
  secondary: {
    background: "rgba(226, 232, 240, 0.08)",
    border: "1px solid rgba(226, 232, 240, 0.18)",
    boxShadow: "0 10px 20px rgba(13, 27, 42, 0.2)",
    color: "#e2e8f0",
  },
}

export default function Button({
  children,
  disabled = false,
  fullWidth = false,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled}
      type={type}
      style={{
        ...baseStyles,
        ...variantStyles[variant],
        opacity: disabled ? 0.55 : 1,
        pointerEvents: disabled ? "none" : "auto",
        width: fullWidth ? "100%" : undefined,
      }}
    >
      {children}
    </button>
  )
}
