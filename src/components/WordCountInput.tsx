import { useEffect, useState, type FormEvent } from 'react'
import WeeklyStats from './WeeklyStats'
import {
  addDays,
  dateFromKey,
  dateToKey,
  loadWordCounts,
  saveWordCount,
  startOfWeek,
  WORD_COUNT_SUBMITTED_EVENT,
  WORD_COUNTS_STORAGE_KEY,
  type WordCounts,
} from '../utils/wordCounts'
import '../styles/WordCountInput.css'

export default function WordCountInput() {
  const today = new Date()
  const todayKey = dateToKey(today)
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [wordCount, setWordCount] = useState('')
  const [counts, setCounts] = useState<WordCounts>({})
  const [week, setWeek] = useState(() => startOfWeek(today))
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    const refresh = () => {
      try {
        setCounts(loadWordCounts())
        setIsError(false)
      } catch (error) {
        setIsError(true)
        setMessage(error instanceof Error ? error.message : 'Could not load saved word counts.')
      }
    }

    refresh()
    const onSubmitted = () => refresh()
    const onStorage = (event: StorageEvent) => {
      if (event.key === WORD_COUNTS_STORAGE_KEY) refresh()
    }

    window.addEventListener(WORD_COUNT_SUBMITTED_EVENT, onSubmitted)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(WORD_COUNT_SUBMITTED_EVENT, onSubmitted)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    const existing = counts[selectedDate]
    setWordCount(existing === undefined ? '' : String(existing))
  }, [selectedDate, counts])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedCount = Number(wordCount)

    if (!selectedDate || !Number.isInteger(parsedCount) || parsedCount < 0) {
      setIsError(true)
      setMessage('Enter a whole number of words, zero or greater.')
      return
    }

    try {
      saveWordCount(selectedDate, parsedCount)
      setWeek(startOfWeek(dateFromKey(selectedDate)))
      setIsError(false)
      setMessage(`${parsedCount.toLocaleString()} words saved for ${dateFromKey(selectedDate).toLocaleDateString('en', { month: 'long', day: 'numeric' })}.`)
    } catch (error) {
      setIsError(true)
      setMessage(error instanceof Error ? error.message : 'Could not save your word count.')
    }
  }

  const selectDate = (date: string) => {
    setSelectedDate(date)
    setMessage('')
  }

  const chooseWeek = (amount: number) => {
    setWeek((current) => startOfWeek(addDays(current, amount * 7)))
    setMessage('')
  }

  return (
    <div className="tracker-shell">
      <section className="entry-panel" aria-labelledby="entry-heading">
        <div className="entry-copy">
          <p className="eyebrow">Daily progress</p>
          <h2 id="entry-heading">Log today&apos;s words</h2>
          <p>Keep a simple daily record and watch your week take shape.</p>
        </div>

        <form className="word-form" onSubmit={handleSubmit}>
          <label>
            <span>Date</span>
            <input
              max={todayKey}
              onChange={(event) => selectDate(event.target.value)}
              type="date"
              value={selectedDate}
            />
          </label>
          <label className="count-field">
            <span>Total words for the day</span>
            <input
              inputMode="numeric"
              min="0"
              onChange={(event) => setWordCount(event.target.value)}
              placeholder="e.g. 1,250"
              required
              step="1"
              type="number"
              value={wordCount}
            />
          </label>
          <button className="save-button" type="submit">
            {counts[selectedDate] === undefined ? 'Save progress' : 'Update progress'}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className={`form-message${isError ? ' is-error' : ''}`} role="status">
          {message || 'Saved privately in this browser.'}
        </p>
      </section>

      <div className="week-navigation" aria-label="Week navigation">
        <button onClick={() => chooseWeek(-1)} type="button">
          ← <span>Previous week</span>
        </button>
        <button
          className="current-week-button"
          disabled={dateToKey(week) === dateToKey(startOfWeek(today))}
          onClick={() => setWeek(startOfWeek(today))}
          type="button"
        >
          Current week
        </button>
        <button
          disabled={dateToKey(week) >= dateToKey(startOfWeek(today))}
          onClick={() => chooseWeek(1)}
          type="button"
        >
          <span>Next week</span> →
        </button>
      </div>

      <WeeklyStats
        onSelectDate={selectDate}
        today={today}
        week={week}
        wordCounts={counts}
      />
    </div>
  )
}
