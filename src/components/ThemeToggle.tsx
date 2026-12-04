import { useEffect, useState } from 'react'
import styles from './ThemeToggle.module.css'

type Theme = 'dark' | 'light'

function getInitialTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    document.documentElement.dataset.theme = nextTheme
    localStorage.setItem('wordsprint-theme', nextTheme)
  }

  const isLight = theme === 'light'

  return (
    <button
      className={styles.toggle}
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      title={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      onClick={toggleTheme}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb}>{isLight ? '☀' : '☾'}</span>
      </span>
    </button>
  )
}
