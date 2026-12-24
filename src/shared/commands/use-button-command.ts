import { useMemo, useRef } from 'react'
import { useCommands, type ListedCommand } from './commands'

/**
 * For a button whose component holds what the action needs: the command presses it. Pass a constant,
 * and list it in the feature's commands with `onlyListed`.
 */
export function useButtonCommand<Element extends HTMLElement>(
  command: ListedCommand,
  usable: boolean,
) {
  const ref = useRef<Element>(null)
  useCommands(
    useMemo(
      () => (usable ? [{ ...command, run: () => ref.current?.click() }] : []),
      [command, usable],
    ),
  )
  return ref
}
