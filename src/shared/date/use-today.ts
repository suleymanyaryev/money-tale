import { useEffect, useState } from 'react'
import { calendarDate } from './calendar-date'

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
