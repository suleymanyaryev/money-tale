import { create } from 'zustand'

interface Message {
  text: string
  /** A message without it has no Undo button. */
  undo?: () => Promise<void>
}

/** The one message on screen: the latest. Shown by UndoMessage. */
export const useUndoStore = create<{ message: Message | undefined }>(() => ({
  message: undefined,
}))

export const showMessage = (text: string, undo?: () => Promise<void>) =>
  useUndoStore.setState({ message: { text, undo } })
