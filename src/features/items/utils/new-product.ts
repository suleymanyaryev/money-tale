import { useNewProduct } from '../stores/new-product'

export const startNewProduct = () =>
  useNewProduct.setState(({ requests }) => ({ open: true, requests: requests + 1 }))

export const closeNewProduct = () => useNewProduct.setState({ open: false })
