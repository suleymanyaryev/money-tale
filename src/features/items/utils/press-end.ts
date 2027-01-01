let press: PromiseWithResolvers<void> | undefined

// Mouse events, as the browser sends them for a tap too, and it is they that move the focus.
globalThis.addEventListener(
  'mousedown',
  () => {
    press ??= Promise.withResolvers<void>()
  },
  { capture: true },
)
// A press that starts a drag is cancelled, and one that opens the context menu may never be let go.
for (const end of ['mouseup', 'pointercancel', 'contextmenu']) {
  globalThis.addEventListener(
    end,
    () => {
      // The click comes after this event, in the same task.
      if (!press) {
        return
      }

      setTimeout(press.resolve)
      press = undefined
    },
    { capture: true },
  )
}

/**
 * For a field that is left. What moves the page while a button is still pressed takes the button away
 * from under the pointer, and the click is lost. Waits for nothing when no button is pressed.
 */
export const pressEnd = () => press?.promise
