import { create } from 'zustand'

interface MountedPane {
  number: number
  /** What the pane holds, by which a command says it is a key of the pane. */
  name: string | undefined
  usable: boolean
  element: HTMLElement
  start: (pane: HTMLElement) => void
  open: (() => void) | undefined
}

/** Every mounted pane by its own id. Two may share a number, such as the add pane and the details. */
const panes = new Map<string, MountedPane>()

/**
 * Where the focus was last in each pane. A field that goes when its edit ends, such as a cell
 * editor, leaves behind the element around it that holds the focus between edits.
 */
const places = new Map<string, { last: HTMLElement; holder: Element | null }>()

export const usePaneStore = create<{
  active: string | undefined
  activeNumber: number | undefined
  activeName: string | undefined
  /** The number of a pane being opened, which takes the keyboard once it can be used. */
  pending: number | undefined
  /** The pane the open page starts in. */
  entry: number
  /** How many mounted panes can take the keyboard. The active one is marked only from two up. */
  usableCount: number
}>(() => ({
  active: undefined,
  activeNumber: undefined,
  activeName: undefined,
  pending: undefined,
  entry: 1,
  usableCount: 0,
}))

const countUsable = () =>
  usePaneStore.setState({ usableCount: [...panes.values()].filter((pane) => pane.usable).length })

function takeKeyboard(id: string) {
  const pane = panes.get(id)!
  const place = places.get(id)
  const back = [place?.last, place?.holder].find(
    (element): element is HTMLElement =>
      element instanceof HTMLElement &&
      element.isConnected &&
      pane.element.contains(element) &&
      element.checkVisibility(),
  )
  if (back) {
    back.focus()
  } else {
    pane.start(pane.element)
  }
  const { number, name } = pane
  usePaneStore.setState({ active: id, activeNumber: number, activeName: name, pending: undefined })
}

export function moveToPane(number: number) {
  const found = [...panes].filter(([, pane]) => pane.number === number)
  const usable = found.find(([, pane]) => pane.usable)
  if (usable) {
    takeKeyboard(usable[0])
    return
  }
  const closed = found.find(([, pane]) => pane.open)?.[1]
  if (!closed) {
    return
  }
  usePaneStore.setState({ pending: number })
  closed.open!()
}

/**
 * For a key that shows a pane or changes what it holds, such as Enter on a row that is not chosen:
 * the pane takes the keyboard once it has drawn the change.
 */
export function moveToPaneOnceShown(number: number) {
  usePaneStore.setState({ pending: number })
}

/** The same, for a pane about to hold something else: where the keyboard was in it no longer counts. */
export function startPaneOnceShown(number: number) {
  for (const [id, pane] of panes) {
    if (pane.number === number) {
      places.delete(id)
    }
  }
  moveToPaneOnceShown(number)
}

export function stepPane(by: 1 | -1) {
  const order = [...panes]
    .filter(([, pane]) => pane.usable)
    .toSorted(([, a], [, b]) => a.number - b.number)
    .map(([id]) => id)
  if (order.length === 0) {
    return
  }
  const at = order.indexOf(usePaneStore.getState().active ?? '')
  // With no active pane, the first step lands on the first or the last one.
  const from = at === -1 && by === -1 ? 0 : at
  takeKeyboard(order.at((from + by) % order.length)!)
}

export function enterPage() {
  const { entry } = usePaneStore.getState()
  const usable = panes.values().some((pane) => pane.number === entry && pane.usable)
  moveToPane(usable ? entry : 1)
}

/** For a key pressed while the focus is on nothing, as after a click on empty space. */
export function giveKeyboardBack() {
  const { active } = usePaneStore.getState()
  if (active && panes.has(active)) {
    takeKeyboard(active)
  } else {
    moveToPane(1)
  }
}

export function noteFocus(
  id: string,
  { number, name }: Pick<MountedPane, 'number' | 'name'>,
  target: HTMLElement,
) {
  const holder = target.hasAttribute('tabindex')
    ? null
    : (target.parentElement?.closest('[tabindex]') ?? null)
  places.set(id, { last: target, holder })
  usePaneStore.setState({ active: id, activeNumber: number, activeName: name })
}

export function registerPane(id: string, pane: MountedPane) {
  const was = panes.get(id)
  panes.set(id, pane)
  countUsable()
  const { active, pending } = usePaneStore.getState()
  if (pane.usable && pending === pane.number) {
    takeKeyboard(id)
  } else if (active === id && pending === undefined && was?.usable && !pane.usable) {
    moveToPane(1)
  }
}

export function forgetPane(id: string) {
  panes.delete(id)
  places.delete(id)
  countUsable()
  const { active, pending } = usePaneStore.getState()
  if (active !== id) {
    return
  }
  usePaneStore.setState({ active: undefined, activeNumber: undefined, activeName: undefined })
  // The keyboard may be outside the panes by now, in a dialog.
  if (pending === undefined && document.activeElement === document.body) {
    moveToPane(1)
  }
}
