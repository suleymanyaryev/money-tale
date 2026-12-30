import { useRef, type KeyboardEvent } from 'react'

/** Choosing a month of a chart, other than the shown one, with a click or with Enter on its tip. */
export function useMonthChoice(shown: string | undefined, onChooseMonth: (month: string) => void) {
  /** The month that the tip is on, for `TipMonth` to fill. */
  const tipMonthRef = useRef<string>(undefined)
  const choose = (month: unknown) => {
    if (typeof month === 'string' && month !== shown) {
      onChooseMonth(month)
    }
  }
  return {
    tipMonthRef,
    choose,
    /** For a box around the chart, whose own Enter then hides its tip: under it is another month now. */
    onKeyDownCapture: ({ key }: KeyboardEvent) => {
      if (key === 'Enter') {
        choose(tipMonthRef.current)
      }
    },
  }
}
