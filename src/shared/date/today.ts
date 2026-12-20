import { useEffect, useState } from 'react'

/** The day on the device calendar as `2026-12-20`. The UTC day differs in Turkmenistan until 05:00. */
export function calendarDate(moment: Date) {
  const month = String(moment.getMonth() + 1).padStart(2, '0')
  const day = String(moment.getDate()).padStart(2, '0')
  return `${moment.getFullYear()}-${month}-${day}`
}

/**
 * Today, and it moves on at midnight. A timer alone is not enough: a page asleep in the background
 * runs none, so the clock is also read when the page is shown again.
 */
export function useToday() {
  const [today, setToday] = useState(() => calendarDate(new Date()))

  useEffect(() => {
    const update = () => setToday(calendarDate(new Date()))
    const timer = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return today
}
