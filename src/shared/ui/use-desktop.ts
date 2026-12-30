import { useSyncExternalStore } from 'react'

/** Tailwind's `lg`. */
const query = '(min-width: 64rem)'

function subscribe(onChange: () => void) {
  const width = matchMedia(query)
  width.addEventListener('change', onChange)
  return () => width.removeEventListener('change', onChange)
}

/** For code outside a component. */
export const isDesktop = () => matchMedia(query).matches

export const useDesktop = () => useSyncExternalStore(subscribe, isDesktop)
