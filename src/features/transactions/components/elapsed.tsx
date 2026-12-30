import { useEffect, useState } from 'react'
import { clockText } from '../logic/clock-text'

const secondsSince = (moment: number) => Math.max(0, Math.floor((Date.now() - moment) / 1000))

/** By the clock and not by counting, so it is right after another page was open. */
export function Elapsed({ since }: { since: number }) {
  const [seconds, setSeconds] = useState(() => secondsSince(since))
  useEffect(() => {
    const timer = setInterval(() => setSeconds(secondsSince(since)), 1000)
    return () => clearInterval(timer)
  }, [since])
  return <span className="tabular-nums">{clockText(seconds)}</span>
}
