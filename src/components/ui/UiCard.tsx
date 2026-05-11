import { useId } from 'react'
import type { ReactNode } from 'react'
import './ui.css'

type UiCardProps = {
  title?: string
  subtitle?: string
  children?: ReactNode
  className?: string
}

export default function UiCard({ title, subtitle, children, className = '' }: UiCardProps) {
  const titleId = useId()

  return (
    <section className={`ws-ui-card ${className}`.trim()} aria-labelledby={title ? titleId : undefined}>
      {title ? <h2 id={titleId} className="ws-ui-card__title">{title}</h2> : null}
      {subtitle ? <p className="ws-ui-card__subtitle">{subtitle}</p> : null}
      {children}
    </section>
  )
}
