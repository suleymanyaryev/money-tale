import type { ReactNode } from 'react'
import { useMainCurrency } from '../hooks/use-main-currency'
import { FirstStart } from './first-start'

/** Shows the app once a main currency exists, so no page has to handle a missing one. */
export function FirstStartGate({
  children,
  onStarted,
}: {
  children: ReactNode
  /** Called in the tab where the question was answered, once the choice is saved. */
  onStarted: () => void
}) {
  const mainCurrency = useMainCurrency()
  if (mainCurrency === undefined) {
    return null
  }
  return mainCurrency ? children : <FirstStart onStarted={onStarted} />
}
