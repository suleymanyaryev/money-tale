import { create } from 'zustand'

interface Message {
  text: string
  /** A message without it has no Undo button. */
  undo?: () => Promise<void>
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

export const showMessage = (text: string, undo?: () => Promise<void>) =>
  useUndoStore.setState({ message: { text, undo } })

export async function runUndo(undo: () => Promise<void>) {
  useUndoStore.setState({ message: undefined })
  try {
    await undo()
  } catch (error) {
    console.error('Could not undo', error)
    showMessage('Could not undo.')
  }
}

/** For a key that does what the Undo button of the message on screen does. */
export async function undoLatest() {
  const undo = useUndoStore.getState().message?.undo
  if (undo) {
    await runUndo(undo)
  }
}
