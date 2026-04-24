import type { CSSProperties, ReactNode } from "react"

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

interface CardProps {
  children: ReactNode
  /** Optional heading shown above the card body */
  heading?: string
  /** Semantic heading level for the card heading (default: 2) */
  headingLevel?: HeadingLevel
  /** Extra styles applied to the card wrapper */
  style?: CSSProperties
}

export default function Card({ children, heading, headingLevel = 2, style }: CardProps) {
  const cardStyles: CSSProperties = {
    background: "linear-gradient(160deg, #112033 0%, #1a2640 100%)",
    border: "1px solid rgba(212, 170, 101, 0.18)",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow: "0 4px 24px rgba(0, 0, 0, 0.35)",
    ...style,
  }

  const headingStyles: CSSProperties = {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: "1.15rem",
    fontWeight: 700,
    color: "#d4aa65",
    marginBottom: "1rem",
    letterSpacing: "0.01em",
  }

  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"

  return (
    <div style={cardStyles}>
      {heading && <Heading style={headingStyles}>{heading}</Heading>}
      {children}
    </div>
  )
}
