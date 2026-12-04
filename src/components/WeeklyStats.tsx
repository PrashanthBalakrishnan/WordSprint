import { useEffect, useState } from 'react'
import {
  getLocalDate,
  getStoredWordCounts,
  type DailyWordCount,
  WORD_COUNT_SUBMITTED_EVENT,
} from '../utils/wordCounts'
import styles from './WeeklyStats.module.css'

interface WeeklyStat extends DailyWordCount {
  label: string
}

function getWeeklyStats(): WeeklyStat[] {
  const storedWordCounts = getStoredWordCounts()
  const today = new Date()

  today.setHours(12, 0, 0, 0)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - index)

    const dateKey = getLocalDate(date)
    const storedEntry = storedWordCounts.find(
      (entry) => entry.date === dateKey,
    )

    return {
      date: dateKey,
      label:
        index === 0
          ? 'Today'
          : date.toLocaleDateString(undefined, { weekday: 'long' }),
      wordCount: storedEntry?.wordCount ?? 0,
    }
  })
}

export default function WeeklyStats() {
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStat[]>([])

  useEffect(() => {
    const refreshStats = () => setWeeklyStats(getWeeklyStats())

    refreshStats()
    window.addEventListener(WORD_COUNT_SUBMITTED_EVENT, refreshStats)
    window.addEventListener('storage', refreshStats)

    return () => {
      window.removeEventListener(WORD_COUNT_SUBMITTED_EVENT, refreshStats)
      window.removeEventListener('storage', refreshStats)
    }
  }, [])

  const maxWordCount = Math.max(
    1,
    ...weeklyStats.map((stat) => stat.wordCount),
  )

  return (
    <section className={styles.container} aria-labelledby="weekly-stats-title">
      <h2 id="weekly-stats-title">weekly writing stats</h2>
      <div className={styles.chart} aria-label="Word counts for the last seven days">
        {weeklyStats.map((stat) => (
          <div className={styles.row} key={stat.date}>
            <span className={styles.label}>{stat.label}</span>
            <div className={styles.track}>
              <div
                className={styles.bar}
                style={{
                  width: `${Math.max(
                    4,
                    (stat.wordCount / maxWordCount) * 100,
                  )}%`,
                }}
              >
                <span>{stat.wordCount}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
