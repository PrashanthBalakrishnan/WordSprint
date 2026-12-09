export const WORD_COUNTS_STORAGE_KEY = 'wordsprint:word-counts'
export const WORD_COUNT_SUBMITTED_EVENT = 'wordsprint:word-count-submitted'

export type WordCounts = Record<string, number>

export function dateToKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function dateFromKey(key: string): Date {
  return new Date(`${key}T00:00:00`)
}

export function startOfWeek(date: Date): Date {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  const daysSinceMonday = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - daysSinceMonday)
  return start
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

export function getWeekDates(date: Date): Date[] {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function loadWordCounts(): WordCounts {
  const stored = window.localStorage.getItem(WORD_COUNTS_STORAGE_KEY)
  if (!stored) return {}

  const parsed: unknown = JSON.parse(stored)
  if (!isWordCounts(parsed)) {
    throw new Error('Saved word-count data is not valid.')
  }

  return parsed
}

export function saveWordCount(date: string, count: number): WordCounts {
  const wordCounts = loadWordCounts()
  const updated = { ...wordCounts, [date]: count }
  window.localStorage.setItem(WORD_COUNTS_STORAGE_KEY, JSON.stringify(updated))
  window.dispatchEvent(
    new CustomEvent(WORD_COUNT_SUBMITTED_EVENT, {
      detail: { date, count },
    }),
  )
  return updated
}

function isWordCounts(value: unknown): value is WordCounts {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  return Object.entries(value).every(
    ([date, count]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      typeof count === 'number' &&
      Number.isInteger(count) &&
      count >= 0,
  )
}
