import { useEffect, useState } from 'react'
import {
  getLocalDate,
  getStoredWordCounts,
  WORD_COUNT_SUBMITTED_EVENT,
} from '../utils/wordCounts'
import styles from './DailyStreak.module.css'

function getStreak() {
  const entries = new Map(
    getStoredWordCounts().map((entry) => [entry.date, entry.wordCount]),
  )
  const date = new Date()
  date.setHours(12, 0, 0, 0)

  const todayCount = entries.get(getLocalDate(date)) ?? 0
  if (todayCount <= 0) date.setDate(date.getDate() - 1)

  let streak = 0

  while ((entries.get(getLocalDate(date)) ?? 0) > 0) {
    streak += 1
    date.setDate(date.getDate() - 1)
  }

  return streak
}

export default function DailyStreak() {
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    const refreshStreak = () => setStreak(getStreak())

    refreshStreak()
    window.addEventListener(WORD_COUNT_SUBMITTED_EVENT, refreshStreak)
    window.addEventListener('storage', refreshStreak)

    return () => {
      window.removeEventListener(WORD_COUNT_SUBMITTED_EVENT, refreshStreak)
      window.removeEventListener('storage', refreshStreak)
    }
  }, [])

  return (
    <section className={styles.container} aria-label="Daily writing streak">
      <svg
        className={styles.star}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 2.7l2.78 5.63 6.22.91-4.5 4.38 1.06 6.19L12 17.1l-5.56 2.71 1.06-6.19L3 9.24l6.22-.91L12 2.7z" />
      </svg>
      <p className={styles.text}>
        <strong>{streak}</strong> day{streak === 1 ? '' : 's'} streak
      </p>
    </section>
  )
}
