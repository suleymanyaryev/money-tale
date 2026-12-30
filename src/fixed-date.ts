import { beforeEach, vi } from 'vitest'

// Every unit test runs on this day, or one that forgets to set a day fails on the few real days it
// does not expect. Only the date stands still: timers run. A test may set a day of its own.
const fixDate = () => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 12) })

// Also at once, for what a test file works out as it loads.
fixDate()
beforeEach(() => {
  fixDate()
})
