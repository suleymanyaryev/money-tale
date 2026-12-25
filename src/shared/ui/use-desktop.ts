import { useSyncExternalStore } from 'react'

/** Tailwind's `lg`. */
const query = '(min-width: 64rem)'

function subscribe(onChange: () => void) {
  const width = matchMedia(query)
  width.addEventListener('change', onChange)
  return () => width.removeEventListener('change', onChange)
}

export const useDesktop = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches)
