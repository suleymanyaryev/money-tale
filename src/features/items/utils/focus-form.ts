import { focusFirstControl } from '@/shared/panes/list-panes'
import { useFocusedProduct } from '../stores/focused-product'

export const productRowId = (id: string) => `product-${id}`

/** In the row of the product that Back came to, once, or at the top. */
export function focusForm(pane: HTMLElement, backToProduct: string | undefined) {
  if (backToProduct === undefined) {
    focusFirstControl(pane)
    return
  }
  useFocusedProduct.setState({ rowForBack: undefined })
  const row = pane.querySelector<HTMLElement>(`#${CSS.escape(productRowId(backToProduct))}`)
  focusFirstControl(row ?? pane)
}
