export function focusWallet(id: string) {
  document.querySelector<HTMLElement>(`#wallet-${id}`)?.focus()
}
