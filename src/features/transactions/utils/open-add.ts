import { useList } from '../stores/list'

export function showAddPane() {
  useList.setState({ chosen: undefined, month: undefined, paneOpen: true })
}

export function openAdd() {
  showAddPane()
  // The quick line shows only after the pane has, so it can take the focus then.
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus(),
  )
}
