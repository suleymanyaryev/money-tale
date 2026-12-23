import { create } from 'zustand'

interface Message {
  text: string
  /** A message without it has no button. */
  action?: () => Promise<void>
  /** What the button says, when it does something else than undo. */
  label?: string
  /** The button has no key, so that nobody reaching for Undo takes it. */
  noKey?: boolean
}

/** The one message on screen: the latest. Shown by UndoMessage. */
export const useUndoStore = create<{
  message: Message | undefined
  /** A page that has its own place for the message gives it here. */
  place: HTMLElement | undefined
}>(() => ({ message: undefined, place: undefined }))

/** A ref for the element that holds the message while a page shows it. */
export const placeMessageHere = (element: HTMLElement | null) =>
  useUndoStore.setState({ place: element ?? undefined })

export const showMessage = (text: string, action?: () => Promise<void>, label?: string) =>
  useUndoStore.setState({ message: { text, action, label } })

/** For what nobody asked for, so its button has no key. */
export const showOffer = (text: string, action: () => Promise<void>, label: string) =>
  useUndoStore.setState({ message: { text, action, label, noKey: true } })

export async function runAction(action: () => Promise<void>) {
  useUndoStore.setState({ message: undefined })
  try {
    await action()
  } catch (error) {
    console.error('Could not undo', error)
    showMessage('Could not undo.')
  }
}
