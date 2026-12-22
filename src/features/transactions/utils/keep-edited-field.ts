/**
 * The field being edited is about to go. Moving the focus to the element around it ends the edit,
 * which keeps its value as any move away by the prefix does.
 */
export function keepEditedField() {
  const field = document.activeElement
  if (field?.closest('[data-pane="2"]')) {
    field.closest<HTMLElement>('[tabindex]')?.focus()
  }
}
