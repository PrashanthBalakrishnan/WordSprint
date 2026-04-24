import type { CSSProperties } from "react"

interface ProgressBarProps {
  /** Current value (words written) */
  value: number
  /** Maximum value (word goal) */
  max: number
  /** Optional accessible label */
  label?: string
  /** Height of the bar in pixels (default 10) */
  height?: number
  /** Extra styles applied to the outer wrapper */
  style?: CSSProperties
}

export default function ProgressBar({
  value,
  max,
  label,
  height = 10,
  style,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0

  const trackStyles: CSSProperties = {
    width: "100%",
    height: `${height}px`,
    borderRadius: `${height}px`,
    background: "#1a2640",
    border: "1px solid rgba(212, 170, 101, 0.2)",
    overflow: "hidden",
    ...style,
  }

  const fillStyles: CSSProperties = {
    height: "100%",
    width: `${pct}%`,
    borderRadius: `${height}px`,
    background: "linear-gradient(90deg, #c9a35a 0%, #d4aa65 40%, #e8c87a 100%)",
    transition: "width 0.4s ease",
  }

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label ?? "Progress"}
      style={trackStyles}
    >
      <div style={fillStyles} />
    </div>
  )
}
