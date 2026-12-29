import { fireEvent } from '@testing-library/react'

/** Presses each key as one that a composing input method gets. */
export const composing = (input: Element, ...keys: string[]) => {
  for (const key of keys) {
    fireEvent.keyDown(input, { key, isComposing: true })
  }
}
