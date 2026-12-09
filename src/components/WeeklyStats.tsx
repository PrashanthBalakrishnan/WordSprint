import { addDays, dateToKey, getWeekDates, type WordCounts } from '../utils/wordCounts'

interface WeeklyStatsProps {
  week: Date
  wordCounts: WordCounts
  today: Date
  onSelectDate: (date: string) => void
}

const dayFormatter = new Intl.DateTimeFormat('en', { weekday: 'short' })
const dateFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const numberFormatter = new Intl.NumberFormat('en')

export default function WeeklyStats({
  week,
  wordCounts,
  today,
  onSelectDate,
}: WeeklyStatsProps) {
  const dates = getWeekDates(week)
  const values = dates.map((date) => wordCounts[dateToKey(date)] ?? 0)
  const total = values.reduce((sum, value) => sum + value, 0)
  const writingDays = values.filter((value) => value > 0).length
  const best = Math.max(...values, 1)
  const end = addDays(dates[0], 6)
  const rangeLabel =
    dates[0].getMonth() === end.getMonth()
      ? `${dateFormatter.format(dates[0])} – ${end.getDate()}, ${end.getFullYear()}`
      : `${dateFormatter.format(dates[0])} – ${dateFormatter.format(end)}, ${end.getFullYear()}`

  return (
    <section className="week-panel" aria-labelledby="week-heading">
      <div className="week-summary">
        <div>
          <p className="eyebrow">This week</p>
          <h2 id="week-heading">{rangeLabel}</h2>
        </div>
        <div className="week-total">
          <strong>{numberFormatter.format(total)}</strong>
          <span>words</span>
        </div>
      </div>

      <div className="day-chart" aria-label={`Daily word counts for ${rangeLabel}`}>
        {dates.map((date, index) => {
          const key = dateToKey(date)
          const value = values[index]
          const isToday = key === dateToKey(today)
          const isFuture = key > dateToKey(today)

          return (
            <button
              className={`day-column${isToday ? ' is-today' : ''}`}
              disabled={isFuture}
              key={key}
              onClick={() => onSelectDate(key)}
              title={`${dateFormatter.format(date)}: ${numberFormatter.format(value)} words`}
              type="button"
            >
              <span className="bar-count">{numberFormatter.format(value)}</span>
              <span className="bar-track" aria-hidden="true">
                <span
                  className={value > 0 ? 'bar-fill has-words' : 'bar-fill'}
                  style={{ height: `${Math.max(value > 0 ? 8 : 3, (value / best) * 100)}%` }}
                />
              </span>
              <span className="day-label">{dayFormatter.format(date)}</span>
              <span className="date-label">{date.getDate()}</span>
            </button>
          )
        })}
      </div>

      <div className="week-footnote">
        <span>{writingDays} writing {writingDays === 1 ? 'day' : 'days'}</span>
        <span>{total > 0 ? `${numberFormatter.format(Math.round(total / 7))} daily average` : 'Your week starts here'}</span>
      </div>
    </section>
  )
}
