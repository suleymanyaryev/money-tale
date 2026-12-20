export function focusCategory(id: string) {
  document.querySelector<HTMLElement>(`#category-${id}`)?.focus()
}
