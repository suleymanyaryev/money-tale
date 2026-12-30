import { useEffect, useState } from 'react'

/**
 * A module that is loaded once the component is there, and undefined until then. `lazy` would ask
 * for it only with the first numbers, and React shows what `Suspense` hid no sooner than 300 ms
 * after it. Give it a `load` from outside the component.
 */
export function useLoaded<T>(load: () => Promise<T>) {
  const [loaded, setLoaded] = useState<T>()
  useEffect(() => {
    let isShown = true
    void load().then((module) => isShown && setLoaded(module))
    return () => {
      isShown = false
    }
  }, [load])
  return loaded
}
