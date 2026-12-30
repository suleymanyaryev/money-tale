import { useNextFocus, type FocusedPart } from '../stores/next-focus'

/** For a part of the add pane that is not there yet. */
export const focusWhenDrawn = (part: FocusedPart) => useNextFocus.setState({ part })
