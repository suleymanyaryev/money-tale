import { create } from 'zustand'

interface Message {
  text: string
  /** A message without it has no button. */
  undo?: () => Promise<void>
  /** Given when the button does something else than undo. */
  label?: string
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

export const showMessage = (text: string, undo?: () => Promise<void>, label?: string) =>
  useUndoStore.setState({ message: { text, undo, label } })

export async function runUndo(undo: () => Promise<void>) {
  useUndoStore.setState({ message: undefined })
  try {
    await undo()
  } catch (error) {
    console.error('Could not undo', error)
    showMessage('Could not undo.')
  }
}
