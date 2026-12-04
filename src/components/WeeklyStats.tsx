import { useEffect, useState, type SubmitEvent } from 'react'
import {
  getLocalDate,
  getStoredWordCounts,
  saveWordCount,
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
  const [editingStat, setEditingStat] = useState<WeeklyStat | null>(null)
  const [wordCount, setWordCount] = useState('')
  const [saveError, setSaveError] = useState(false)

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

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const count = Number(wordCount)
    if (!editingStat || !wordCount || !Number.isSafeInteger(count) || count < 0) return

    if (!saveWordCount(count, editingStat.date)) {
      setSaveError(true)
      return
    }

    setEditingStat(null)
  }

  return (
    <section className={styles.container} aria-labelledby="weekly-stats-title">
      <h2 id="weekly-stats-title">weekly writing stats</h2>
      <div className={styles.chart} aria-label="Word counts for the last seven days">
        {weeklyStats.map((stat) => (
          <button
            className={styles.row}
            key={stat.date}
            type="button"
            aria-label={`Edit ${stat.label}, ${stat.date}: ${stat.wordCount} words`}
            onClick={() => {
              setEditingStat(stat)
              setWordCount(String(stat.wordCount))
              setSaveError(false)
            }}
          >
            <span className={styles.label}>{stat.label}</span>
            <span className={styles.track}>
              <span
                className={styles.bar}
                style={{
                  width: `${Math.max(
                    4,
                    (stat.wordCount / maxWordCount) * 100,
                  )}%`,
                }}
              >
                <span>{stat.wordCount}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
      {editingStat && (
        <form className={styles.editor} onSubmit={handleSubmit}>
          <label htmlFor="weekly-word-count">
            Word count for {editingStat.label} ({editingStat.date})
          </label>
          <input
            id="weekly-word-count"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            required
            value={wordCount}
            onChange={(event) => setWordCount(event.target.value)}
            autoFocus
          />
          <div className={styles.actions}>
            <button type="submit">Save</button>
            <button type="button" onClick={() => setEditingStat(null)}>
              Cancel
            </button>
          </div>
          {saveError && <p role="alert">Could not save your word count. Please try again.</p>}
        </form>
      )}
    </section>
  )
}
