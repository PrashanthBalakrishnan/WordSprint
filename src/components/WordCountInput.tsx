import { useState, type SubmitEvent } from 'react'
import { saveWordCount } from '../utils/wordCounts'
import styles from './WordCountInput.module.css'

interface WordCountInputProps {
  onSubmit?: (wordCount: number) => void
}

export default function WordCountInput({ onSubmit }: WordCountInputProps) {
  const [wordCount, setWordCount] = useState('')

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const count = Number(wordCount)
    if (!wordCount || !Number.isFinite(count) || count < 0) return

    if (!saveWordCount(count)) return

    console.log(count)
    onSubmit?.(count)
    setWordCount('')
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor="word-count">
        How many words did you write today?
      </label>
      <input
        className={styles.input}
        id="word-count"
        name="word-count"
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        placeholder="Enter your word count"
        value={wordCount}
        onChange={(event) => setWordCount(event.target.value)}
      />
    </form>
  )
}
