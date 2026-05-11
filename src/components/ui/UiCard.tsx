import type { ReactNode } from 'react'
import './ui.css'

type UiCardProps = {
  title?: string
  subtitle?: string
  children?: ReactNode
  className?: string
}

export default function UiCard({ title, subtitle, children, className = '' }: UiCardProps) {
  return (
    <section className={`ws-ui-card ${className}`.trim()}>
      {title ? <h2 className="ws-ui-card__title">{title}</h2> : null}
      {subtitle ? <p className="ws-ui-card__subtitle">{subtitle}</p> : null}
      {children}
    </section>
  )
}
