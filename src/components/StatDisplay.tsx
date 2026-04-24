import type { CSSProperties } from "react"

interface StatDisplayProps {
  /** Short label describing the statistic */
  label: string
  /** Primary value to show prominently */
  value: string | number
  /** Optional unit appended after the value (e.g. "wpm", "min") */
  unit?: string
  /** Extra styles applied to the wrapper */
  style?: CSSProperties
}

export default function StatDisplay({ label, value, unit, style }: StatDisplayProps) {
  const wrapperStyles: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.25rem",
    ...style,
  }

  const labelStyles: CSSProperties = {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontSize: "0.7rem",
    fontWeight: 600,
    color: "#718096",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  }

  const valueWrapperStyles: CSSProperties = {
    display: "flex",
    alignItems: "baseline",
    gap: "0.25rem",
  }

  const valueStyles: CSSProperties = {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: "2rem",
    fontWeight: 700,
    lineHeight: 1,
    background: "linear-gradient(135deg, #d4aa65 0%, #e8c87a 50%, #c9a35a 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  }

  const unitStyles: CSSProperties = {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontSize: "0.85rem",
    fontWeight: 500,
    color: "#a0aec0",
    paddingBottom: "0.2rem",
  }

  return (
    <div style={wrapperStyles}>
      <span style={labelStyles}>{label}</span>
      <div style={valueWrapperStyles}>
        <span style={valueStyles}>{value}</span>
        {unit && <span style={unitStyles}>{unit}</span>}
      </div>
    </div>
  )
}
