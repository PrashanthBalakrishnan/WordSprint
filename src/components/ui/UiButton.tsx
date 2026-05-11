import type { ButtonHTMLAttributes } from 'react'
import './ui.css'

type UiButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost'
}

export default function UiButton({ variant = 'primary', className = '', type = 'button', ...props }: UiButtonProps) {
  const variantClass = variant === 'ghost' ? 'ws-ui-button--ghost' : ''

  return (
    <button
      type={type}
      className={`ws-ui-button ${variantClass} ${className}`.trim()}
      {...props}
    />
  )
}
