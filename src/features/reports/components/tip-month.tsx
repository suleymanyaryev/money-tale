import { useEffect, type RefObject } from 'react'
import { useActiveTooltipLabel } from 'recharts'

/** Tells the chart around it which month its tip is on. The library gives it only to its children. */
export function TipMonth({ monthRef }: { monthRef: RefObject<string | undefined> }) {
  const label = useActiveTooltipLabel()
  useEffect(() => {
    monthRef.current = typeof label === 'string' ? label : undefined
  }, [label, monthRef])
  return null
}
