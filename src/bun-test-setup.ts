import { beforeEach } from 'vitest'

// Testing Library turns on act() warnings when it finds a global beforeAll. Bun has one and Vitest
// here does not, so this gives both runners the same setting.
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
})
