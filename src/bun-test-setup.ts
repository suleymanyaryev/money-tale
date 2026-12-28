import { beforeEach } from 'vitest'

// Bun runs tests in UTC, where the day of the device and the UTC day never differ. vitest.config.ts sets the same.
process.env.TZ = 'Asia/Ashgabat'

// Testing Library turns on act() warnings when it finds a global beforeAll. Bun has one and Vitest
// here does not, so this gives both runners the same setting.
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
})
