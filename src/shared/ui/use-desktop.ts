import { useSyncExternalStore } from 'react'

/** Tailwind's `lg`. */
const query = '(min-width: 64rem)'

function subscribe(onChange: () => void) {
  const width = matchMedia(query)
  width.addEventListener('change', onChange)
  return () => width.removeEventListener('change', onChange)
}

/** Whether the window has the desktop width, where a control is ours and not the browser's. */
export const useDesktop = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches)
