export const WORD_COUNTS_STORAGE_KEY = 'wordsprint-word-counts'
export const WORD_COUNT_SUBMITTED_EVENT = 'wordsprint:word-count-submitted'

export interface DailyWordCount {
  date: string
  wordCount: number
}

export function isDailyWordCount(value: unknown): value is DailyWordCount {
  if (!value || typeof value !== 'object') return false

  const entry = value as Record<string, unknown>
  return typeof entry.date === 'string' && typeof entry.wordCount === 'number'
}

export function getLocalDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function readStoredWordCounts(): DailyWordCount[] {
  const storedWordCounts = localStorage.getItem(WORD_COUNTS_STORAGE_KEY)
  if (!storedWordCounts) return []

  const parsedWordCounts: unknown = JSON.parse(storedWordCounts)
  if (
    !Array.isArray(parsedWordCounts) ||
    !parsedWordCounts.every(isDailyWordCount)
  ) {
    throw new Error('Stored word counts have an invalid format.')
  }

  return parsedWordCounts
}

export function getStoredWordCounts(): DailyWordCount[] {
  try {
    return readStoredWordCounts()
  } catch (error) {
    console.error('Failed to read stored word counts.', error)
    return []
  }
}

export function saveWordCount(count: number) {
  try {
    const parsedWordCounts = readStoredWordCounts()
    const today = getLocalDate()
    const todayIndex = parsedWordCounts.findIndex((entry) => entry.date === today)

    if (todayIndex >= 0) {
      parsedWordCounts[todayIndex] = { date: today, wordCount: count }
    } else {
      parsedWordCounts.push({ date: today, wordCount: count })
    }

    localStorage.setItem(
      WORD_COUNTS_STORAGE_KEY,
      JSON.stringify(parsedWordCounts),
    )
    window.dispatchEvent(new Event(WORD_COUNT_SUBMITTED_EVENT))
    return true
  } catch (error) {
    console.error('Failed to save word count.', error)
    return false
  }
}
