import { useDesktop } from '@/shared/ui/use-desktop'
import { foldedAt, type Folded } from '../logic/folded'
import { useGrid } from '../stores/grid'

/** The columns the grid has no room for. Below the desktop layout it scrolls instead. */
export function useFolded(
  onReceipt: boolean,
  beforeFold: (grid: HTMLElement, toFold: Folded) => void,
) {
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
      const toFold = foldedAt(desktop ? grid.clientWidth : Infinity, onReceipt)
      beforeFold(grid, toFold)
      useGrid.setState({ folded: toFold })
    }
    // Once before the first paint, so the columns do not show and go.
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(grid)
    return () => observer.disconnect()
  }

  return { folded, watchWidth }
}
