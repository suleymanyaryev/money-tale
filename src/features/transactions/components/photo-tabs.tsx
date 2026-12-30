import { moveToPane } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'

const tabs = [
  { title: 'Rows', isPhoto: false, pane: 2 },
  { title: 'Photo', isPhoto: true, pane: 1 },
]

/** Below the desktop width, where the photo has no place beside the grid. */
export function PhotoTabs() {
  const photoOpen = useList((state) => state.photoOpen)
  return (
    <fieldset
      aria-label="Rows or photo"
      className="mx-3 mb-3 grid grid-cols-2 rounded-ui border border-field bg-surface p-0.5"
    >
      {tabs.map(({ title, isPhoto, pane }) => (
        <label
          key={title}
          className="grid min-h-11 place-content-center rounded-md has-checked:bg-accent has-checked:font-semibold has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name="photo-tab"
            className="sr-only"
            checked={photoOpen === isPhoto}
            // The pane that is hidden shows its tab when it is asked for.
            onChange={() => moveToPane(pane)}
          />
          {title}
        </label>
      ))}
    </fieldset>
  )
}
