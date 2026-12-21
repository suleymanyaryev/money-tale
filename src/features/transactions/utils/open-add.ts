import { useList } from '../stores/list'

export function openAdd() {
  useList.setState({ chosen: undefined, month: undefined, paneOpen: true })
  // The quick line shows only after the pane has, so it can take the focus then.
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus(),
  )
}
