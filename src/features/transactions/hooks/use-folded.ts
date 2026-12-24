import { useDesktop } from '@/shared/ui/use-desktop'
import { useGrid } from '../stores/grid'

/** Below this many pixels the names would be cut to a few letters each. */
const roomForAll = 1024

/** Whether the grid has no room for the Event and Note columns. Below the desktop layout it scrolls instead. */
export function useFolded(beforeFold: (grid: HTMLElement) => void) {
  const desktop = useDesktop()
  const folded = useGrid((state) => state.folded)

  function watchWidth(grid: HTMLElement | null) {
    if (!grid) {
      return
    }
    const measure = () => {
      // The add pane is hidden while the details of a transaction show in its place.
      if (grid.clientWidth === 0) {
        return
      }
      const narrow = desktop && grid.clientWidth < roomForAll
      if (narrow) {
        beforeFold(grid)
      }
      useGrid.setState({ folded: narrow })
    }
    // Once before the first paint, so the columns do not show and go.
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(grid)
    return () => observer.disconnect()
  }

  return { folded, watchWidth }
}
